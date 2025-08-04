/**
 * Simplified Sports Community Routes - Basic CRUD for potential web dashboard
 *
 * Mobile app is offline-first with local sports club discovery - these routes are only for
 * potential future web dashboard or data export needs.
 */

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';

const routes = new Hono();

// Basic sports club listing
routes.get('/clubs', authMiddleware, async c => {
  try {
    const clubs = await prisma.sportClub.findMany({
      where: { isActive: true, isPublic: true },
      orderBy: { createdAt: 'desc' },
      take: 50, // Limit to 50 clubs
    });

    return c.json({
      success: true,
      data: clubs,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get clubs',
      },
      500,
    );
  }
});

// Create basic club
routes.post(
  '/clubs',
  authMiddleware,
  zValidator(
    'json',
    z.object({
      name: z.string().min(1).max(100),
      description: z.string().optional(),
      sportType: z.string(),
      locationDescription: z.string(),
      locationCountry: z.string(),
      locationCity: z.string(),
      isPublic: z.boolean().default(true),
    }),
  ),
  async c => {
    try {
      const user = c.get('user');
      if (!user) {
        throw new HTTPException(401, { message: 'User not authenticated' });
      }

      const data = c.req.valid('json');

      const club = await prisma.sportClub.create({
        data: {
          ...data,
          createdBy: user.id,
          memberCount: 1,
          lastActive: new Date(),
          isActive: true,
          requiresApproval: false,
        },
      });

      // Add creator as member
      await prisma.clubMembership.create({
        data: {
          clubId: club.id,
          userId: user.id,
          role: 'admin',
          status: 'active',
          joinedAt: new Date(),
          approvedAt: new Date(),
        },
      });

      return c.json({
        success: true,
        data: club,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error ? error.message : 'Failed to create club',
        },
        500,
      );
    }
  },
);

// Join club
routes.post('/clubs/:clubId/join', authMiddleware, async c => {
  try {
    const user = c.get('user');
    if (!user) {
      throw new HTTPException(401, { message: 'User not authenticated' });
    }

    const clubId = c.req.param('clubId');

    // Check if club exists
    const club = await prisma.sportClub.findUnique({
      where: { id: clubId },
    });

    if (!club) {
      throw new HTTPException(404, { message: 'Club not found' });
    }

    // Check if already member using the correct unique constraint
    const existingMember = await prisma.clubMembership.findUnique({
      where: {
        club_user_unique: {
          clubId,
          userId: user.id,
        },
      },
    });

    if (existingMember) {
      return c.json(
        {
          success: false,
          error: 'Already a member of this club',
        },
        400,
      );
    }

    // Add as member
    await prisma.clubMembership.create({
      data: {
        clubId,
        userId: user.id,
        role: 'member',
        status: 'active',
        joinedAt: new Date(),
        approvedAt: new Date(),
      },
    });

    // Update member count
    await prisma.sportClub.update({
      where: { id: clubId },
      data: {
        memberCount: { increment: 1 },
        lastActive: new Date(),
      },
    });

    return c.json({
      success: true,
      message: 'Successfully joined club',
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to join club',
      },
      500,
    );
  }
});

// Get user's clubs
routes.get('/user/clubs', authMiddleware, async c => {
  try {
    const user = c.get('user');
    if (!user) {
      throw new HTTPException(401, { message: 'User not authenticated' });
    }

    const memberships = await prisma.clubMembership.findMany({
      where: {
        userId: user.id,
        status: 'active',
      },
      include: {
        club: true,
      },
    });

    return c.json({
      success: true,
      data: memberships.map(m => ({
        club: m.club,
        role: m.role,
        joinedAt: m.joinedAt,
      })),
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to get user clubs',
      },
      500,
    );
  }
});

export default routes;
