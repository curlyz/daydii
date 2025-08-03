# tRPC Implementation for Daydii Backend

## Overview

This document outlines the comprehensive tRPC implementation that provides type-safe API communication between the Daydii backend and frontend applications.

## Architecture

### Core Components

1. **Main Router** (`src/trpc/router.ts`)
   - Combines all sub-routers into a single AppRouter
   - Exports types for frontend consumption
   - Provides comprehensive API documentation

2. **Configuration** (`src/trpc/config.ts`)
   - tRPC initialization with superjson transformer
   - Context creation from Hono requests
   - Procedure definitions (public, protected, admin)
   - Error handling and logging

3. **Hono Integration** (`src/trpc/hono.ts`)
   - Seamless integration with existing Hono server
   - Middleware stack for authentication, rate limiting, security
   - WebSocket placeholder for future subscriptions
   - Performance monitoring

4. **Client Types** (`src/trpc/client.ts`)
   - Type exports for frontend tRPC client setup
   - Route constants and utilities
   - Error handling types
   - Development helpers

## Sub-Routers

### User Router (`src/trpc/routers/user.ts`)

- `user.me` - Get current user profile
- `user.updatePreferences` - Update user preferences
- `user.updateProfile` - Update profile information
- `user.analytics` - Get user analytics
- `user.deleteAccount` - Soft delete user account

### Habits Router (`src/trpc/routers/habits.ts`)

- `habits.list` - Get all user habits
- `habits.get` - Get specific habit by ID
- `habits.create` - Create new habit
- `habits.update` - Update existing habit
- `habits.delete` - Soft delete habit
- `habits.complete` - Mark habit as completed
- `habits.analytics` - Get habit trends and insights

### Sleep Router (`src/trpc/routers/sleep.ts`)

- `sleep.getProfile` - Get sleep profile
- `sleep.updateProfile` - Update sleep preferences
- `sleep.createAlarm` - Create smart alarm
- `sleep.getActiveAlarms` - Get scheduled alarms
- `sleep.dismissAlarm` - Dismiss or snooze alarm
- `sleep.logSession` - Log sleep session
- `sleep.analytics` - Get sleep patterns
- `sleep.recommendations` - AI-powered sleep insights
- `sleep.optimizeBedtime` - Calculate optimal bedtime

### Sports Router (`src/trpc/routers/sports.ts`)

- `sports.searchClubs` - Search clubs by criteria
- `sports.nearbyClubs` - Find clubs by location
- `sports.getClub` - Get club details
- `sports.createClub` - Create new club
- `sports.updateClub` - Update club (admin only)
- `sports.joinClub` - Join a club
- `sports.leaveClub` - Leave a club
- `sports.myClubs` - Get user's club memberships
- `sports.createActivity` - Create club activity

### Analytics Router (`src/trpc/routers/analytics.ts`)

- `analytics.dashboard` - Comprehensive user dashboard
- `analytics.habitTrends` - Detailed habit analytics
- `analytics.sleepPatterns` - Sleep pattern analysis
- `analytics.goalProgress` - Goal tracking progress
- `analytics.systemMetrics` - System-wide metrics (admin only)

## Features

### Type Safety

- End-to-end type safety from database to frontend
- Zod validation for all inputs
- TypeScript inference for all responses
- Automatic client-side type generation

### Security

- JWT-based authentication integration
- Role-based authorization (user, admin)
- Rate limiting (100 requests/minute per user)
- Input validation and sanitization
- Security headers on all responses

### Performance

- Response caching for read operations
- Performance monitoring and slow query detection
- Request/response compression
- Optimized database queries

### Error Handling

- Structured error responses with request IDs
- Comprehensive logging for debugging
- Client-friendly error messages
- HTTP status code mapping

### Development Experience

- Interactive tRPC playground in development
- Comprehensive route documentation
- Type-safe route constants
- Development helpers and validation

## Integration with Hono

The tRPC implementation seamlessly integrates with the existing Hono server:

```typescript
// tRPC endpoints
app.use('/trpc/*', ...setupTRPCRoute());

// WebSocket support (placeholder)
app.get('/trpc/ws', setupTRPCWebSocket);

// Development playground
app.get('/trpc-playground' /* HTML playground */);
```

## Endpoints

- **Main tRPC**: `/trpc`
- **WebSocket**: `/trpc/ws` (placeholder)
- **Playground**: `/trpc-playground` (development only)
- **Health Check**: `/trpc/health.check`

## Frontend Usage

```typescript
import { createTRPCReact } from '@trpc/react-query';
import type { AppRouter } from '@daydii/backend/trpc/client';

export const trpc = createTRPCReact<AppRouter>();

// Usage examples
const user = trpc.user.me.useQuery();
const createHabit = trpc.habits.create.useMutation();
const sleepAnalytics = trpc.sleep.analytics.useQuery({ period: 'month' });
```

## Monitoring and Observability

- Request ID tracking across all operations
- Performance metrics collection
- Error rate monitoring
- Database query optimization tracking
- User activity analytics

## Production Considerations

1. **Rate Limiting**: Implement Redis-based rate limiting for production
2. **Caching**: Add Redis caching for frequently accessed data
3. **WebSockets**: Implement real-time subscriptions based on deployment platform
4. **Monitoring**: Integrate with APM tools for production monitoring
5. **Security**: Add additional security headers and CSRF protection

## File Structure

```
src/trpc/
├── config.ts          # tRPC configuration and context
├── router.ts          # Main router combining all sub-routers
├── hono.ts            # Hono integration with middleware
├── client.ts          # Client-side types and utilities
├── index.ts           # Module exports
└── routers/
    ├── user.ts        # User management procedures
    ├── habits.ts      # Habit tracking procedures
    ├── sleep.ts       # Sleep intelligence procedures
    ├── sports.ts      # Sports community procedures
    └── analytics.ts   # Analytics and insights procedures
```

## Migration from REST

The tRPC implementation provides:

- Type-safe replacements for all existing REST endpoints
- Better error handling and validation
- Improved developer experience
- Performance optimizations
- Real-time capabilities (future)

Both REST and tRPC endpoints are available during transition period.

## Next Steps

1. Complete implementation of missing router files
2. Add comprehensive test coverage
3. Implement WebSocket subscriptions
4. Add production monitoring and alerting
5. Create frontend client integration examples
6. Performance optimization and caching strategy
