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

export default function CameraCapture({
  facingMode = 'user',
  onCapture,
  onCancel,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    let active = true;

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

      streamRef.current?.getTracks().forEach(
        track => track.stop(),
      );

      streamRef.current = null;
    };
  }, [facingMode]);

  function capture() {
    const video = videoRef.current;

    if (
      !video ||
      !video.videoWidth ||
      !video.videoHeight ||
      capturing
    ) {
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
      setError('Không thể xử lý hình ảnh.');
      return;
    }

    setCapturing(true);

    context.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height,
    );

    canvas.toBlob(
      blob => {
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
  }

  return (
    <section className="idv-camera">
      <div className="idv-camera-viewport">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          onLoadedMetadata={() => setReady(true)}
        />

        <div
          className={
            facingMode === 'user'
              ? 'idv-face-guide'
              : 'idv-card-guide'
          }
          aria-hidden="true"
        />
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
          onClick={onCancel}
        >
          Hủy
        </button>

        <button
          type="button"
          className="idv-button idv-button-primary"
          disabled={!ready || capturing}
          onClick={capture}
        >
          {capturing ? 'Đang chụp...' : 'Chụp ảnh'}
        </button>
      </div>
    </section>
  );
}
