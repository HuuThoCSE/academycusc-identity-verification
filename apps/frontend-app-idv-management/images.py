import warnings

from io import BytesIO

from PIL import Image, ImageOps

from .qr import get_file_size_limit


MAX_PIXELS = 20_000_000
MAX_DIMENSION = 2400
MIN_DIMENSION = 240


class InvalidImage(ValueError):
    pass


def normalize_image(upload):
    if upload is None:
        raise InvalidImage("Thiếu hình ảnh.")

    if upload.size <= 0:
        raise InvalidImage("Hình ảnh rỗng.")

    if upload.size > get_file_size_limit():
        raise InvalidImage("Ảnh vượt giới hạn dung lượng.")

    try:
        upload.seek(0)

        with warnings.catch_warnings():
            warnings.simplefilter(
                "error",
                Image.DecompressionBombWarning,
            )

            with Image.open(upload) as source:
                if source.format not in {"JPEG", "PNG"}:
                    raise InvalidImage(
                        "Chỉ hỗ trợ JPEG và PNG."
                    )

                width, height = source.size

                if width * height > MAX_PIXELS:
                    raise InvalidImage(
                        "Độ phân giải ảnh quá lớn."
                    )

                if min(width, height) < MIN_DIMENSION:
                    raise InvalidImage(
                        "Độ phân giải ảnh quá thấp."
                    )

                image = ImageOps.exif_transpose(source)
                image = image.convert("RGB")

                image.thumbnail(
                    (MAX_DIMENSION, MAX_DIMENSION)
                )

                clean_image = Image.new(
                    "RGB", image.size
                )

                clean_image.paste(image)

                output = BytesIO()

                clean_image.save(
                    output,
                    format="JPEG",
                    quality=92,
                    optimize=True,
                )

                data = output.getvalue()

                if len(data) > get_file_size_limit():
                    raise InvalidImage(
                        "Ảnh sau xử lý quá lớn."
                    )

                return data

    except InvalidImage:
        raise

    except Exception as exc:
        raise InvalidImage(
            "Không thể xử lý hình ảnh."
        ) from exc
