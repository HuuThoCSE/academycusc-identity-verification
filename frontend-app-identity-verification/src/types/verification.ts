export type VerificationStatus =
  | 'not_started'
  | 'created'
  | 'pending'
  | 'approved'
  | 'denied';

export interface DocumentData {
  name: string;
  masked_personal_id: string;
  birth_date: string;
  gender?: string;
  address?: string;
  issued_date?: string;
  nationality?: string;
  expiry_date?: string;
}

export interface ScanResponse {
  qr_decoded: boolean;
  identity_verified: boolean;
  document: DocumentData;
}

export interface VerificationRequest {
  rejection_reason?: string | null;
  reviewed_at?: string | null;
  attempt_id: number;
  status: VerificationStatus;
  created_at: string;
  expiration_datetime?: string | null;
}

export interface StatusResponse {
  rejection_reason?: string | null;
  reviewed_at?: string | null;
  can_create?: boolean;
  requests?: VerificationRequest[];
  attempt_id?: number;
  status: VerificationStatus;
  verified_name?: string | null;
  expiration_datetime?: string | null;
}

export interface SubmitResponse {
  attempt_id: number;
  status: VerificationStatus;
  identity_verified: boolean;
}

export interface VerificationDocuments {
  frontImage: File;
  backImage: File;
  faceImage: File;
}

export type DocumentKind =
  | 'front'
  | 'back'
  | 'face';
