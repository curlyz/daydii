/**
 * Comprehensive Habit Tracking API Routes - Enterprise Grade
 *
 * NOTE: This file contains stub implementations since HabitTrackingService is not yet implemented.
 * All routes return 501 Not Implemented status until the service is fully developed.
 */

import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware } from '../middleware/auth.js';

const routes = new Hono();

// Stub implementation - all habit tracking endpoints return 501 until service is implemented
routes.get('/habits', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Habit tracking service not implemented yet',
  });
});

routes.post('/habits', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Habit creation not implemented yet',
  });
});

routes.get('/habits/:habitId', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Habit details not implemented yet',
  });
});

routes.put('/habits/:habitId', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Habit updates not implemented yet',
  });
});

routes.delete('/habits/:habitId', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Habit deletion not implemented yet',
  });
});

routes.post('/habits/:habitId/complete', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Habit completion not implemented yet',
  });
});

routes.delete(
  '/habits/:habitId/completions/:completionId',
  authMiddleware,
  _c => {
    throw new HTTPException(501, {
      message: 'Undo completion not implemented yet',
    });
  },
);

routes.post('/habits/:habitId/skip', authMiddleware, _c => {
  throw new HTTPException(501, { message: 'Skip habit not implemented yet' });
});

routes.put('/habits/:habitId/pause', authMiddleware, _c => {
  throw new HTTPException(501, { message: 'Pause habit not implemented yet' });
});

routes.put('/habits/:habitId/resume', authMiddleware, _c => {
  throw new HTTPException(501, { message: 'Resume habit not implemented yet' });
});

routes.get('/habits/:habitId/history', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Habit history not implemented yet',
  });
});

routes.get('/habits/:habitId/analytics', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Habit analytics not implemented yet',
  });
});

routes.get('/habits/analytics', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Overall analytics not implemented yet',
  });
});

routes.get('/habits/templates', authMiddleware, _c => {
  throw new HTTPException(501, {
    message: 'Habit templates not implemented yet',
  });
});

routes.post('/habits/bulk-update', authMiddleware, _c => {
  throw new HTTPException(501, { message: 'Bulk updates not implemented yet' });
});

export default routes;
