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


logger = logging.getLogger(__name__)


@login_required
@never_cache
@require_GET
def evidence_image(request, attempt_id):

    if not can_review(request.user):
        raise PermissionDenied()

    attempt = get_object_or_404(
        VerificationAttempt,
        pk=attempt_id,
        status=VerificationAttemptStatus.PENDING,
    )

    if attempt.user_id == request.user.pk:
        raise PermissionDenied()

    try:

        content = read_attempt_evidence(
            attempt.pk
        )

    except EvidenceMissing as exc:

        raise Http404() from exc

    except EvidenceStorageError:

        return HttpResponse(
            "Evidence unavailable",
            status=503,
        )

    logger.info(
        "IDV_EVIDENCE_READ reviewer=%s attempt=%s",
        request.user.pk,
        attempt.pk,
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
        "inline; filename=document.jpg"
    )

    return response