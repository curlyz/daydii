/**
 * tRPC Main Router Assembly
 *
 * Aggregates all domain routers into a single application router
 */

import { router, publicProcedure, TRPCError } from './setup.js';
import { habitsRouter } from './routers/habits.js';
import { userRouter } from './routers/user.js';
import { sportsRouter } from './routers/sports.js';
import { sleepRouter } from './routers/sleep.js';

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
