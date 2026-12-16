import {
  EnvironmentTypes,
  shellApp,
  headerApp,
  footerApp,
} from '@openedx/frontend-base';

import type { SiteConfig } from '@openedx/frontend-base';

import {
  createLegacyPluginApp,
  defaultRouteMap,
  defaultSlotMap,
  defaultWidgetMap,
} from '@openedx/frontend-base-compat';

import {
  identityVerificationApp,
} from '@organization/identity-verification';

import customApp from './src/customApp';
import { notificationsApp } from '@openedx/frontend-app-notifications';
import { navigationApp } from './src/navigationApp';
import allEnvConfig from './src/env.config.all.jsx';

import '@openedx/frontend-base/shell/style';
import '@edx/brand/core.min.css';
import '@edx/brand/light.min.css';

const baseUrl = window.location.origin;

const siteConfig: SiteConfig = {
  siteId: 'identity-verification-preview',
  siteName: 'Open edX',

  baseUrl,
  lmsBaseUrl: baseUrl,
  cmsBaseUrl: baseUrl,

  loginUrl: `${baseUrl}/login`,
  logoutUrl: `${baseUrl}/logout`,

  environment: EnvironmentTypes.DEVELOPMENT,

  apps: [
    shellApp,
    headerApp,
    footerApp,
    customApp,
    notificationsApp,
    navigationApp,

    createLegacyPluginApp({
      appId: 'io.edly.frontend.app.compat.all',
      envConfig: allEnvConfig,
      routeMap: { ...defaultRouteMap },
      slotMap: { ...defaultSlotMap },
      widgetMap: { ...defaultWidgetMap },
    }),

    identityVerificationApp,
  ],

  externalRoutes: [
    {
      role: "org.openedx.frontend.role.dashboard",
      url: `${window.location.protocol}//apps.academycusc.local/learner-dashboard/`,
    },
  ],

  runtimeConfigJsonUrl:
    '/api/frontend_site_config/v1/',

  accessTokenCookieName:
    'edx-jwt-cookie-header-payload',
};

export default siteConfig;
