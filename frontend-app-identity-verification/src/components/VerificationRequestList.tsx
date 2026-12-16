import { useState } from 'react';
import VerificationRequestDetail from './VerificationRequestDetail';

import type {
  VerificationRequest,
} from '../types/verification';

interface Props {
  requests: VerificationRequest[];
  canCreate: boolean;
  busy: boolean;
  onCreate: () => void;
  onRefresh: () => void;
}

function formatDate(value?: string | null) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('vi-VN');
}

function getStatus(request: VerificationRequest) {
  switch (request.status) {
    case 'created':
      return {
        label: 'Đang xử lý',
        color: 'pending',
      };

    case 'pending':
      return {
        label: 'Chờ xét duyệt',
        color: 'pending',
      };

    case 'approved':
      if (
        request.expiration_datetime &&
        Date.parse(request.expiration_datetime) <= Date.now()
      ) {
        return {
          label: 'Hết hạn',
          color: 'expired',
        };
      }

      return {
        label: 'Đã xác thực',
        color: 'approved',
      };

    case 'denied':
      return {
        label: 'Từ chối',
        color: 'denied',
      };

    default:
      return {
        label: request.status,
        color: 'unknown',
      };
  }
}

export default function VerificationRequestList({
  requests,
  canCreate,
  busy,
  onCreate,
  onRefresh,
}: Props) {
  const [selectedId, setSelectedId] =
    useState<number | null>(null);

  const selectedRequest = requests.find(
    request => request.attempt_id === selectedId,
  );

  return (
    <section
      className="idv-card idv-request-list"
      aria-busy={busy}
    >
      <header className="idv-request-header">
        <div>
          <h2>Danh sách yêu cầu</h2>

          <p className="idv-muted">
            Lịch sử yêu cầu xác thực danh tính.
          </p>
        </div>

        <div className="idv-request-actions">
          <button
            type="button"
            className="idv-button idv-button-secondary"
            disabled={busy}
            onClick={onRefresh}
          >
            Làm mới
          </button>

          <button
            type="button"
            className="idv-button idv-button-primary"
            disabled={!canCreate || busy}
            onClick={onCreate}
          >
            + Tạo yêu cầu
          </button>
        </div>
      </header>

      {!canCreate && (
        <p className="idv-request-notice">
          Bạn hiện chưa thể tạo yêu cầu mới.
          Vui lòng kiểm tra trạng thái xác thực.
        </p>
      )}

      {requests.length === 0 ? (
        <div className="idv-request-empty">
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6M8 13h8M8 17h5" />
          </svg>

          <h3>Chưa có yêu cầu xác thực</h3>

          <p>
            {canCreate
              ? 'Nhấn Tạo yêu cầu để bắt đầu.'
              : 'Chưa có hồ sơ được hiển thị.'}
          </p>
        </div>
      ) : (
        <div className="idv-request-table-wrapper">
          <table className="idv-request-table">
            <thead>
              <tr>
                <th scope="col">Mã yêu cầu</th>
                <th scope="col">Ngày tạo</th>
                <th scope="col">Trạng thái</th>
                <th scope="col">Hiệu lực đến</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {requests.map(request => {
                const state = getStatus(request);

                return (
                  <tr key={request.attempt_id}>
                    <td>#{request.attempt_id}</td>

                    <td>
                      {formatDate(request.created_at)}
                    </td>

                    <td>
                      <span
                        className={
                          `idv-request-status is-${state.color}`
                        }
                      >
                        {state.label}
                      </span>
                    </td>

                    <td>
                      {formatDate(
                        request.expiration_datetime,
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="idv-request-detail-button"
                        aria-label={`Chi tiết yêu cầu ${request.attempt_id}`}
                        onClick={() =>
                          setSelectedId(request.attempt_id)}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          aria-hidden="true"
                        >
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>

                        Chi tiết
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {selectedRequest && (
        <VerificationRequestDetail
          key={selectedRequest.attempt_id}
          request={selectedRequest}
          statusLabel={getStatus(selectedRequest).label}
          onClose={() => setSelectedId(null)}
        />
      )}
    </section>
  );
}
