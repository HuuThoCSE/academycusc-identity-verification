from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404, render
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_http_methods

from lms.djangoapps.verify_student.models import (
    VerificationAttempt,
)

from .review import (
    can_review,
    review_attempt,
    InvalidReview,
)


@login_required
@never_cache
@csrf_protect
@require_http_methods(["GET", "POST"])
def review_page(request, attempt_id):

    if not can_review(request.user):
        raise PermissionDenied()

    attempt = get_object_or_404(
        VerificationAttempt.objects.select_related("user"),
        pk=attempt_id,
    )
    if attempt.user_id == request.user.pk:
        raise PermissionDenied()

    message = None
    error = None
    response_status = 200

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
                    "verified_name"
                ),
                rejection_reason=request.POST.get(
                    "rejection_reason", ""
                ),
            )

            message = "Đã xử lý yêu cầu xác thực."

        except InvalidReview as exc:
            error = str(exc)
            response_status = 400

    response = render(
        request,
        "identity_verification/review_three_images.html",
        {
            "attempt": attempt,
            "rejection_reason": request.POST.get(
                "rejection_reason", ""
            ),
            "message": message,
            "error": error,
        },
        status=response_status,
    )

    response["Referrer-Policy"] = "same-origin"

    return response
