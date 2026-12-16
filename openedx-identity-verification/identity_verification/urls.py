from django.urls import path

from . import views
from . import review_views
from . import review_detail_api
from . import review_api
from . import evidence_views


urlpatterns = [
    path(
        "api/v1/reviews/<int:attempt_id>/",
        review_detail_api.review_detail,
        name="review-detail",
    ),
    path(
        "api/v1/reviews/",
        review_api.review_queue,
        name="review-queue",
    ),
    path(
        "",
        views.page,
        name="page",
    ),
    path(
        "api/v1/health/",
        views.health,
        name="health",
    ),
    path(
        "api/v1/csrf/",
        views.csrf,
        name="csrf",
    ),
    path(
        "api/v1/scan/",
        views.scan,
        name="scan",
    ),
    path(
        "api/v1/submit/",
        views.submit,
        name="submit",
    ),
    path(
        "api/v1/status/",
        views.status,
        name="status",
    ),
    path(
        "api/v1/review/<int:attempt_id>/evidence/",
        evidence_views.evidence_image,
        name="evidence",
    ),
    path(
        "api/v1/review/<int:attempt_id>/evidence/<str:kind>/",
        evidence_views.evidence_image,
        name="evidence-kind",
    ),
    path(
        "review/<int:attempt_id>/",
        review_views.review_page,
        name="review",
    ),
]
