import logging

from django.conf import settings
from django.db import transaction
from django.core.exceptions import ImproperlyConfigured
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.shortcuts import render
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache

from django.views.decorators.csrf import (
    csrf_protect,
    ensure_csrf_cookie,
)

from django.views.decorators.http import (
    require_GET,
    require_POST,
)

from .documents import scan_document_images
from .documents import scan_single_document

from .images import (
    normalize_image,
    InvalidImage,
)

from .qr import InvalidDocument

from .services import (
    submit_verification,
    get_latest_attempt,
    PendingAttemptExists,
)

from .storage.base import EvidenceStorageError


logger = logging.getLogger(__name__)


@never_cache
@require_GET
def health(request):
    return JsonResponse({
        "service": "identity-verification",
        "version": "0.2.0",
        "status": "ok",
    })


@login_required
@never_cache
@ensure_csrf_cookie
@require_GET
def page(request):
    return render(
        request,
        "identity_verification/index.html",
    )


@login_required
@never_cache
@ensure_csrf_cookie
@require_GET
def csrf(request):
    return JsonResponse({
        "csrf_token": get_token(request),
    })


@login_required
@csrf_protect
@never_cache
@require_POST
def scan(request):
    if request.POST.get("mode") == "single":

        try:
            result = scan_single_document(
                request.FILES.get("image")
            )

        except (InvalidImage, InvalidDocument) as exc:
            return JsonResponse({
                "error": str(exc),
            }, status=400)

        return JsonResponse(result)



    try:
        result = scan_document_images(
            request.FILES.get("front_image"),
            request.FILES.get("back_image"),
        )

    except (InvalidImage, InvalidDocument) as exc:
        return JsonResponse({
            "error": str(exc),
        }, status=400)

    return JsonResponse({
        "qr_decoded": True,
        "identity_verified": False,
        "document": result["document"],
        "qr_side": result["qr_side"],
    })


@transaction.non_atomic_requests
@login_required
@csrf_protect
@never_cache
@require_POST
def submit(request):
    if not getattr(
        settings,
        "IDENTITY_VERIFICATION_SUBMISSION_ENABLED",
        False,
    ):
        return JsonResponse({
            "error": "Chức năng gửi hồ sơ chưa được bật.",
        }, status=503)

    if request.POST.get("consent") != "yes":
        return JsonResponse({
            "error": (
                "Chưa xác nhận thông báo xử lý dữ liệu."
            ),
        }, status=400)

    try:
        result = scan_document_images(
            request.FILES.get("front_image"),
            request.FILES.get("back_image"),
        )

        face_data = normalize_image(
            request.FILES.get("face_image")
        )

        images = {
            "front": result["front_data"],
            "back": result["back_data"],
            "face": face_data,
        }

        if len(set(images.values())) != 3:
            raise InvalidImage(
                "Ba hình ảnh không được trùng nhau."
            )

        attempt_id = submit_verification(
            request.user,
            result["document"]["name"],
            images,
        )

    except (InvalidImage, InvalidDocument) as exc:
        return JsonResponse({
            "error": str(exc),
        }, status=400)

    except PendingAttemptExists as exc:
        return JsonResponse({
            "error": str(exc),
        }, status=409)

    except (
        EvidenceStorageError,
        ImproperlyConfigured,
    ):
        logger.error(
            "IDV_SUBMIT_STORAGE_FAILED"
        )

        return JsonResponse({
            "error": (
                "Không thể lưu bằng chứng. "
                "Vui lòng liên hệ bộ phận hỗ trợ."
            ),
        }, status=503)

    return JsonResponse({
        "attempt_id": attempt_id,
        "status": "pending",
        "identity_verified": False,
    }, status=201)


@login_required
@never_cache
@ensure_csrf_cookie
@require_GET
def status(request):
    from django.utils import timezone
    from django.db.models import Q

    from lms.djangoapps.verify_student.models import (
        VerificationAttempt,
    )

    attempts = VerificationAttempt.objects.filter(
        user=request.user,
    )

    visible_attempts = attempts.filter(
        hide_status_from_user=False,
    ).select_related("identity_review").order_by("-created_at", "-pk")

    now = timezone.now()

    blocked = attempts.filter(
        Q(status__in=["created", "pending"])
        | (
            Q(status="approved")
            & (
                Q(expiration_datetime__gt=now)
                | Q(expiration_datetime__isnull=True)
            )
        )
    ).exists()

    def review_details(attempt):
        if attempt.status != "denied":
            return {
                "rejection_reason": None,
                "reviewed_at": None,
            }

        review = getattr(attempt, "identity_review", None)

        return {
            "rejection_reason": (
                review.rejection_reason if review else None
            ),
            "reviewed_at": (
                review.reviewed_at if review else None
            ),
        }

    requests = [
        {
            "attempt_id": attempt.pk,
            "status": attempt.status,
            "created_at": attempt.created_at,
            "expiration_datetime": attempt.expiration_datetime,
            **review_details(attempt),
        }
        for attempt in visible_attempts[:50]
    ]

    latest = visible_attempts.first()

    result = {
        "status": "not_started",
        "can_create": not blocked,
        "requests": requests,
    }

    if latest:
        result.update({
            "attempt_id": latest.pk,
            "status": latest.status,
            "verified_name": (
                latest.name
                if latest.status == "approved"
                else None
            ),
            "expiration_datetime": latest.expiration_datetime,
            **review_details(latest),
        })

    return JsonResponse(result)

