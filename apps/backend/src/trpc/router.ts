/**
 * tRPC Router Metadata and Configuration
 *
 * Centralized router information for documentation and introspection
 */

// import type { AppRouter } from './index.js';

export const routerMetadata = {
  name: 'Daydii tRPC API',
  version: '1.0.0',
  description: 'Type-safe API for Daydii habit tracking and wellness platform',

  routes: {
    user: [
      'register',
      'login',
      'refresh',
      'profile',
      'updateProfile',
      'changePassword',
      'forgotPassword',
      'deleteAccount',
    ],
    habits: [
      'list',
      'get',
      'create',
      'update',
      'delete',
      'complete',
      'analytics',
    ],
    analytics: [
      'getDashboard',
      'getDashboardUpdates',
      'getTrends',
      'compareTrends',
      'getInsights',
      'getRecommendations',
      'exportData',
      'getExportStatus',
      'getGoalProgress',
      'manageGoal',
      'generateReport',
      'getReportTemplates',
      'bulkAnalytics',
      'subscribeToUpdates',
      'subscribeToAlerts',
      'clearCache',
    ],
    health: ['check'],
  },
  totalProcedures: 27,
  features: {
    authentication: true,
    authorization: true,
    rateLimit: true,
    errorHandling: true,
    logging: true,
    typeTransforms: true,
    contextInjection: true,
  },
} as const;

export type RouterMetadata = typeof routerMetadata;
