/**
 * Simplified Sleep Routes - Basic CRUD for potential web dashboard
 *
 * Mobile app is offline-first with SQLite - these routes are only for
 * potential future web dashboard or data export needs.
 */

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';

const routes = new Hono();

// Basic sleep profile CRUD
routes.get('/sleep/profile', authMiddleware, async c => {
  try {
    const user = c.get('user');
    if (!user) {
      throw new HTTPException(401, { message: 'User not authenticated' });
    }

    const profile = await prisma.sleepProfile.findFirst({
      where: { userId: user.id, isActive: true },
    });

    return c.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to get sleep profile',
      },
      500,
    );
  }
});

// Create/update sleep profile
routes.post(
  '/sleep/profile',
  authMiddleware,
  zValidator(
    'json',
    z.object({
      targetBedtime: z.string(),
      targetWakeTime: z.string(),
      sleepDurationGoal: z.number().min(4).max(12),
    }),
  ),
  async c => {
    try {
      const user = c.get('user');
      if (!user) {
        throw new HTTPException(401, { message: 'User not authenticated' });
      }

      const data = c.req.valid('json');

      // First check if an active profile exists
      const existingProfile = await prisma.sleepProfile.findFirst({
        where: {
          userId: user.id,
          isActive: true,
        },
      });

      let profile;
      if (existingProfile) {
        // Update existing profile
        profile = await prisma.sleepProfile.update({
          where: { id: existingProfile.id },
          data: {
            targetBedtime: data.targetBedtime,
            targetWakeTime: data.targetWakeTime,
            sleepDurationGoal: data.sleepDurationGoal,
            updatedAt: new Date(),
          },
        });
      } else {
        // Create new profile
        profile = await prisma.sleepProfile.create({
          data: {
            userId: user.id,
            targetBedtime: data.targetBedtime,
            targetWakeTime: data.targetWakeTime,
            sleepDurationGoal: data.sleepDurationGoal,
            isActive: true,
          },
        });
      }

      return c.json({
        success: true,
        data: profile,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : 'Failed to save sleep profile',
        },
        500,
      );
    }
  },
);

// Basic sleep sessions list
routes.get('/sleep/sessions', authMiddleware, async c => {
  try {
    const user = c.get('user');
    if (!user) {
      throw new HTTPException(401, { message: 'User not authenticated' });
    }

    const sessions = await prisma.sleepSession.findMany({
      where: { userId: user.id },
      orderBy: { bedtime: 'desc' },
      take: 30, // Last 30 sessions
    });

    return c.json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to get sleep sessions',
      },
      500,
    );
  }
});

export default routes;
