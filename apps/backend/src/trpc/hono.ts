/**
 * tRPC Hono Integration
 *
 * Seamless integration between tRPC and Hono server
 */

import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import type { Hono, Context as HonoContext } from 'hono';
import { createTRPCContext } from './context.js';
import { appRouter } from './index.js';
import { defaultLogger } from '../utils/logger.js';
import type { AppVariables } from '../types/index.js';

/**
 * Setup tRPC route handler for Hono
 */
export function setupTRPCRoute(
  app: Hono<{ Variables: AppVariables }>,
  path: string = '/trpc',
) {
  app.all(`${path}/*`, async c => {
    return fetchRequestHandler({
      endpoint: path,
      req: c.req.raw,
      router: appRouter,
      createContext: (opts: any) =>
        createTRPCContext({
          ...opts,
          c: c as HonoContext<{ Variables: AppVariables }>,
        }),
      onError: ({ error, path, req }: { error: any; path: any; req: any }) => {
        defaultLogger.error('tRPC Error:', {
          error: error.message,
          path,
          method: req.method,
          stack: error.stack,
        });
      },
    });
  });

  defaultLogger.info(`tRPC router configured at ${path}`);

  return app;
}

/**
 * Setup WebSocket support for tRPC subscriptions (placeholder)
 */
export function setupTRPCWebSocket(
  app: Hono<{ Variables: AppVariables }>,
  path: string = '/trpc-ws',
) {
  // Note: WebSocket support depends on the deployment platform
  // This is a placeholder for future WebSocket implementation

  app.get(path, c => {
    return c.json({
      message: 'tRPC WebSocket endpoint',
      info: 'WebSocket subscriptions depend on deployment platform',
      alternatives: [
        'Server-Sent Events for real-time updates',
        'Long polling for compatibility',
        'External services like Pusher for managed WebSockets',
      ],
    });
  });

  defaultLogger.info(`tRPC WebSocket placeholder configured at ${path}`);

  return app;
}
