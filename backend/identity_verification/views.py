import logging

from django.core.exceptions import ImproperlyConfigured

from .storage.base import EvidenceStorageError

from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_POST

from .qr import (
    decode_qr,
    parse_document_qr,
    prepare_document,
    InvalidDocument,
)

from .services import (
    submit_verification,
    get_latest_attempt,
    PendingAttemptExists,
)

logger = logging.getLogger(__name__)

@require_GET
def health(request):
    return JsonResponse({
        "service": "identity-verification",
        "version": "0.1.0",
        "status": "ok",
    })


@login_required
@never_cache
@require_GET
def page(request):
    return render(
        request,
        "identity_verification/index.html",
    )


@login_required
@csrf_protect
@never_cache
@require_POST
def scan(request):
    upload = request.FILES.get("image")

    if not upload:
        return JsonResponse({
            "error": "Chưa tải ảnh Căn cước."
        }, status=400)

    try:
        result = parse_document_qr(decode_qr(upload))
    except InvalidDocument as exc:
        return JsonResponse({
            "error": str(exc)
        }, status=400)

    return JsonResponse({
        "qr_decoded": True,
        "identity_verified": False,
        "document": result,
    })


@login_required
@csrf_protect
@never_cache
@require_POST
def submit(request):

    upload = request.FILES.get("image")

    if not upload:
        return JsonResponse({
            "error": "Chưa tải ảnh Căn cước."
        }, status=400)

    if request.POST.get("consent") != "yes":
        return JsonResponse({
            "error": (
                "Chưa xác nhận thông báo xử lý dữ liệu."
            )
        }, status=400)

    try:

        result, evidence = prepare_document(upload)

        attempt_id = submit_verification(
            request.user,
            result["name"],
            evidence,
        )

    except InvalidDocument as exc:

        return JsonResponse({
            "error": str(exc)
        }, status=400)

    except PendingAttemptExists as exc:

        return JsonResponse({
            "error": str(exc)
        }, status=409)

    except (
        EvidenceStorageError,
        ImproperlyConfigured,
    ):

        logger.exception(
            "IDV_SUBMIT_STORAGE_FAILED"
        )

        return JsonResponse({
            "error": (
                "Không thể lưu bằng chứng. "
                "Vui lòng thử lại."
            )
        }, status=503)

    return JsonResponse({
        "attempt_id": attempt_id,
        "status": "pending",
        "identity_verified": False,
    }, status=201)


@login_required
@never_cache
@require_GET
def status(request):
    attempt = get_latest_attempt(request.user)

    if not attempt:
        return JsonResponse({
            "status": "not_started",
        })

    return JsonResponse({
        "attempt_id": attempt.pk,
        "status": attempt.status,
        "verified_name": (
            attempt.name
            if attempt.status == "approved"
            else None
        ),
        "expiration_datetime": (
            attempt.expiration_datetime
        ),
    })