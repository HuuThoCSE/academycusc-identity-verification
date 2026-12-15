export {
  default as VerificationPage,
} from './pages/VerificationPage';

export {
  default as CameraCapture,
} from './components/CameraCapture';

export {
  default as DocumentUpload,
} from './components/DocumentUpload';

export {
  default as DocumentPreview,
} from './components/DocumentPreview';

export type {
  VerificationStatus,
  VerificationDocuments,
  DocumentData,
  DocumentKind,
  ScanResponse,
  StatusResponse,
  SubmitResponse,
} from './types/verification';

export { identityVerificationApp } from './app';
