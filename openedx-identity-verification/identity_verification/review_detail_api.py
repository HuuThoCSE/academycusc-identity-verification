from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_http_methods

from django.core.exceptions import PermissionDenied

from lms.djangoapps.verify_student.models import (
    VerificationAttempt,
)

from .review import (
    can_review,
    review_attempt,
    InvalidReview,
)


@never_cache
@csrf_protect
@require_http_methods(["GET", "POST"])
def review_detail(request, attempt_id):

    if not request.user.is_authenticated:
        return JsonResponse(
            {"error": "Authentication required"},
            status=401,
        )

    if not can_review(request.user):
        return JsonResponse(
            {"error": "Permission denied"},
            status=403,
        )

    attempt = (
        VerificationAttempt.objects
        .select_related("user", "identity_review")
        .filter(pk=attempt_id)
        .first()
    )

    if attempt is None:
        return JsonResponse(
            {"error": "Request not found"},
            status=404,
        )

    if attempt.user_id == request.user.pk:
        return JsonResponse(
            {"error": "Permission denied"},
            status=403,
        )

    if request.method == "POST":
        try:
            attempt = review_attempt(
                reviewer=request.user,
                attempt_id=attempt_id,
                decision=request.POST.get("decision"),
                confirmed=(
                    request.POST.get("confirmed") == "yes"
                ),
                verified_name=request.POST.get(
                    "verified_name", ""
                ),
                rejection_reason=request.POST.get(
                    "rejection_reason", ""
                ),
            )

        except InvalidReview as exc:
            return JsonResponse(
                {"error": str(exc)},
                status=400,
            )

        except PermissionDenied:
            return JsonResponse(
                {"error": "Permission denied"},
                status=403,
            )

        except VerificationAttempt.DoesNotExist:
            return JsonResponse(
                {"error": "Request not found"},
                status=404,
            )

    review = getattr(attempt, "identity_review", None)

    return JsonResponse({
        "attempt_id": attempt.pk,
        "username": attempt.user.username,
        "full_name": attempt.name,
        "status": attempt.status,
        "created_at": attempt.created_at,
        "rejection_reason": (
            review.rejection_reason if review else ""
        ),
        "reviewed_at": (
            review.reviewed_at if review else None
        ),
        "can_review": attempt.status == "pending",
    })
