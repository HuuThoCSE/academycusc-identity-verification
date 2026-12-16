import { useEffect, useRef, useState } from 'react';

import type {
  ChangeEvent,
  DragEvent,
} from 'react';

interface DocumentUploadProps {
  title: string;
  file: File | null;
  disabled?: boolean;
  onChange: (file: File) => void;
}

export default function DocumentUpload({
  title,
  file,
  disabled = false,
  onChange,
}: DocumentUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState('');
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }

    const url = URL.createObjectURL(file);

    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const selectFile = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  const handleChange = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const selected = event.target.files?.[0];

    if (selected && !disabled) {
      onChange(selected);
    }

    event.target.value = '';
  };

  const handleDragOver = (
    event: DragEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();

    if (!disabled) {
      event.dataTransfer.dropEffect = 'copy';
      setDragging(true);
    }
  };

  const handleDrop = (
    event: DragEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    setDragging(false);

    if (disabled) {
      return;
    }

    const selected = event.dataTransfer.files[0];

    if (selected) {
      onChange(selected);
    }
  };

  return (
    <div className="idv-upload-container">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        className="idv-upload-input-hidden"
        disabled={disabled}
        onChange={handleChange}
        tabIndex={-1}
      />

      <button
        type="button"
        className={[
          'idv-upload',
          'idv-dropzone',
          dragging ? 'is-dragging' : '',
          file ? 'has-file' : '',
        ].filter(Boolean).join(' ')}
        disabled={disabled}
        aria-label={title}
        onClick={selectFile}
        onDragOver={handleDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        {file && previewUrl ? (
          <img
            src={previewUrl}
            alt={title}
            className="idv-preview"
          />
        ) : (
          <>
            <svg
              className="idv-dropzone-icon"
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 16V4" />
              <path d="m7 9 5-5 5 5" />
              <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
            </svg>

            <span className="idv-dropzone-title">
              Chọn ảnh hoặc kéo thả
            </span>

            <span className="idv-dropzone-subtitle">
              {title}
            </span>

            <span className="idv-dropzone-hint">
              JPG, PNG · Tối đa 5 MB
            </span>
          </>
        )}
      </button>
    </div>
  );
}
