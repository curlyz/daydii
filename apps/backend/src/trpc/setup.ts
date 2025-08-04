/**
 * tRPC Core Setup and Initialization
 *
 * This file provides the core tRPC setup without importing any routers,
 * preventing circular dependencies while maintaining all functionality.
 */

import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import type { Context } from './context.js';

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

// Export context and utilities
export { createTRPCContext } from './context.js';
