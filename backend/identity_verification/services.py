from django.contrib.auth import get_user_model
from django.db import transaction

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

from .storage.factory import get_evidence_storage
from .storage.service import evidence_key


class PendingAttemptExists(ValueError):
    pass


@transaction.atomic
def submit_verification(user, name, evidence):

    User = get_user_model()

    User.objects.select_for_update().get(
        pk=user.pk
    )

    pending_exists = VerificationAttempt.objects.filter(
        user=user,
        status__in=[
            VerificationAttemptStatus.CREATED,
            VerificationAttemptStatus.PENDING,
        ],
    ).exists()

    if pending_exists:
        raise PendingAttemptExists(
            "Đã có yêu cầu xác thực đang xử lý."
        )

    storage = get_evidence_storage()

    attempt_id = create_verification_attempt(
        user=user,
        name=name,
        status=VerificationAttemptStatus.CREATED,
        expiration_datetime=None,
        hide_status_from_user=False,
    )

    key = evidence_key(attempt_id)

    storage.save(key, evidence)

    update_verification_attempt(
        attempt_id=attempt_id,
        status=VerificationAttemptStatus.PENDING,
        expiration_datetime=None,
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