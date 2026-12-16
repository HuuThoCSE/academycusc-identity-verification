import {
  useEffect,
  useState,
} from 'react';

import StatusCard from '../components/StatusCard';
import VerificationRequestList from '../components/VerificationRequestList';
import StepIndicator from '../components/StepIndicator';
import DocumentUpload from '../components/DocumentUpload';
import DocumentPreview from '../components/DocumentPreview';
import CameraCapture from '../components/CameraCapture';
import QRResult from '../components/QRResult';
import DocumentInformation from '../components/DocumentInformation';

import useCurrentTime from '../hooks/useCurrentTime';
import useDocumentScan from '../hooks/useDocumentScan';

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
import '../styles/requests.css';

export default function VerificationPage() {
  const currentTime = useCurrentTime();

  const [step, setStep] = useState(0);
  const [formOpen, setFormOpen] = useState(false);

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

  const [scanRetry, setScanRetry] = useState(0);

  const frontScan = useDocumentScan(
    frontImage,
    scanRetry,
  );

  const backScan = useDocumentScan(
    backImage,
    scanRetry,
  );

  const scanLoading =
    frontScan.loading || backScan.loading;

  const extractedDocument =
    frontScan.document ?? backScan.document;

  const scanError =
    frontScan.error ||
    backScan.error ||
    (
      frontImage &&
      backImage &&
      !scanLoading &&
      !extractedDocument
        ? 'Không tìm thấy QR hợp lệ trên hai mặt Căn cước.'
        : ''
    );

  function updateFrontImage(file: File | null) {
    setFrontImage(file);
    setDocumentData(null);
    setFaceImage(null);
    setConsent(false);
    setError('');
  }

  function updateBackImage(file: File | null) {
    setBackImage(file);
    setDocumentData(null);
    setFaceImage(null);
    setConsent(false);
    setError('');
  }

  function closeRequest() {
    if (busy) {
      return;
    }

    setCameraOpen(false);
    setFrontImage(null);
    setBackImage(null);
    setFaceImage(null);
    setDocumentData(null);
    setConsent(false);
    setError('');
    setStep(0);
    setFormOpen(false);
  }

  function goBack() {
    if (busy) {
      return;
    }

    setCameraOpen(false);
    setConsent(false);
    setError('');

    setStep(previous =>
      Math.max(0, previous - 1),
    );
  }

  async function scan() {
    if (
      !frontImage ||
      !backImage ||
      !extractedDocument ||
      scanLoading ||
      scanError ||
      busy
    ) {
      return;
    }

    setBusy(true);
    setError('');
    setDocumentData(null);
    setConsent(false);

    try {
      const result = await scanDocuments(
        frontImage,
        backImage,
      );

      if (!result.qr_decoded || !result.document) {
        throw new Error(
          'Không thể xác nhận thông tin hai mặt Căn cước.',
        );
      }

      setDocumentData(result.document);
      setStep(1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể kiểm tra giấy tờ.',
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

      setStatus(previous => ({
        ...previous,
        attempt_id: result.attempt_id,
        status: result.status,
        can_create: false,
        requests: [
          {
            attempt_id: result.attempt_id,
            status: result.status,
            created_at: new Date().toISOString(),
          },
          ...(previous?.requests ?? []).filter(
            request => request.attempt_id !== result.attempt_id,
          ),
        ],
      }));

      setFormOpen(false);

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

  const legacyCanStart =
    !!status &&
    !pending &&
    !approved &&
    !unknownExpiration;

  const canStart =
    status?.can_create ?? legacyCanStart;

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

        {status && !formOpen && (
          <VerificationRequestList
            requests={status.requests ?? []}
            canCreate={canStart}
            busy={busy}
            onRefresh={refreshStatus}
            onCreate={() => {
              if (canStart && !busy) {
                setStep(0);
                setError('');
                setFormOpen(true);
              }
            }}
          />
        )}

        {formOpen && canStart && step < 3 && (
          <section
            className="idv-card"
            aria-busy={busy}
          >
            <div className="idv-request-form-header">
              <h2>Yêu cầu xác thực mới</h2>

              <button
                type="button"
                className="idv-button idv-button-secondary"
                disabled={busy}
                onClick={closeRequest}
              >
                Hủy yêu cầu
              </button>
            </div>

            <StepIndicator step={step} />

            {step === 0 && (
              <>
                <h2>Giấy tờ tùy thân</h2>

                <p className="idv-muted">
                  Vui lòng tải cả hai mặt Căn cước.
                  Ảnh cần rõ nét và đầy đủ thông tin.
                </p>

                <p className="idv-scan-notice">
                  Hệ thống tự động đọc mã QR trên ảnh
                  Căn cước để trích xuất thông tin
                  xác minh danh tính.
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

                <DocumentInformation
                  document={extractedDocument}
                  loading={scanLoading}
                  error={scanError}
                />

                {scanError && (
                  <button
                    type="button"
                    className="idv-button idv-button-secondary"
                    disabled={scanLoading || busy}
                    onClick={() => setScanRetry(value => value + 1)}
                  >
                    Đọc lại thông tin
                  </button>
                )}

                <aside className="idv-document-help">
                  <strong>Lưu ý khi tải ảnh</strong>

                  <ul>
                    <li>Ảnh rõ nét, đủ bốn góc.</li>
                    <li>Không bị lóa hoặc che khuất.</li>
                    <li>Mã QR phải nhìn thấy rõ.</li>
                    <li>Mỗi ảnh không vượt quá 5 MB.</li>
                  </ul>
                </aside>

                

                <div className="idv-actions">
                  <button
                    type="button"
                    className="idv-button idv-button-primary"
                    disabled={
                      !frontImage ||
                      !backImage ||
                      !extractedDocument ||
                      !!scanError ||
                      scanLoading ||
                      busy
                    }
                    onClick={scan}
                  >
                    {scanLoading
                      ? 'Đang đọc thông tin...'
                      : busy
                        ? 'Đang kiểm tra giấy tờ...'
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
                      setConsent(false);
                      setStep(2);
                    }}
                  >
                    Xác thực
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
                  <h2>Xác nhận và gửi</h2>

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

                  <div className="idv-confirmation">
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
                        Tôi xác nhận thông tin trên là đúng
                        và đồng ý cho đơn vị vận hành thu thập,
                        xử lý ảnh Căn cước và ảnh chân dung
                        nhằm mục đích xác minh danh tính.
                      </span>
                    </label>
                  </div>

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

        {pending && formOpen && (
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

        {approved && formOpen && (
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
