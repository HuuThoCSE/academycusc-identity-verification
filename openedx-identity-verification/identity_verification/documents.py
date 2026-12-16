from django.core.files.uploadedfile import (
    SimpleUploadedFile,
)

from .images import normalize_image, InvalidImage

from .qr import (
    decode_qr,
    parse_document_qr,
    InvalidDocument,
)


def decode_image_bytes(data):
    upload = SimpleUploadedFile(
        "document.jpg",
        data,
        content_type="image/jpeg",
    )

    return decode_qr(upload)


def scan_document_images(front_upload, back_upload):
    front_data = normalize_image(front_upload)
    back_data = normalize_image(back_upload)

    if front_data == back_data:
        raise InvalidImage(
            "Mặt trước và mặt sau không được trùng nhau."
        )

    decoded = []

    for side, data in (
        ("front", front_data),
        ("back", back_data),
    ):
        try:
            payload = decode_image_bytes(data)

        except InvalidDocument as exc:
            if str(exc) == "Không tìm thấy mã QR.":
                continue

            raise

        parsed = parse_document_qr(payload)

        decoded.append(
            (side, payload, parsed)
        )

    if not decoded:
        raise InvalidDocument(
            "Không tìm thấy QR hợp lệ trên hai mặt Căn cước."
        )

    if len(decoded) > 1:
        if decoded[0][1] != decoded[1][1]:
            raise InvalidDocument(
                "Dữ liệu QR trên hai mặt không nhất quán."
            )

    side, _, document = decoded[0]

    return {
        "front_data": front_data,
        "back_data": back_data,
        "document": document,
        "qr_side": side,
    }


def scan_single_document(upload):
    data = normalize_image(upload)

    try:
        payload = decode_image_bytes(data)

    except InvalidDocument as exc:
        if str(exc) == "Không tìm thấy mã QR.":
            return {
                "qr_decoded": False,
                "identity_verified": False,
                "document": None,
            }

        raise

    document = parse_document_qr(payload)

    return {
        "qr_decoded": True,
        "identity_verified": False,
        "document": document,
    }
