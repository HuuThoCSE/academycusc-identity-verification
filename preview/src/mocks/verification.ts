import {
  getStatus as getRealStatus,
} from '../../../frontend-app-identity-verification/src/api/client';

import type {
  StatusResponse,
  SubmitResponse,
} from '../../../frontend-app-identity-verification/src/types/verification';

let mockStatus: StatusResponse | null = null;

export async function getStatus(): Promise<StatusResponse> {
  return mockStatus ?? await getRealStatus();
}

export {
  scanDocuments,
  scanDocumentImage,
} from '../../../frontend-app-identity-verification/src/api/client';

export async function submitDocuments(): Promise<SubmitResponse> {
  const current = await getRealStatus();

  if (current.can_create !== true || mockStatus) {
    throw new Error(
      'Không thể tạo thêm yêu cầu xác thực.',
    );
  }

  const attemptId = -Date.now();

  mockStatus = {
    attempt_id: attemptId,
    status: 'pending',
    can_create: false,
    requests: [
      {
        attempt_id: attemptId,
        status: 'pending',
        created_at: new Date().toISOString(),
      },
      ...(current.requests ?? []),
    ],
  };

  return {
    attempt_id: attemptId,
    status: 'pending',
    identity_verified: false,
  };
}
