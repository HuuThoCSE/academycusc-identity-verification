import React from 'react';
import type {
  DocumentData,
} from '../types/verification';

interface Props {
  document: DocumentData;
}

export default function QRResult({
  document,
}: Props) {
  return (
    <section className="idv-document">
      <h2>Thông tin giấy tờ</h2>

      <div className="idv-notice">
        Đã đọc mã QR thành công.
        Danh tính chưa được xác minh.
      </div>

      <dl className="idv-document-grid">
        <div>
          <dt>Họ và tên</dt>
          <dd>{document.name}</dd>
        </div>

        <div>
          <dt>Số định danh cá nhân</dt>
          <dd>{document.masked_personal_id}</dd>
        </div>

        <div>
          <dt>Ngày sinh</dt>
          <dd>{document.birth_date}</dd>
        </div>
      </dl>
    </section>
  );
}