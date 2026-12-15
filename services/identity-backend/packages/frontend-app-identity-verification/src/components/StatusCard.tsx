import type {
  VerificationStatus,
} from '../types/verification';

import useCurrentTime from '../hooks/useCurrentTime';

const STATUS_CONFIG = {
  not_started: {
    title: 'Chưa xác thực',
    description: 'Bạn chưa gửi yêu cầu xác thực danh tính.',
    tone: 'warning',
  },
  created: {
    title: 'Đang khởi tạo',
    description: 'Hồ sơ đang được chuẩn bị.',
    tone: 'neutral',
  },
  pending: {
    title: 'Đang chờ xét duyệt',
    description: 'Hồ sơ đang được kiểm tra.',
    tone: 'info',
  },
  approved: {
    title: 'Đã được phê duyệt',
    description: 'Danh tính đã được xác minh.',
    tone: 'success',
  },
  denied: {
    title: 'Xác thực không thành công',
    description: 'Vui lòng kiểm tra và gửi lại hồ sơ.',
    tone: 'danger',
  },
  expired: {
    title: 'Xác thực hết hạn',
    description: 'Vui lòng xác thực lại danh tính.',
    tone: 'warning',
  },
  unknown_expiration: {
    title: 'Đã phê duyệt',
    description: 'Cần kiểm tra lại thời hạn xác thực.',
    tone: 'neutral',
  },
};

interface Props {
  status: VerificationStatus;
  expiration?: string | null;
}

export default function StatusCard({
  status,
  expiration,
}: Props) {
  const currentTime = useCurrentTime();

  const expirationTime = expiration
    ? Date.parse(expiration)
    : Number.NaN;

  const expired =
    status === 'approved' &&
    Number.isFinite(expirationTime) &&
    expirationTime <= currentTime;

  const unknownExpiration =
    status === 'approved' &&
    !Number.isFinite(expirationTime);

  const config = STATUS_CONFIG[
    expired
      ? 'expired'
      : unknownExpiration
        ? 'unknown_expiration'
        : status
  ];

  return (
    <section
      className={`idv-status idv-status--${config.tone}`}
      aria-live="polite"
    >
      <div
        className="idv-status-indicator"
        aria-hidden="true"
      />

      <div>
        <strong>{config.title}</strong>

        <p>{config.description}</p>

        {expiration &&
          Number.isFinite(expirationTime) && (
            <small>
              Thời hạn:{' '}
              {new Date(expiration)
                .toLocaleDateString('vi-VN')}
            </small>
          )}
      </div>
    </section>
  );
}
