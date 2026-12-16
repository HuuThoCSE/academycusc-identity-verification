import type { DocumentData } from '../types/verification';

interface Props {
  document: DocumentData | null;
  loading: boolean;
  error?: string;
}

function formatDate(value?: string) {
  if (!value) {
    return '';
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  return match
    ? `${match[3]}/${match[2]}/${match[1]}`
    : value;
}

export default function DocumentInformation({
  document,
  loading,
  error,
}: Props) {
  const fields = [
    {
      label: 'Số định danh cá nhân',
      value: document?.masked_personal_id,
    },
    {
      label: 'Họ và tên',
      value: document?.name,
    },
    {
      label: 'Ngày sinh',
      value: formatDate(document?.birth_date),
    },
    {
      label: 'Giới tính',
      value: document?.gender,
    },
    {
      label: 'Ngày cấp',
      value: formatDate(document?.issued_date),
    },
    {
      label: 'Ngày hết hạn',
      value: formatDate(document?.expiry_date),
    },
    {
      label: 'Quốc tịch',
      value: document?.nationality,
    },
    {
      label: 'Địa chỉ trên giấy tờ',
      value: document?.address,
      wide: true,
    },
  ];

  return (
    <section
      className="idv-document-information"
      aria-busy={loading}
    >
      <header className="idv-information-header">
        <h3>Thông tin Căn cước</h3>

        {document && !loading && !error && (
          <span className="idv-document-ready">
            Đã đọc thông tin
          </span>
        )}
      </header>

      <p className="idv-muted" role="status">
        {loading
          ? 'Đang đọc thông tin Căn cước...'
          : document
            ? 'Vui lòng kiểm tra thông tin được trích xuất.'
            : 'Thông tin sẽ tự động điền sau khi đọc ảnh.'}
      </p>

      {error && (
        <p className="idv-error" role="alert">
          {error}
        </p>
      )}

      <div className="idv-information-grid">
        {fields.map(field => (
          <label
            key={field.label}
            className={[
              'idv-information-field',
              field.wide ? 'is-wide' : '',
            ].filter(Boolean).join(' ')}
          >
            <span>{field.label}</span>

            <input
              type="text"
              value={field.value ?? ''}
              placeholder="Chưa có dữ liệu"
              readOnly
              autoComplete="off"
            />
          </label>
        ))}
      </div>

      <p className="idv-information-note">
        Thông tin trích xuất không đồng nghĩa
        với việc danh tính đã được xác thực.
      </p>
    </section>
  );
}
