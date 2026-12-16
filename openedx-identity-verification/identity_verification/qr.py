from io import BytesIO
from django.conf import settings
from django.core.files.base import ContentFile

import warnings

import cv2
import numpy as np

from PIL import Image, ImageOps
from datetime import datetime


MAX_UPLOAD_SIZE = 5 * 1024 * 1024
MAX_PIXELS = 20_000_000
MAX_QR_LENGTH = 2048


class InvalidDocument(ValueError):
    pass


def get_file_size_limit():
    configuration = getattr(
        settings,
        "IDENTITY_VERIFICATION_STORAGE",
        {},
    )

    return min(
        MAX_UPLOAD_SIZE,
        configuration.get(
            "MAX_FILE_SIZE",
            MAX_UPLOAD_SIZE,
        ),
    )


def _load_image(upload):
    if not 0 < upload.size <= get_file_size_limit():
        raise InvalidDocument(
            "Kích thước ảnh không hợp lệ."
        )

    upload.seek(0)

    try:
        with warnings.catch_warnings():

            warnings.simplefilter(
                "error",
                Image.DecompressionBombWarning,
            )

            with Image.open(upload) as image:

                if image.format not in {"JPEG", "PNG"}:
                    raise InvalidDocument(
                        "Chỉ hỗ trợ ảnh JPEG và PNG."
                    )

                width, height = image.size

                if width * height > MAX_PIXELS:
                    raise InvalidDocument(
                        "Độ phân giải ảnh quá lớn."
                    )

                image = ImageOps.exif_transpose(image)
                image = image.convert("RGB")
                image.thumbnail((2400, 2400))

                return image.copy()

    except InvalidDocument:
        raise

    except Exception as exc:
        raise InvalidDocument(
            "Không thể đọc hình ảnh."
        ) from exc


def normalize_document(upload):
    image = _load_image(upload)

    # Tạo ảnh mới để loại bỏ metadata gốc.
    clean = Image.new("RGB", image.size)
    clean.paste(image)

    buffer = BytesIO()

    clean.save(
        buffer,
        format="JPEG",
        quality=95,
        subsampling=0,
    )

    content = buffer.getvalue()

    if not 0 < len(content) <= get_file_size_limit():
        raise InvalidDocument(
            "Ảnh chuẩn hóa vượt giới hạn lưu trữ."
        )

    return content


def prepare_document(upload):
    content = normalize_document(upload)

    result = parse_document_qr(
        decode_qr(ContentFile(content))
    )

    return result, content


def decode_qr(upload):
    image = _load_image(upload)

    frame = np.array(image)

    gray = cv2.cvtColor(
        frame,
        cv2.COLOR_RGB2GRAY,
    )

    detector = cv2.QRCodeDetector()

    try:
        found, values, _, _ = (
            detector.detectAndDecodeMulti(gray)
        )

        decoded = [
            value for value in values if value
        ]

        if found and len(decoded) > 1:
            raise InvalidDocument(
                "Ảnh chứa nhiều mã QR."
            )

        if len(decoded) == 1:
            value = decoded[0]
        else:
            value, _, _ = detector.detectAndDecode(gray)

    except cv2.error as exc:
        raise InvalidDocument(
            "Không thể xử lý mã QR."
        ) from exc

    if not value:
        raise InvalidDocument(
            "Không tìm thấy mã QR."
        )

    if len(value) > MAX_QR_LENGTH:
        raise InvalidDocument(
            "Nội dung QR không hợp lệ."
        )

    return value

def parse_document_qr(payload):
    fields = [value.strip() for value in payload.split("|")]

    # Profile thử nghiệm cho định dạng CCCD 7 trường.
    # Không mặc định mọi loại thẻ Căn cước đều giống nhau.
    if len(fields) != 7:
        raise InvalidDocument(
            "Định dạng QR chưa được hỗ trợ."
        )

    personal_id, old_id, full_name, dob, gender, address, issued = fields

    if (
        len(personal_id) != 12
        or not personal_id.isascii()
        or not personal_id.isdigit()
    ):
        raise InvalidDocument(
            "Số định danh không hợp lệ."
        )

    if not full_name or len(full_name) > 150:
        raise InvalidDocument("Họ tên không hợp lệ.")

    if not all(
        char.isalpha() or char in " -'."
        for char in full_name
    ):
        raise InvalidDocument("Họ tên không hợp lệ.")

    try:
        birth_date = datetime.strptime(dob, "%d%m%Y").date()
        issued_date = datetime.strptime(issued, "%d%m%Y").date()

        today = datetime.now().date()

        if not birth_date <= issued_date <= today:
            raise ValueError()

    except ValueError as exc:
        raise InvalidDocument(
            "Thông tin ngày tháng không hợp lệ."
        ) from exc

    return {
        "name": full_name,
        "masked_personal_id": "*" * 8 + personal_id[-4:],
        "birth_date": birth_date.isoformat(),
        "gender": gender[:30],
        "address": address[:500],
        "issued_date": issued_date.isoformat(),
    }