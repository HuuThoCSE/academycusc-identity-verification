from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from lms.djangoapps.verify_student.api import (
    create_verification_attempt,
    update_verification_attempt,
)

from lms.djangoapps.verify_student.models import (
    VerificationAttempt,
)

from lms.djangoapps.verify_student.statuses import (
    VerificationAttemptStatus,
)

from .evidence import save_attempt_evidence

from .storage.factory import get_evidence_storage
from .storage.service import EVIDENCE_KINDS


class PendingAttemptExists(ValueError):
    pass


@transaction.atomic(durable=True)
def reserve_attempt(user, name):
    User = get_user_model()

    User.objects.select_for_update().get(
        pk=user.pk
    )

    attempts = VerificationAttempt.objects.filter(
        user=user
    )

    if attempts.filter(
        status__in=[
            VerificationAttemptStatus.CREATED,
            VerificationAttemptStatus.PENDING,
        ],
    ).exists():
        raise PendingAttemptExists(
            "Đã có yêu cầu xác thực đang xử lý."
        )

    approved_attempts = attempts.filter(
        status=VerificationAttemptStatus.APPROVED,
    )

    if (
        approved_attempts.filter(
            expiration_datetime__gt=timezone.now()
        ).exists()
        or approved_attempts.filter(
            expiration_datetime__isnull=True
        ).exists()
    ):
        raise PendingAttemptExists(
            "Danh tính đã được phê duyệt."
        )

    return create_verification_attempt(
        user=user,
        name=name,
        status=VerificationAttemptStatus.CREATED,
        expiration_datetime=None,
        hide_status_from_user=False,
    )


@transaction.atomic
def mark_attempt_pending(attempt_id, user_id):
    attempt = (
        VerificationAttempt.objects
        .select_for_update()
        .get(
            pk=attempt_id,
            user_id=user_id,
        )
    )

    if attempt.status != VerificationAttemptStatus.CREATED:
        raise PendingAttemptExists(
            "Trạng thái hồ sơ đã thay đổi."
        )

    update_verification_attempt(
        attempt_id=attempt_id,
        status=VerificationAttemptStatus.PENDING,
        expiration_datetime=None,
    )


def submit_verification(user, name, evidence):
    if set(evidence) != set(EVIDENCE_KINDS):
        raise ValueError(
            "Three evidence images are required"
        )

    # Kiểm tra cấu hình trước khi tạo hồ sơ.
    storage = get_evidence_storage()

    attempt_id = reserve_attempt(
        user,
        name,
    )

    save_attempt_evidence(
        attempt_id,
        evidence,
        service=storage,
    )

    mark_attempt_pending(
        attempt_id,
        user.pk,
    )

    return attempt_id


def get_latest_attempt(user):
    return (
        VerificationAttempt.objects
        .filter(
            user=user,
            hide_status_from_user=False,
        )
        .order_by("-created_at", "-pk")
        .first()
    )
