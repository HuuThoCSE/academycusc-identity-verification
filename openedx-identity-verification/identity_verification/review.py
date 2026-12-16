from datetime import timedelta

from django.contrib.admin.models import LogEntry, CHANGE
from django.contrib.contenttypes.models import ContentType
from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.utils import timezone

from lms.djangoapps.verify_student.api import (
    update_verification_attempt,
)
from lms.djangoapps.verify_student.models import (
    VerificationAttempt,
)
from lms.djangoapps.verify_student.statuses import (
    VerificationAttemptStatus,
)

from .models import VerificationReview
from .evidence import verify_complete_evidence
from .storage.base import EvidenceStorageError


class InvalidReview(ValueError):
    pass


def can_review(reviewer):
    return (
        reviewer.is_authenticated
        and reviewer.is_active
        and reviewer.is_staff
        and reviewer.has_perm(
            "verify_student.change_verificationattempt"
        )
    )


@transaction.atomic
def review_attempt(
    reviewer,
    attempt_id,
    decision,
    confirmed=False,
    verified_name=None,
    rejection_reason=None,
):
    if not can_review(reviewer):
        raise PermissionDenied()

    if not confirmed:
        raise InvalidReview(
            "Chưa xác nhận kết quả đối chiếu."
        )


    rejection_reason = (rejection_reason or "").strip()

    if decision == "deny" and not rejection_reason:
        raise InvalidReview(
            "Vui lòng nhập lý do từ chối."
        )

    if len(rejection_reason) > 1000:
        raise InvalidReview(
            "Lý do từ chối không được vượt quá 1000 ký tự."
        )

    if decision == "approve":
        rejection_reason = ""

    if decision not in {"approve", "deny"}:
        raise InvalidReview(
            "Quyết định không hợp lệ."
        )

    attempt = (
        VerificationAttempt.objects
        .select_for_update()
        .get(pk=attempt_id)
    )

    if attempt.user_id == reviewer.pk:
        raise PermissionDenied()

    if attempt.status != VerificationAttemptStatus.PENDING:
        raise InvalidReview(
            "Yêu cầu không còn ở trạng thái chờ duyệt."
        )

    try:
        verify_complete_evidence(attempt.pk)

    except EvidenceStorageError as exc:
        raise InvalidReview(
            "Không có bằng chứng đầy đủ "
            "hoặc kho lưu trữ không khả dụng."
        ) from exc

    if decision == "approve":
        verified_name = (verified_name or "").strip()

        max_length = (
            VerificationAttempt._meta
            .get_field("name")
            .max_length
        )

        if not verified_name or len(verified_name) > max_length:
            raise InvalidReview(
                "Họ tên đã đối chiếu không hợp lệ."
            )

        status = VerificationAttemptStatus.APPROVED

        expiration = (
            timezone.now() + timedelta(days=365)
        )

    else:
        status = VerificationAttemptStatus.DENIED
        expiration = None
        verified_name = attempt.name

    update_verification_attempt(
        attempt_id=attempt.pk,
        name=verified_name,
        status=status,
        expiration_datetime=expiration,
    )

    VerificationReview.objects.update_or_create(
        attempt=attempt,
        defaults={
            "reviewer": reviewer,
            "reviewed_at": timezone.now(),
            "rejection_reason": rejection_reason,
        },
    )

    attempt.refresh_from_db()

    LogEntry.objects.create(
        user_id=reviewer.pk,
        content_type=ContentType.objects.get_for_model(
            VerificationAttempt
        ),
        object_id=str(attempt.pk),
        object_repr=f"VerificationAttempt #{attempt.pk}",
        action_flag=CHANGE,
        change_message=f"IDV manual review: {decision}",
    )

    return attempt