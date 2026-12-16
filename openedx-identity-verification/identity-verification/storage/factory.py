import boto3

from botocore.config import Config

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.files.storage import storages

from .local import LocalStorageBackend
from .s3 import S3StorageBackend
from .service import EvidenceStorageService


def create_s3_client(configuration):

    if configuration.get("REUSE_DEFAULT"):

        if not settings.DEBUG:
            raise ImproperlyConfigured(
                "Default S3 credentials reuse "
                "is restricted to development"
            )

        return storages["default"].connection.meta.client

    required = (
        "ENDPOINT_URL",
        "ACCESS_KEY",
        "SECRET_KEY",
    )

    for name in required:

        if not configuration.get(name):
            raise ImproperlyConfigured(
                f"Missing IDV S3 configuration: {name}"
            )

    return boto3.client(
        "s3",
        endpoint_url=configuration["ENDPOINT_URL"],
        region_name=configuration.get(
            "REGION",
            "us-east-1",
        ),
        aws_access_key_id=configuration["ACCESS_KEY"],
        aws_secret_access_key=configuration["SECRET_KEY"],
        config=Config(
            signature_version="s3v4",
            connect_timeout=5,
            read_timeout=15,
            retries={
                "total_max_attempts": 2,
                "mode": "standard",
            },
            s3={
                "addressing_style": "path",
            },
        ),
    )


def get_evidence_storage():

    configuration = getattr(
        settings,
        "IDENTITY_VERIFICATION_STORAGE",
        {},
    )

    mode = configuration.get("MODE")

    if mode not in {"local", "s3", "dual"}:

        raise ImproperlyConfigured(
            f"Unsupported IDV storage mode: {mode}"
        )

    backends = {}

    if mode in {"local", "dual"}:

        backends["local"] = LocalStorageBackend(
            configuration["LOCAL"]["ROOT"]
        )

    if mode in {"s3", "dual"}:

        s3_config = configuration["S3"]

        backends["s3"] = S3StorageBackend(
            client=create_s3_client(s3_config),
            bucket=s3_config["BUCKET"],
        )

    return EvidenceStorageService(
        backends,
        max_file_size=configuration.get(
            "MAX_FILE_SIZE",
            5242880,
        ),
    )
