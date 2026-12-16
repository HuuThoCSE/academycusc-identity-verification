import '../styles/camera.css';

import {
  useEffect,
  useRef,
  useState,
} from 'react';

interface Props {
  facingMode?: 'user' | 'environment';
  onCapture: (file: File) => void;
  onCancel: () => void;
}

const COUNTDOWN_SECONDS = 3;

export default function CameraCapture({
  facingMode = 'user',
  onCapture,
  onCancel,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const timerRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const busyRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [capturing, setCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    activeRef.current = true;
    busyRef.current = false;

    setReady(false);
    setError('');
    setCountdown(null);
    setCapturing(false);

    async function startCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            'Camera yêu cầu HTTPS hoặc localhost.',
          );
        }

        const stream =
          await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: { ideal: facingMode },
              width: { ideal: 1280 },
              height: { ideal: 960 },
            },
          });

        if (!active) {
          stream.getTracks().forEach(
            track => track.stop(),
          );
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể mở camera.',
          );
        }
      }
    }

    startCamera();

    return () => {
      active = false;
      activeRef.current = false;
      busyRef.current = false;

      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }

      streamRef.current?.getTracks().forEach(
        track => track.stop(),
      );

      streamRef.current = null;
    };
  }, [facingMode]);

  function capture() {
    const video = videoRef.current;
    const currentStream = streamRef.current;

    setCountdown(null);

    if (
      !activeRef.current ||
      !video ||
      !currentStream ||
      video.readyState < 2 ||
      !video.videoWidth ||
      !video.videoHeight
    ) {
      busyRef.current = false;
      setError('Camera chưa sẵn sàng.');
      return;
    }

    const canvas = document.createElement('canvas');

    const scale = Math.min(
      1,
      1600 / Math.max(
        video.videoWidth,
        video.videoHeight,
      ),
    );

    canvas.width = Math.round(
      video.videoWidth * scale,
    );

    canvas.height = Math.round(
      video.videoHeight * scale,
    );

    const context = canvas.getContext('2d');

    if (!context) {
      busyRef.current = false;
      setError('Không thể xử lý hình ảnh.');
      return;
    }

    setCapturing(true);

    try {
      context.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height,
      );

      canvas.toBlob(
        blob => {
          if (
            !activeRef.current ||
            streamRef.current !== currentStream
          ) {
            return;
          }

          busyRef.current = false;
          setCapturing(false);

          if (!blob) {
            setError('Không thể tạo ảnh.');
            return;
          }

          if (blob.size > 5 * 1024 * 1024) {
            setError('Ảnh vượt quá 5 MB.');
            return;
          }

          const file = new File(
            [blob],
            'capture.jpg',
            { type: 'image/jpeg' },
          );

          onCapture(file);
        },
        'image/jpeg',
        0.9,
      );
    } catch {
      busyRef.current = false;
      setCapturing(false);
      setError('Không thể chụp ảnh. Vui lòng thử lại.');
    }
  }

  function startCountdown() {
    if (
      !ready ||
      busyRef.current ||
      !activeRef.current
    ) {
      return;
    }

    busyRef.current = true;

    setError('');
    setCountdown(COUNTDOWN_SECONDS);

    const deadline =
      performance.now() + COUNTDOWN_SECONDS * 1000;

    timerRef.current = window.setInterval(() => {
      const remaining = Math.ceil(
        (deadline - performance.now()) / 1000,
      );

      if (remaining <= 0) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }

        capture();
        return;
      }

      setCountdown(remaining);
    }, 100);
  }

  function cancelCamera() {
    activeRef.current = false;
    busyRef.current = false;

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setCountdown(null);
    setCapturing(false);

    streamRef.current?.getTracks().forEach(
      track => track.stop(),
    );

    onCancel();
  }

  return (
    <section className="idv-camera">
      <div className="idv-camera-viewport">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          onCanPlay={() => setReady(true)}
        />

        <div
          className={
            facingMode === 'user'
              ? 'idv-face-guide'
              : 'idv-card-guide'
          }
          aria-hidden="true"
        />

        {countdown !== null && (
          <div
            className="idv-camera-countdown"
            role="status"
            aria-live="polite"
          >
            <span
              key={countdown}
              className="idv-camera-countdown-number"
            >
              {countdown}
            </span>

            <span className="idv-camera-countdown-text">
              Giữ nguyên tư thế
            </span>
          </div>
        )}
      </div>

      <p className="idv-muted">
        {facingMode === 'user'
          ? 'Đặt khuôn mặt vào giữa khung hình.'
          : 'Đặt Căn cước vào khung hình.'}
      </p>

      {error && (
        <p role="alert" className="idv-error">
          {error}
        </p>
      )}

      <div className="idv-actions">
        <button
          type="button"
          className="idv-button idv-button-secondary"
          onClick={cancelCamera}
        >
          Hủy
        </button>

        <button
          type="button"
          className="idv-button idv-button-primary"
          disabled={
            !ready ||
            capturing ||
            countdown !== null
          }
          onClick={startCountdown}
        >
          {countdown !== null
            ? `Chụp sau ${countdown}s`
            : capturing
              ? 'Đang chụp...'
              : 'Chụp ảnh'}
        </button>
      </div>
    </section>
  );
}
