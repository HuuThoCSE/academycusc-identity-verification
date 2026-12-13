from django.urls import path

from . import views
from . import review_views
from . import evidence_views


urlpatterns = [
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
        "review/<int:attempt_id>/",
        review_views.review_page,
        name="review",
    ),
]