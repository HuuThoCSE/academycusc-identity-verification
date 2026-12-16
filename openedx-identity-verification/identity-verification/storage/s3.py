from hashlib import sha256

from botocore.exceptions import ClientError

from .base import EvidenceStorage


class S3StorageBackend(EvidenceStorage):

    def __init__(self, client, bucket):
        self.client = client
        self.bucket = bucket

    def save(self, key, content):

        self.client.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=content,
            ContentType="image/jpeg",
            CacheControl="private, no-store",
            IfNoneMatch="*",
            Metadata={
                "sha256": sha256(content).hexdigest(),
            },
        )

    def read(self, key):

        response = self.client.get_object(
            Bucket=self.bucket,
            Key=key,
        )

        body = response["Body"]

        try:
            return body.read()
        finally:
            body.close()

    def exists(self, key):

        try:
            self.client.head_object(
                Bucket=self.bucket,
                Key=key,
            )

            return True

        except ClientError as exc:

            status = exc.response[
                "ResponseMetadata"
            ]["HTTPStatusCode"]

            if status == 404:
                return False

            raise

    def delete(self, key):

        self.client.delete_object(
            Bucket=self.bucket,
            Key=key,
        )
