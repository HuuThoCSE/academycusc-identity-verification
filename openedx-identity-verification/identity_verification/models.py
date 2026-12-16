from django.conf import settings
from django.db import models


class VerificationReview(models.Model):

    id = models.BigAutoField(primary_key=True)

    attempt = models.OneToOneField(
        "verify_student.VerificationAttempt",
        on_delete=models.CASCADE,
        related_name="identity_review",
    )

    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="identity_verification_reviews",
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    review_notes = models.TextField(
        blank=True,
        default="",
    )

    rejection_reason = models.TextField(
        blank=True,
        default="",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "identity_verification_review"

        verbose_name = "Verification Review"
        verbose_name_plural = "Verification Reviews"

        ordering = ["-created_at"]

    def __str__(self):
        return f"Verification Review #{self.attempt_id}"
