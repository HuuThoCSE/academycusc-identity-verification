import { authenticatedLoader } from '@openedx/frontend-base';

import VerificationPage from './pages/VerificationPage';

export const identityVerificationApp = {
  appId: 'identity-verification',

  routes: [
    {
      path: '/verify-identity',
      loader: authenticatedLoader,
      element: <VerificationPage />,
      handle: {
        roles: ['identity-verification'],
      },
    },
  ],
};

export default identityVerificationApp;
