const path = require('node:path');
const webpack = require('webpack');

process.env.PUBLIC_PATH = '/verify-identity/';
process.env.PORT = '5173';

const config = require(
  './node_modules/@openedx/frontend-base/dist/tools/webpack/webpack.config.dev.js'
).default;

config.resolve.alias = {
  ...config.resolve.alias,

  'react-intl$': require.resolve('react-intl', {
    paths: [require.resolve('@openedx/frontend-base')],
  }),


  '@organization/identity-verification$': path.resolve(
    __dirname,
    '../frontend-app-identity-verification/src/index.ts'
  ),


  'react$': require.resolve('react'),
  'react-dom$': require.resolve('react-dom'),

  'react/jsx-runtime$':
    require.resolve('react/jsx-runtime'),

  'react/jsx-dev-runtime$':
    require.resolve('react/jsx-dev-runtime'),

  '@openedx/frontend-base$':
    require.resolve('@openedx/frontend-base'),
};



config.devServer = {
  ...config.devServer,

  allowedHosts: [
    'localhost',
    process.env.PREVIEW_HOST || 'localhost',
  ],

  proxy: [],

  headers: {},

  client: {
    ...config.devServer.client,
    webSocketURL: 'auto://0.0.0.0:0/verify-identity/ws',
  },

  webSocketServer: {
    type: 'ws',
    options: {
      path: '/verify-identity/ws',
    },
  },
};

module.exports = config;
