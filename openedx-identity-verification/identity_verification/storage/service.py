import logging

from hashlib import sha256

from .base import EvidenceStorageError


logger = logging.getLogger(__name__)

MAX_FILE_SIZE = 5 * 1024 * 1024


EVIDENCE_KINDS = (
    "front",
    "back",
    "face",
)

LEGACY_EVIDENCE_KIND = "document"


def evidence_key(attempt_id, kind="document"):
    attempt_id = int(attempt_id)

    if attempt_id <= 0:
        raise ValueError("Invalid attempt ID")

    allowed = (*EVIDENCE_KINDS, LEGACY_EVIDENCE_KIND)

    if kind not in allowed:
        raise ValueError("Invalid evidence kind")

    return (
        "evidence/v1/attempts/"
        f"{attempt_id}/{kind}.jpg"
    )


class EvidenceStorageService:

    def __init__(self, backends, max_file_size=MAX_FILE_SIZE):

        self.backends = dict(backends)

        self.max_file_size = int(max_file_size)

        if not 0 < self.max_file_size <= MAX_FILE_SIZE:
            raise ValueError(
                "Invalid evidence size limit"
            )

        if not self.backends:
            raise ValueError(
                "No evidence storage backend configured"
            )

    def save(self, key, content):

        if not isinstance(content, bytes):
            raise TypeError("Evidence must be bytes")

        if not 0 < len(content) <= self.max_file_size:
            raise ValueError("Invalid evidence size")

        checksum = sha256(content).hexdigest()

        completed = []

        try:
            for name, backend in self.backends.items():

                backend.save(key, content)

                completed.append((name, backend))

                result = backend.read(key)

                if sha256(result).hexdigest() != checksum:
                    raise EvidenceStorageError(
                        "Evidence checksum mismatch"
                    )

        except Exception as exc:

            for name, backend in reversed(completed):

                try:
                    backend.delete(key)

                except Exception:
                    logger.exception(
                        "IDV_STORAGE_CLEANUP_FAILED "
                        "backend=%s key=%s",
                        name,
                        key,
                    )

            raise EvidenceStorageError(
                "Evidence storage failed"
            ) from exc

        return checksum

    def read(self, key):

        copies = []

        for backend in self.backends.values():

            result = backend.read(key)

            if not 0 < len(result) <= self.max_file_size:
                raise EvidenceStorageError(
                    "Invalid stored evidence size"
                )

            copies.append(result)

        reference = copies[0]

        if any(copy != reference for copy in copies):
            raise EvidenceStorageError(
                "Evidence copies are inconsistent"
            )

        return reference

    def exists(self, key):

        return all(
            backend.exists(key)
            for backend in self.backends.values()
        )

    def delete(self, key):

        failures = []

        for name, backend in self.backends.items():

            try:
                backend.delete(key)

            except Exception:

                failures.append(name)

                logger.exception(
                    "IDV_STORAGE_DELETE_FAILED "
                    "backend=%s key=%s",
                    name,
                    key,
                )

        if failures:
            raise EvidenceStorageError(
                "Evidence deletion incomplete"
            )
