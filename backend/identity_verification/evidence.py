import logging

from .storage.factory import get_evidence_storage
from .storage.service import evidence_key
from .storage.base import EvidenceStorageError


logger = logging.getLogger(__name__)


class EvidenceMissing(EvidenceStorageError):
    pass


def read_attempt_evidence(attempt_id):

    try:

        service = get_evidence_storage()

        key = evidence_key(attempt_id)

        if not service.exists(key):
            raise EvidenceMissing(
                "Evidence missing or incomplete"
            )

        return service.read(key)

    except EvidenceStorageError:
        raise

    except Exception as exc:

        logger.exception(
            "IDV_EVIDENCE_READ_FAILED attempt=%s",
            attempt_id,
        )

        raise EvidenceStorageError(
            "Evidence unavailable"
        ) from exc