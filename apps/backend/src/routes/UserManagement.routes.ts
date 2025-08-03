/**
 * Simplified User Management Routes - Basic profile for potential web dashboard
 *
 * Mobile app uses Clerk OAuth directly - these routes are only for
 * potential future web dashboard or data export needs.
 */

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { Prisma } from '@prisma/client';

const routes = new Hono();

// Get user profile
routes.get('/users/profile', authMiddleware, async c => {
  try {
    const user = c.get('user');
    if (!user) {
      throw new HTTPException(401, { message: 'User not authenticated' });
    }

    const profile = await prisma.user.findUnique({
      where: { id: user.id },
    });

    if (!profile) {
      throw new HTTPException(404, { message: 'User not found' });
    }

    return c.json({
      success: true,
      data: {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        avatar: profile.avatar,
        timezone: profile.timezone,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
      },
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get profile',
      },
      500,
    );
  }
});

// Update user profile
routes.put(
  '/users/profile',
  authMiddleware,
  zValidator(
    'json',
    z.object({
      name: z.string().min(1).max(255).optional(),
      timezone: z.string().optional(),
      preferences: z.record(z.unknown()).optional(),
    }),
  ),
  async c => {
    try {
      const user = c.get('user');
      if (!user) {
        throw new HTTPException(401, { message: 'User not authenticated' });
      }

      const data = c.req.valid('json');

      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
          ...data,
          preferences: data.preferences
            ? (data.preferences as Prisma.InputJsonValue)
            : undefined,
          updatedAt: new Date(),
        },
      });

      return c.json({
        success: true,
        data: {
          id: updatedUser.id,
          email: updatedUser.email,
          name: updatedUser.name,
          avatar: updatedUser.avatar,
          timezone: updatedUser.timezone,
          updatedAt: updatedUser.updatedAt,
        },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error ? error.message : 'Failed to update profile',
        },
        500,
      );
    }
  },
);

// Simple user creation for Clerk webhook
routes.post(
  '/users',
  zValidator(
    'json',
    z.object({
      clerkUserId: z.string(),
      email: z.string().email(),
      name: z.string(),
      avatar: z.string().optional(),
    }),
  ),
  async c => {
    try {
      const data = c.req.valid('json');

      const user = await prisma.user.create({
        data: {
          clerkUserId: data.clerkUserId,
          email: data.email,
          name: data.name,
          avatar: data.avatar,
          timezone: 'UTC',
        },
      });

      return c.json({
        success: true,
        data: user,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error ? error.message : 'Failed to create user',
        },
        500,
      );
    }
  },
);

export default routes;
