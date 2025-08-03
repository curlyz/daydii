/**
 * Platform-neutral JWT authentication middleware
 *
 * Supports multiple authentication strategies:
 * - Standard JWT tokens (platform-neutral)
 * - Clerk integration (optional)
 * - Custom auth providers
 */

import { createMiddleware } from 'hono/factory';
import type { Context } from 'hono';
import jwt from 'jsonwebtoken';
import { env, features } from '../env.js';
import type { AppVariables } from '../types/index.js';

// JWT payload interface
export interface JWTPayload {
  sub: string; // user ID
  email?: string | undefined;
  name?: string | undefined;
  iat: number;
  exp: number;
  iss: string;
  // Custom claims
  role?: string | undefined;
  permissions?: string[] | undefined;
}

// User context interface (matches AuthenticatedUser)
export interface UserContext {
  id: string;
  clerkId: string;
  email: string | null;
  name: string;
  authProvider: 'jwt' | 'clerk';
  role?: string | undefined;
  permissions?: string[] | undefined;
}

// Type aliases for better readability
type HonoContext = Context<{ Variables: AppVariables }>;

/**
 * Extract and validate JWT token from request headers
 */
function extractToken(authHeader: string | undefined): string | null {
  if (!authHeader) return null;

  // Support multiple token formats
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }

  if (authHeader.startsWith('Token ')) {
    return authHeader.slice(6);
  }

  // Direct token (for custom auth)
  if (authHeader.length > 20 && !authHeader.includes(' ')) {
    return authHeader;
  }

  return null;
}

/**
 * Verify JWT token and extract payload
 */
async function verifyJWTToken(token: string): Promise<JWTPayload> {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      issuer: env.JWT_ISSUER,
      algorithms: ['HS256', 'HS512'],
    }) as JWTPayload;

    // Validate required fields
    if (!payload.sub) {
      throw new Error('Invalid token: missing subject');
    }

    return payload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid token format');
    }
    throw new Error(`Token verification failed: ${error}`);
  }
}

/**
 * Verify Clerk token (when Clerk integration is enabled)
 * Note: Disabled for now since @clerk/backend is not installed
 */
async function verifyClerkToken(_token: string): Promise<UserContext> {
  throw new Error('Clerk authentication not available - use JWT instead');
}

/**
 * Main authentication middleware
 */
export const authMiddleware = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    const authHeader = c.req.header('Authorization');
    const token = extractToken(authHeader);

    if (!token) {
      return c.json(
        {
          error: 'Unauthorized',
          message: 'Missing or invalid authorization header',
          code: 'MISSING_TOKEN',
        },
        401,
      );
    }

    try {
      let userContext: UserContext;

      // Try Clerk authentication first (if enabled)
      if (features.clerk) {
        try {
          userContext = await verifyClerkToken(token);
        } catch (clerkError) {
          // Fallback to JWT if Clerk fails
          const payload = await verifyJWTToken(token);
          userContext = {
            id: payload.sub,
            clerkId: payload.sub,
            email: payload.email ?? null,
            name: payload.name ?? 'Unknown User',
            role: payload.role,
            permissions: payload.permissions,
            authProvider: 'jwt',
          };
        }
      } else {
        // Standard JWT authentication
        const payload = await verifyJWTToken(token);
        userContext = {
          id: payload.sub,
          clerkId: payload.sub,
          email: payload.email || null,
          name: payload.name || 'Unknown User',
          role: payload.role,
          permissions: payload.permissions,
          authProvider: 'jwt',
        };
      }

      // Set user context for downstream middleware and routes
      c.set('user', userContext);

      // Add user ID to response headers for debugging (development only)
      if (env.NODE_ENV === 'development') {
        c.header('X-User-ID', userContext.id);
        c.header('X-Auth-Provider', userContext.authProvider);
      }

      return await next();
    } catch (error) {
      console.error('Authentication failed:', error);

      return c.json(
        {
          error: 'Unauthorized',
          message:
            error instanceof Error ? error.message : 'Authentication failed',
          code: 'INVALID_TOKEN',
        },
        401,
      );
    }
  },
);

/**
 * Optional authentication middleware (allows unauthenticated requests)
 */
export const optionalAuthMiddleware = createMiddleware<{
  Variables: AppVariables;
}>(async (c, next) => {
  const authHeader = c.req.header('Authorization');
  const token = extractToken(authHeader);

  if (!token) {
    // No token provided, continue without user context
    return await next();
  }

  try {
    // Same verification logic as required auth
    let userContext: UserContext;

    if (features.clerk) {
      try {
        userContext = await verifyClerkToken(token);
      } catch {
        const payload = await verifyJWTToken(token);
        userContext = {
          id: payload.sub,
          clerkId: payload.sub,
          email: payload.email || null,
          name: payload.name || 'Unknown User',
          role: payload.role,
          permissions: payload.permissions,
          authProvider: 'jwt',
        };
      }
    } else {
      const payload = await verifyJWTToken(token);
      userContext = {
        id: payload.sub,
        clerkId: payload.sub,
        email: payload.email ?? null,
        name: payload.name ?? 'Unknown User',
        role: payload.role,
        permissions: payload.permissions,
        authProvider: 'jwt',
      };
    }

    c.set('user', userContext);
  } catch (error) {
    // Ignore authentication errors for optional auth
    console.warn('Optional authentication failed (ignored):', error);
  }

  return await next();
});

/**
 * Role-based authorization middleware
 */
export function requireRole(requiredRole: string) {
  return createMiddleware<{ Variables: AppVariables }>(async (c, next) => {
    const user = c.get('user');

    if (!user) {
      return c.json(
        {
          error: 'Unauthorized',
          message: 'Authentication required',
          code: 'NOT_AUTHENTICATED',
        },
        401,
      );
    }

    if (!user.role || user.role !== requiredRole) {
      return c.json(
        {
          error: 'Forbidden',
          message: `Role '${requiredRole}' required`,
          code: 'INSUFFICIENT_ROLE',
        },
        403,
      );
    }

    return await next();
  });
}

/**
 * Permission-based authorization middleware
 */
export function requirePermission(requiredPermission: string) {
  return createMiddleware<{ Variables: AppVariables }>(async (c, next) => {
    const user = c.get('user');

    if (!user) {
      return c.json(
        {
          error: 'Unauthorized',
          message: 'Authentication required',
          code: 'NOT_AUTHENTICATED',
        },
        401,
      );
    }

    if (!user.permissions?.includes(requiredPermission)) {
      return c.json(
        {
          error: 'Forbidden',
          message: `Permission '${requiredPermission}' required`,
          code: 'INSUFFICIENT_PERMISSION',
        },
        403,
      );
    }

    return await next();
  });
}

/**
 * Generate JWT token (for custom authentication)
 */
export function generateJWTToken(payload: {
  userId: string;
  email?: string | undefined;
  name?: string | undefined;
  role?: string | undefined;
  permissions?: string[] | undefined;
}): string {
  const tokenPayload: Omit<JWTPayload, 'iat' | 'exp'> = {
    sub: payload.userId,
    email: payload.email,
    name: payload.name,
    role: payload.role,
    permissions: payload.permissions,
    iss: env.JWT_ISSUER,
  };

  return jwt.sign(tokenPayload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    algorithm: 'HS256',
  } as jwt.SignOptions);
}

/**
 * Refresh JWT token
 */
export function refreshJWTToken(currentToken: string): string {
  try {
    const payload = jwt.verify(currentToken, env.JWT_SECRET, {
      ignoreExpiration: true, // Allow expired tokens for refresh
    }) as JWTPayload;

    // Generate new token with same payload (excluding timestamps)
    return generateJWTToken({
      userId: payload.sub,
      email: payload.email ?? undefined,
      name: payload.name ?? undefined,
      role: payload.role ?? undefined,
      permissions: payload.permissions ?? undefined,
    });
  } catch (error) {
    throw new Error('Invalid token for refresh');
  }
}

/**
 * Extract user ID from context (helper function)
 */
export function getUserId(c: HonoContext): string {
  const user = c.get('user');
  if (!user) {
    throw new Error(
      'User context not found. Make sure auth middleware is applied.',
    );
  }
  return user.id;
}

/**
 * Check if user is authenticated (helper function)
 */
export function isAuthenticated(c: HonoContext): boolean {
  return Boolean(c.get('user'));
}

// Export authentication utilities
export default {
  required: authMiddleware,
  optional: optionalAuthMiddleware,
  requireRole,
  requirePermission,
  generateToken: generateJWTToken,
  refreshToken: refreshJWTToken,
  getUserId,
  isAuthenticated,
};
