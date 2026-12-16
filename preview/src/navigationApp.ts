import type { App } from '@openedx/frontend-base';

import {
  learnerDashboardApp,
} from '@openedx/frontend-app-learner-dashboard';

const navigationWidgetIds = new Set([
  'org.openedx.frontend.widget.learnerDashboard.headerLinkCourses.v1',
  'org.openedx.frontend.widget.learnerDashboard.headerLinkPrograms.v1',
  'org.openedx.frontend.widget.learnerDashboard.headerLinkDiscover.v1',
]);

export const navigationApp: App = {
  ...learnerDashboardApp,

  routes: [],

  slots: (learnerDashboardApp.slots ?? [])
    .filter(slot =>
      'id' in slot &&
      typeof slot.id === 'string' &&
      navigationWidgetIds.has(slot.id)
    )
    .map(slot => {
      const condition = { ...slot.condition };

      delete condition.active;

      return {
        ...slot,
        condition: {
          ...condition,
          authenticated: true,
        },
      };
    }),
};
