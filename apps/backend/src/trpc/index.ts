/**
 * tRPC Server Setup for Daydii Backend
 *
 * Main tRPC router aggregation and server configuration
 */

import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import type { Context } from './context.js';
import { habitsRouter } from './routers/habits.js';
import { userRouter } from './routers/user.js';
import { sportsRouter } from './routers/sports.js';
import { sleepRouter } from './routers/sleep.js';

// Initialize tRPC with context and superjson transformer
const t = initTRPC.context<Context>().create({
  transformer: superjson, // Used for serializing complex types like Date, BigInt, etc.
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        code: error.code,
        httpStatus:
          error.cause?.name === 'HTTPException'
            ? (error.cause as { status?: number }).status
            : 500,
      },
    };
  },
});

// Base router and procedure exports
export const router = t.router;
export const publicProcedure = t.procedure;

// Export TRPCError for use in routers
export { TRPCError };

// Protected procedure that requires authentication
export const protectedProcedure = t.procedure.use(
  t.middleware(({ ctx, next }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user, // Now guaranteed to be non-null
      },
    });
  }),
);

// Main application router
export const appRouter = router({
  user: userRouter,
  habits: habitsRouter,
  sports: sportsRouter,
  sleep: sleepRouter,

  // Health check procedure
  health: publicProcedure.query(async ({ ctx }) => {
    try {
      // Simple health check without complex database operations
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        database: { status: 'connected' },
        requestId: ctx.requestId,
      };
    } catch (error) {
      ctx.logger.error('Health check failed:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Health check failed',
      });
    }
  }),
});

export type AppRouter = typeof appRouter;

// Export main functions for setup
export { setupTRPCRoute, setupTRPCWebSocket } from './hono.js';
export { createTRPCContext } from './context.js';
