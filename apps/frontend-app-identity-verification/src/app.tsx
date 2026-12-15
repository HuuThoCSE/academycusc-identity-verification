import VerificationPage from './pages/VerificationPage';

export const identityVerificationApp = {
  appId: 'identity-verification',

  routes: [
    {
      path: '/verify-identity',
      element: <VerificationPage />,
      handle: {
        roles: [
          'identity-verification',
        ],
      },
    },
  ],
};

export default identityVerificationApp;
