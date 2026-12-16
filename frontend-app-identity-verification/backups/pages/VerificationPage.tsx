import {
  useEffect,
  useState,
} from 'react';

import StatusCard from '../components/StatusCard';
import StepIndicator from '../components/StepIndicator';
import DocumentUpload from '../components/DocumentUpload';
import DocumentPreview from '../components/DocumentPreview';
import CameraCapture from '../components/CameraCapture';
import QRResult from '../components/QRResult';

import useCurrentTime from '../hooks/useCurrentTime';

import {
  getStatus,
  scanDocuments,
  submitDocuments,
} from '../api/verification';

import type {
  DocumentData,
  StatusResponse,
} from '../types/verification';

import '../styles/verification.css';
import '../styles/documents.css';

export default function VerificationPage() {
  const currentTime = useCurrentTime();

  const [step, setStep] = useState(0);

  const [frontImage, setFrontImage] =
    useState<File | null>(null);

  const [backImage, setBackImage] =
    useState<File | null>(null);

  const [faceImage, setFaceImage] =
    useState<File | null>(null);

  const [documentData, setDocumentData] =
    useState<DocumentData | null>(null);

  const [status, setStatus] =
    useState<StatusResponse | null>(null);

  const [cameraOpen, setCameraOpen] =
    useState(false);

  const [consent, setConsent] =
    useState(false);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState('');

  useEffect(() => {
    let active = true;

    getStatus()
      .then(data => {
        if (active) {
          setStatus(data);
        }
      })
      .catch(err => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tải trạng thái.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function updateFrontImage(file: File | null) {
    setFrontImage(file);
    setDocumentData(null);
    setError('');
  }

  function updateBackImage(file: File | null) {
    setBackImage(file);
    setDocumentData(null);
    setError('');
  }

  function goBack() {
    if (busy) {
      return;
    }

    setCameraOpen(false);
    setError('');

    setStep(previous =>
      Math.max(0, previous - 1),
    );
  }

  async function scan() {
    if (
      !frontImage ||
      !backImage ||
      !consent ||
      busy
    ) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      const result = await scanDocuments(
        frontImage,
        backImage,
      );

      if (!result.qr_decoded || !result.document) {
        throw new Error(
          'Không thể đọc thông tin QR từ giấy tờ.',
        );
      }

      setDocumentData(result.document);
      setStep(1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể đọc mã QR.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (
      !frontImage ||
      !backImage ||
      !faceImage ||
      !documentData ||
      !consent ||
      busy
    ) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      const result = await submitDocuments({
        frontImage,
        backImage,
        faceImage,
      });

      setStatus({
        attempt_id: result.attempt_id,
        status: result.status,
      });

      setCameraOpen(false);
      setFrontImage(null);
      setBackImage(null);
      setFaceImage(null);
      setDocumentData(null);
      setConsent(false);
      setStep(3);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi hồ sơ xác thực.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function refreshStatus() {
    if (busy) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      const result = await getStatus();

      setStatus(result);

      if (
        result.status === 'denied' ||
        result.status === 'not_started'
      ) {
        setStep(0);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật trạng thái.',
      );
    } finally {
      setBusy(false);
    }
  }

  const pending =
    status?.status === 'pending' ||
    status?.status === 'created';

  const approved =
    status?.status === 'approved' &&
    !!status.expiration_datetime &&
    Date.parse(status.expiration_datetime) >
      currentTime;

  const unknownExpiration =
    status?.status === 'approved' &&
    (
      !status.expiration_datetime ||
      !Number.isFinite(
        Date.parse(status.expiration_datetime),
      )
    );

  const canStart =
    !!status &&
    !pending &&
    !approved &&
    !unknownExpiration;

  return (
    <main className="idv-page">
      <div className="idv-container">

        <header className="idv-page-header">
          <span className="idv-breadcrumb">
            Tài khoản / Xác thực danh tính
          </span>

          <h1>Xác thực danh tính</h1>

          <p>
            Xác minh thông tin cá nhân của bạn.
          </p>
        </header>

        {status && (
          <StatusCard
            status={status.status}
            expiration={status.expiration_datetime}
          />
        )}

        {error && (
          <div
            role="alert"
            className="idv-error"
          >
            {error}
          </div>
        )}

        {!status && (
          <section className="idv-card">
            <p>
              {error
                ? 'Không thể tải trạng thái xác thực.'
                : 'Đang tải thông tin xác thực...'}
            </p>

            {error && (
              <button
                type="button"
                className="idv-button idv-button-secondary"
                disabled={busy}
                onClick={refreshStatus}
              >
                Thử lại
              </button>
            )}
          </section>
        )}

        {canStart && step < 3 && (
          <section
            className="idv-card"
            aria-busy={busy}
          >
            <StepIndicator step={step} />

            {step === 0 && (
              <>
                <h2>Giấy tờ tùy thân</h2>

                <p className="idv-muted">
                  Vui lòng tải cả hai mặt Căn cước.
                  Ảnh cần rõ nét và đầy đủ thông tin.
                </p>

                <div className="idv-document-upload-grid">

                  <section className="idv-document-panel">
                    <header className="idv-document-panel-header">
                      <h3>Mặt trước Căn cước</h3>

                      {frontImage && (
                        <span className="idv-document-ready">
                          Đã nhận
                        </span>
                      )}
                    </header>

                    <DocumentUpload
                      title="Tải ảnh mặt trước"
                      file={frontImage}
                      disabled={busy}
                      onChange={updateFrontImage}
                    />
                  </section>

                  <section className="idv-document-panel">
                    <header className="idv-document-panel-header">
                      <h3>Mặt sau Căn cước</h3>

                      {backImage && (
                        <span className="idv-document-ready">
                          Đã nhận
                        </span>
                      )}
                    </header>

                    <DocumentUpload
                      title="Tải ảnh mặt sau"
                      file={backImage}
                      disabled={busy}
                      onChange={updateBackImage}
                    />
                  </section>

                </div>

                <aside className="idv-document-help">
                  <strong>Lưu ý khi tải ảnh</strong>

                  <ul>
                    <li>Ảnh rõ nét, đủ bốn góc.</li>
                    <li>Không bị lóa hoặc che khuất.</li>
                    <li>Mã QR phải nhìn thấy rõ.</li>
                    <li>Mỗi ảnh không vượt quá 5 MB.</li>
                  </ul>
                </aside>

                <label className="idv-consent">
                  <input
                    type="checkbox"
                    checked={consent}
                    disabled={busy}
                    onChange={event =>
                      setConsent(event.target.checked)
                    }
                  />

                  <span>
                    Tôi đã đọc thông báo xử lý dữ liệu
                    và đồng ý cung cấp hình ảnh để
                    xác thực danh tính.
                  </span>
                </label>

                <div className="idv-actions">
                  <button
                    type="button"
                    className="idv-button idv-button-primary"
                    disabled={
                      !frontImage ||
                      !backImage ||
                      !consent ||
                      busy
                    }
                    onClick={scan}
                  >
                    {busy
                      ? 'Đang đọc mã QR...'
                      : 'Tiếp tục chụp khuôn mặt'}
                  </button>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h2>Chụp ảnh khuôn mặt</h2>

                <p className="idv-muted">
                  Nhìn thẳng vào camera,
                  đảm bảo đủ ánh sáng và
                  không che khuất khuôn mặt.
                </p>

                {cameraOpen ? (
                  <CameraCapture
                    facingMode="user"
                    onCapture={file => {
                      setFaceImage(file);
                      setCameraOpen(false);
                    }}
                    onCancel={() => {
                      setCameraOpen(false);
                    }}
                  />
                ) : faceImage ? (
                  <div className="idv-face-preview">
                    <DocumentPreview
                      file={faceImage}
                      title="Ảnh khuôn mặt"
                      onReplace={() => {
                        setFaceImage(null);
                        setCameraOpen(true);
                      }}
                    />
                  </div>
                ) : (
                  <div className="idv-camera-placeholder">
                    <div
                      className="idv-face-placeholder"
                      aria-hidden="true"
                    >
                      <span />
                    </div>

                    <h3>Chụp ảnh trực tiếp</h3>

                    <p>
                      Cho phép trình duyệt sử dụng camera
                      để tiếp tục.
                    </p>

                    <button
                      type="button"
                      className="idv-button idv-button-primary"
                      onClick={() => setCameraOpen(true)}
                    >
                      Mở camera
                    </button>
                  </div>
                )}

                <div className="idv-document-help">
                  <ul>
                    <li>Không đeo khẩu trang.</li>
                    <li>Không đeo kính râm.</li>
                    <li>Nhìn thẳng vào camera.</li>
                  </ul>
                </div>

                <div className="idv-actions">
                  <button
                    type="button"
                    className="idv-button idv-button-secondary"
                    onClick={goBack}
                  >
                    Quay lại
                  </button>

                  <button
                    type="button"
                    className="idv-button idv-button-primary"
                    disabled={!faceImage || cameraOpen}
                    onClick={() => {
                      setCameraOpen(false);
                      setStep(2);
                    }}
                  >
                    Kiểm tra hồ sơ
                  </button>
                </div>
              </>
            )}

            {step === 2 &&
              frontImage &&
              backImage &&
              faceImage &&
              documentData && (
                <>
                  <h2>Kiểm tra hồ sơ</h2>

                  <p className="idv-muted">
                    Kiểm tra lại ba hình ảnh và thông tin
                    trước khi gửi yêu cầu xác thực.
                  </p>

                  <div className="idv-document-review-grid">
                    <DocumentPreview
                      file={frontImage}
                      title="Mặt trước"
                      disabled={busy}
                      onReplace={() => setStep(0)}
                    />

                    <DocumentPreview
                      file={backImage}
                      title="Mặt sau"
                      disabled={busy}
                      onReplace={() => setStep(0)}
                    />

                    <DocumentPreview
                      file={faceImage}
                      title="Khuôn mặt"
                      disabled={busy}
                      onReplace={() => setStep(1)}
                    />
                  </div>

                  <QRResult document={documentData} />

                  <aside className="idv-document-help">
                    <strong>Bảo mật hồ sơ</strong>

                    <p>
                      Hình ảnh được gửi để phục vụ
                      quy trình đối chiếu danh tính.
                      Đọc QR không đồng nghĩa
                      đã xác thực thành công.
                    </p>
                  </aside>

                  <div className="idv-actions">
                    <button
                      type="button"
                      className="idv-button idv-button-secondary"
                      disabled={busy}
                      onClick={goBack}
                    >
                      Quay lại
                    </button>

                    <button
                      type="button"
                      className="idv-button idv-button-primary"
                      disabled={busy || !consent}
                      onClick={submit}
                    >
                      {busy
                        ? 'Đang gửi hồ sơ...'
                        : 'Gửi hồ sơ xác thực'}
                    </button>
                  </div>
                </>
              )}
          </section>
        )}

        {pending && (
          <section className="idv-card idv-completed">
            <StepIndicator step={3} />

            <div
              className="idv-completed-icon"
              aria-hidden="true"
            >
              ✓
            </div>

            <h2>Hồ sơ đang chờ xét duyệt</h2>

            <p className="idv-muted">
              Quản trị viên sẽ kiểm tra
              giấy tờ và đối chiếu khuôn mặt.
            </p>

            {status?.attempt_id && (
              <p>
                Mã hồ sơ: #{status.attempt_id}
              </p>
            )}

            <button
              type="button"
              className="idv-button idv-button-secondary"
              disabled={busy}
              onClick={refreshStatus}
            >
              {busy
                ? 'Đang cập nhật...'
                : 'Cập nhật trạng thái'}
            </button>
          </section>
        )}

        {approved && (
          <section className="idv-card idv-completed">
            <div
              className="idv-completed-icon"
              aria-hidden="true"
            >
              ✓
            </div>

            <h2>Danh tính đã được xác thực</h2>

            {status?.verified_name && (
              <p>{status.verified_name}</p>
            )}
          </section>
        )}

        {unknownExpiration && (
          <section className="idv-card">
            <p>
              Hồ sơ đã được phê duyệt nhưng chưa
              xác định được thời hạn. Vui lòng
              liên hệ bộ phận hỗ trợ.
            </p>
          </section>
        )}

        <footer className="idv-footer">
          Bảo mật và quyền riêng tư
        </footer>

      </div>
    </main>
  );
}
