import logging

from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.http import Http404, HttpResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

from lms.djangoapps.verify_student.models import (
    VerificationAttempt,
)

from lms.djangoapps.verify_student.statuses import (
    VerificationAttemptStatus,
)

from .review import can_review

from .evidence import (
    EvidenceMissing,
    read_attempt_evidence,
)

from .storage.base import EvidenceStorageError
from .storage.service import EVIDENCE_KINDS


logger = logging.getLogger(__name__)


@login_required
@never_cache
@require_GET
def evidence_image(
    request,
    attempt_id,
    kind="document",
):
    if not can_review(request.user):
        raise PermissionDenied()

    if kind not in (*EVIDENCE_KINDS, "document"):
        raise Http404()

    attempt = get_object_or_404(
        VerificationAttempt,
        pk=attempt_id,
        status=VerificationAttemptStatus.PENDING,
    )

    if attempt.user_id == request.user.pk:
        raise PermissionDenied()

    try:
        content = read_attempt_evidence(
            attempt.pk,
            kind,
        )

    except EvidenceMissing as exc:
        raise Http404() from exc

    except EvidenceStorageError:
        return HttpResponse(
            "Evidence unavailable",
            status=503,
        )

    logger.info(
        "IDV_EVIDENCE_READ "
        "reviewer=%s attempt=%s kind=%s",
        request.user.pk,
        attempt.pk,
        kind,
    )

    response = HttpResponse(
        content,
        content_type="image/jpeg",
    )

    response["Cache-Control"] = (
        "private, no-store, max-age=0"
    )

    response["X-Content-Type-Options"] = "nosniff"

    response["Content-Disposition"] = (
        f"inline; filename={kind}.jpg"
    )

    response["Referrer-Policy"] = "no-referrer"

    return response
