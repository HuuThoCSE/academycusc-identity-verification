import {
  useEffect,
  useRef,
  useState,
  useId,
} from 'react';

interface Props {
  file: File | null;
  disabled?: boolean;
  title?: string;
  onChange: (file: File | null) => void;
}

export default function DocumentUpload({
  file,
  disabled = false,
  title = 'Tải ảnh Căn cước',
  onChange,
}: Props) {
  const inputId = useId();
  const previewRef = useRef<HTMLImageElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const image = previewRef.current;

    if (!image || !file) {
      return;
    }

    const url = URL.createObjectURL(file);

    image.src = url;

    return () => {
      image.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [file]);

  function selectFile(candidate?: File) {
    if (!candidate || disabled) {
      return;
    }

    setError('');

    if (!['image/jpeg', 'image/png'].includes(candidate.type)) {
      setError('Chỉ hỗ trợ ảnh JPG và PNG.');
      return;
    }

    if (
      candidate.size === 0 ||
      candidate.size > 5 * 1024 * 1024
    ) {
      setError('Dung lượng ảnh không hợp lệ.');
      return;
    }

    onChange(candidate);
  }

  return (
    <div className="idv-document-upload">
      <div
        className="idv-upload"
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.preventDefault();
          selectFile(event.dataTransfer.files[0]);
        }}
      >
        {file ? (
          <img
            ref={previewRef}
            className="idv-preview"
            alt={title}
          />
        ) : (
          <div
            className="idv-upload-icon"
            aria-hidden="true"
          >
            ID
          </div>
        )}

        <strong>
          {file ? 'Đã chọn hình ảnh' : title}
        </strong>

        <p>
          Kéo thả hoặc chọn ảnh từ thiết bị.
        </p>

        <label htmlFor={inputId}>
          Chọn hình ảnh
        </label>

        <input
          id={inputId}
          type="file"
          className="idv-file-input"
          accept="image/jpeg,image/png"
          disabled={disabled}
          onChange={event => {
            selectFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />

        {file && (
          <button
            type="button"
            className="idv-button idv-button-secondary"
            disabled={disabled}
            onClick={() => {
              setError('');
              onChange(null);
            }}
          >
            Xóa ảnh
          </button>
        )}

        <small>JPG, PNG · Tối đa 5 MB</small>
      </div>

      {error && (
        <p role="alert" className="idv-error">
          {error}
        </p>
      )}
    </div>
  );
}
