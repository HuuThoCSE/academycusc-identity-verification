import {
  useEffect,
  useRef,
} from 'react';

interface Props {
  file: File;
  title: string;
  onReplace?: () => void;
  disabled?: boolean;
}

export default function DocumentPreview({
  file,
  title,
  onReplace,
  disabled = false,
}: Props) {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = imageRef.current;

    if (!image) {
      return;
    }

    const url = URL.createObjectURL(file);

    image.src = url;

    return () => {
      image.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <article className="idv-document-preview">
      <header className="idv-document-preview-header">
        <strong>{title}</strong>

        <span className="idv-document-ready">
          Đã nhận
        </span>
      </header>

      <div className="idv-document-preview-image">
        <img
          ref={imageRef}
          alt={title}
        />
      </div>

      {onReplace && (
        <button
          type="button"
          className="idv-button idv-button-secondary"
          disabled={disabled}
          onClick={onReplace}
        >
          Thay ảnh
        </button>
      )}
    </article>
  );
}
