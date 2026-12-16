import { useEffect, useState } from 'react';

import { scanDocumentImage } from '../api/verification';
import type { DocumentData } from '../types/verification';

interface ScanState {
  file: File | null;
  retry: number;
  document: DocumentData | null;
  loading: boolean;
  error: string;
}

export default function useDocumentScan(
  file: File | null,
  retry: number,
) {
  const [state, setState] = useState<ScanState>({
    file: null,
    retry: 0,
    document: null,
    loading: false,
    error: '',
  });

  useEffect(() => {
    if (!file) {
      return;
    }

    const controller = new AbortController();

    let active = true;

    setState({
      file,
      retry,
      document: null,
      loading: true,
      error: '',
    });

    scanDocumentImage(file, controller.signal)
      .then(result => {
        if (!active) {
          return;
        }

        setState({
          file,
          retry,
          document: result.qr_decoded
            ? result.document
            : null,
          loading: false,
          error: '',
        });
      })
      .catch(err => {
        if (!active) {
          return;
        }

        setState({
          file,
          retry,
          document: null,
          loading: false,
          error:
            err instanceof Error
              ? err.message
              : 'Không thể đọc thông tin Căn cước.',
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [file, retry]);

  if (
    !file ||
    state.file !== file ||
    state.retry !== retry
  ) {
    return {
      document: null,
      loading: !!file,
      error: '',
    };
  }

  return state;
}
