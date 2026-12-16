from django.core.paginator import Paginator
from django.db.models import Count, Q
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

from lms.djangoapps.verify_student.models import (
    VerificationAttempt,
)

from lms.djangoapps.verify_student.statuses import (
    VerificationAttemptStatus,
)

from .review import can_review


@never_cache
@require_GET
def review_queue(request):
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

    allowed_statuses = {
        "all",
        VerificationAttemptStatus.PENDING,
        VerificationAttemptStatus.APPROVED,
        VerificationAttemptStatus.DENIED,
    }

    status = request.GET.get(
        "status",
        VerificationAttemptStatus.PENDING,
    )

    if status not in allowed_statuses:
        return JsonResponse(
            {"error": "Invalid status"},
            status=400,
        )

    search = request.GET.get(
        "search", ""
    ).strip()[:100]

    queryset = (
        VerificationAttempt.objects
        .select_related("user", "identity_review")
        .exclude(user_id=request.user.pk)
        .filter(
            status__in=[
                VerificationAttemptStatus.PENDING,
                VerificationAttemptStatus.APPROVED,
                VerificationAttemptStatus.DENIED,
            ],
        )
    )

    counts = {
        row["status"]: row["total"]
        for row in (
            queryset.order_by()
            .values("status")
            .annotate(total=Count("id"))
        )
    }

    summary = {
        "total": sum(counts.values()),
        "pending": counts.get(
            VerificationAttemptStatus.PENDING, 0
        ),
        "approved": counts.get(
            VerificationAttemptStatus.APPROVED, 0
        ),
        "denied": counts.get(
            VerificationAttemptStatus.DENIED, 0
        ),
    }

    if status != "all":
        queryset = queryset.filter(status=status)

    if search:
        queryset = queryset.filter(
            Q(user__username__icontains=search)
            | Q(name__icontains=search)
        )

    queryset = queryset.order_by(
        "-created_at", "-pk"
    )

    paginator = Paginator(queryset, 20)

    page = paginator.get_page(
        request.GET.get("page", 1)
    )

    results = []

    for attempt in page.object_list:
        review = getattr(
            attempt, "identity_review", None
        )

        results.append({
            "attempt_id": attempt.pk,
            "user_id": attempt.user_id,
            "username": attempt.user.username,
            "full_name": attempt.name,
            "status": attempt.status,
            "created_at": attempt.created_at,
            "updated_at": attempt.updated_at,
            "status_changed": attempt.status_changed,
            "expiration_datetime":
                attempt.expiration_datetime,
            "reviewer_id":
                review.reviewer_id if review else None,
            "reviewed_at":
                review.reviewed_at if review else None,
        })

    return JsonResponse({
        "summary": summary,
        "count": paginator.count,
        "page": page.number,
        "page_size": paginator.per_page,
        "total_pages": paginator.num_pages,
        "has_next": page.has_next(),
        "has_previous": page.has_previous(),
        "results": results,
    })
