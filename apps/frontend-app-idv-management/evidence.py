import logging

from .storage.factory import get_evidence_storage

from .storage.service import (
    EVIDENCE_KINDS,
    evidence_key,
)

from .storage.base import EvidenceStorageError


logger = logging.getLogger(__name__)


class EvidenceMissing(EvidenceStorageError):
    pass


def save_attempt_evidence(
    attempt_id,
    images,
    service=None,
):
    if set(images) != set(EVIDENCE_KINDS):
        raise ValueError(
            "Exactly three evidence images are required"
        )

    if service is None:
        service = get_evidence_storage()

    completed = []
    checksums = {}

    try:
        for kind in EVIDENCE_KINDS:
            key = evidence_key(attempt_id, kind)

            checksum = service.save(
                key,
                images[kind],
            )

            completed.append(key)
            checksums[kind] = checksum

    except Exception as exc:
        for key in reversed(completed):
            try:
                service.delete(key)

            except Exception:
                logger.error(
                    "IDV_EVIDENCE_CLEANUP_FAILED "
                    "attempt=%s",
                    attempt_id,
                )

        raise EvidenceStorageError(
            "Evidence storage failed"
        ) from exc

    return checksums


def read_attempt_evidence(
    attempt_id,
    kind="document",
    service=None,
):
    try:
        if service is None:
            service = get_evidence_storage()

        key = evidence_key(
            attempt_id,
            kind,
        )

        if not service.exists(key):
            raise EvidenceMissing(
                "Evidence missing or incomplete"
            )

        return service.read(key)

    except EvidenceStorageError:
        raise

    except Exception as exc:
        logger.error(
            "IDV_EVIDENCE_READ_FAILED "
            "attempt=%s",
            attempt_id,
        )

        raise EvidenceStorageError(
            "Evidence unavailable"
        ) from exc


def read_complete_evidence(attempt_id):
    service = get_evidence_storage()

    return {
        kind: read_attempt_evidence(
            attempt_id,
            kind,
            service=service,
        )
        for kind in EVIDENCE_KINDS
    }


def verify_complete_evidence(attempt_id):
    service = get_evidence_storage()

    for kind in EVIDENCE_KINDS:
        read_attempt_evidence(
            attempt_id,
            kind,
            service=service,
        )

    return True
