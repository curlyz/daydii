/**
 * Simplified Habit Tracking Routes - Basic CRUD for potential web dashboard
 *
 * Mobile app is offline-first with local habit tracking - these routes are only for
 * potential future web dashboard or data export needs.
 */

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';

const routes = new Hono();

// Get user's habits
routes.get('/habits', authMiddleware, async c => {
  try {
    const user = c.get('user');
    if (!user) {
      throw new HTTPException(401, { message: 'User not authenticated' });
    }

    const habits = await prisma.habit.findMany({
      where: { userId: user.id, isActive: true },
      orderBy: { createdAt: 'desc' },
    });

    return c.json({
      success: true,
      data: habits,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get habits',
      },
      500,
    );
  }
});

// Create new habit
routes.post(
  '/habits',
  authMiddleware,
  zValidator(
    'json',
    z.object({
      name: z.string().min(1).max(100),
      description: z.string().optional(),
      category: z.string(),
      color: z.string().default('#007AFF'),
      targetFrequency: z.string().default('daily'),
      targetCount: z.number().default(1),
    }),
  ),
  async c => {
    try {
      const user = c.get('user');
      if (!user) {
        throw new HTTPException(401, { message: 'User not authenticated' });
      }

      const data = c.req.valid('json');

      const habit = await prisma.habit.create({
        data: {
          ...data,
          userId: user.id,
          currentStreak: 0,
          longestStreak: 0,
          totalCompletions: 0,
          isActive: true,
        },
      });

      return c.json({
        success: true,
        data: habit,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error ? error.message : 'Failed to create habit',
        },
        500,
      );
    }
  },
);

// Complete habit
routes.post('/habits/:habitId/complete', authMiddleware, async c => {
  try {
    const user = c.get('user');
    if (!user) {
      throw new HTTPException(401, { message: 'User not authenticated' });
    }

    const habitId = c.req.param('habitId');

    // Check if habit exists and belongs to user
    const habit = await prisma.habit.findFirst({
      where: { id: habitId, userId: user.id },
    });

    if (!habit) {
      throw new HTTPException(404, { message: 'Habit not found' });
    }

    // Create completion record
    await prisma.habitCompletion.create({
      data: {
        habitId,
        userId: user.id,
        completedAt: new Date(),
        value: 1,
      },
    });

    // Update habit stats (simplified)
    await prisma.habit.update({
      where: { id: habitId },
      data: {
        totalCompletions: { increment: 1 },
        currentStreak: { increment: 1 },
      },
    });

    return c.json({
      success: true,
      message: 'Habit completed successfully',
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to complete habit',
      },
      500,
    );
  }
});

export default routes;
