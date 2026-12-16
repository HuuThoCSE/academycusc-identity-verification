import { useEffect, useRef } from 'react';

import type {
  VerificationRequest,
} from '../types/verification';

interface Props {
  request: VerificationRequest;
  statusLabel: string;
  onClose: () => void;
}

function formatDate(value?: string | null) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('vi-VN');
}

export default function VerificationRequestDetail({
  request,
  statusLabel,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="idv-detail-modal"
      aria-labelledby="idv-detail-title"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="idv-detail-header">
        <h2 id="idv-detail-title">
          Chi tiết yêu cầu #{request.attempt_id}
        </h2>

        <button
          type="button"
          className="idv-detail-close"
          aria-label="Đóng chi tiết"
          onClick={onClose}
        >
          ×
        </button>
      </header>

      <div className="idv-detail-body">
        <dl className="idv-detail-information">
          <dt>Mã yêu cầu</dt>
          <dd>#{request.attempt_id}</dd>

          <dt>Ngày tạo</dt>
          <dd>{formatDate(request.created_at)}</dd>

          <dt>Trạng thái</dt>
          <dd>{statusLabel}</dd>

          <dt>Ngày xét duyệt</dt>
          <dd>{formatDate(request.reviewed_at)}</dd>

          <dt>Hiệu lực đến</dt>
          <dd>
            {formatDate(request.expiration_datetime)}
          </dd>
        </dl>

        {request.status === 'denied' && (
          <section className="idv-detail-rejection">
            <h3>Lý do từ chối</h3>

            <p>
              {request.rejection_reason?.trim()
                || 'Chưa có nội dung lý do từ chối.'}
            </p>

            <small>
              Vui lòng kiểm tra lại thông tin
              và tạo yêu cầu xác thực mới.
            </small>
          </section>
        )}
      </div>

      <footer className="idv-detail-footer">
        <button
          type="button"
          className="idv-button idv-button-secondary"
          onClick={onClose}
        >
          Đóng
        </button>
      </footer>
    </dialog>
  );
}
