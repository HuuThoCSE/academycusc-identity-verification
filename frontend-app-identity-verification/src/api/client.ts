import { getSiteConfig } from '@openedx/frontend-base';

import type {
  ScanResponse,
  StatusResponse,
  SubmitResponse,
  VerificationDocuments,
} from '../types/verification';

function getApiBase(): string {
  const { lmsBaseUrl } = getSiteConfig();

  return `${lmsBaseUrl.replace(/\/+$/, '')}/identity-verification/api/v1`;
}

interface CsrfResponse {
  csrf_token: string;
}

async function getCsrfToken(): Promise<string> {
  const response = await fetch(
    `${getApiBase()}/csrf/`,
    {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        Accept: 'application/json',
      },
    },
  );

  if (!response.ok) {
    throw new Error(
      'Không thể khởi tạo phiên bảo mật.',
    );
  }

  const data =
    await response.json() as CsrfResponse;

  if (!data.csrf_token) {
    throw new Error(
      'Không tìm thấy CSRF token.',
    );
  }

  return data.csrf_token;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const method = options.method ?? 'GET';

  headers.set('Accept', 'application/json');

  if (method === 'POST') {
    headers.set(
      'X-CSRFToken',
      await getCsrfToken(),
    );
  }

  const response = await fetch(
    `${getApiBase()}/${endpoint}/`,
    {
      ...options,
      headers,
      credentials: 'include',
      cache: 'no-store',
      redirect: 'error',
    },
  );

  if (response.status === 401) {
    throw new Error(
      'Phiên đăng nhập đã hết hạn.',
    );
  }

  if (response.status === 403) {
    throw new Error(
      'Không có quyền truy cập hoặc CSRF không hợp lệ.',
    );
  }

  const contentType =
    response.headers.get('content-type') ?? '';

  if (!contentType.includes('application/json')) {
    throw new Error(
      `Phản hồi API không hợp lệ (${response.status}).`,
    );
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ?? 'Không thể xử lý yêu cầu.',
    );
  }

  return data as T;
}

export function getStatus() {
  return request<StatusResponse>('status');
}

export function scanDocuments(
  frontImage: File,
  backImage: File,
) {
  const body = new FormData();

  body.append('front_image', frontImage);
  body.append('back_image', backImage);

  return request<ScanResponse>('scan', {
    method: 'POST',
    body,
  });
}

export function submitDocuments(
  documents: VerificationDocuments,
) {
  const body = new FormData();

  body.append(
    'front_image',
    documents.frontImage,
  );

  body.append(
    'back_image',
    documents.backImage,
  );

  body.append(
    'face_image',
    documents.faceImage,
  );

  body.append('consent', 'yes');

  return request<SubmitResponse>('submit', {
    method: 'POST',
    body,
  });
}


export function scanDocumentImage(
  image: File,
  signal?: AbortSignal,
) {
  const body = new FormData();

  body.append('image', image);
  body.append('mode', 'single');

  return request<Omit<ScanResponse, 'document'> & {
    document: ScanResponse['document'] | null;
  }>('scan', {
    method: 'POST',
    body,
    signal,
  });
}
