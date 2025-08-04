/**
 * tRPC Server Integration
 *
 * Provides setup functions for integrating tRPC with various servers.
 * This file is separate from the main router to prevent circular dependencies.
 */

export { setupTRPCRoute, setupTRPCWebSocket } from './hono.js';
export { createTRPCContext } from './setup.js';
export { appRouter } from './index.js';
export type { AppRouter } from './index.js';
