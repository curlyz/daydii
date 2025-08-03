/**
 * tRPC Context Setup
 *
 * Creates context for all tRPC procedures with:
 * - User authentication state
 * - Database access
 * - Request metadata
 * - Logger instance
 */

import type { Context as HonoContext } from 'hono';
import type { AppVariables } from '../types/index.js';
import { getPrisma } from '../db/prisma.js';
import { defaultLogger } from '../utils/logger.js';
import type { PrismaClient } from '@prisma/client';

/**
 * tRPC Context Type
 */
export interface Context {
  user: AppVariables['user'] | null;
  requestId: string;
  userAgent?: string;
  ip?: string;
  db: PrismaClient;
  logger: typeof defaultLogger;
}

/**
 * Create tRPC context from Hono context
 */
export function createTRPCContext({
  req,
  c,
}: {
  req: Request;
  c: HonoContext<{ Variables: AppVariables }>;
}): Context {
  return {
    user: c.get('user') || null,
    requestId: c.get('requestId') || crypto.randomUUID(),
    userAgent: req.headers.get('user-agent') || undefined,
    ip:
      req.headers.get('x-forwarded-for') ||
      req.headers.get('x-real-ip') ||
      'unknown',
    db: getPrisma(),
    logger: defaultLogger,
  };
}
