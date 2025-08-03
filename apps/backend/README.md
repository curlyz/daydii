# Daydii Simple Backend

**🌐 Simplified online-only features for Daydii's offline-first mobile architecture**

## Philosophy

This backend follows the **Simple Feature Classification** from `TRPC_INTEGRATION.md`:

- **📱 Offline-First Features**: Sleep, habits, alarms live entirely in mobile SQLite
- **🌐 Online-Only Features**: Sports community, AI insights, social features use tRPC
- **🚫 No Complex Sync**: Zero sync operations, zero hybrid states, clear separation
- **🎯 Mobile-First**: Designed to complement, not replace, the mobile app's SQLite database

## ✅ What This Gives You

- **🎯 Clear Mental Model**: Features are either local (SQLite) or remote (tRPC), never both
- **🔒 Type Safety**: Full TypeScript with tRPC for end-to-end type safety
- **🧠 Simple Stack**: PostgreSQL + tRPC + TypeScript, focused on online features
- **💰 Cost Efficient**: Minimal server resources, mobile handles core features offline
- **🔧 Easy Debugging**: No sync conflicts or hybrid states to troubleshoot
- **📱 Reliable Core**: Offline features always work, online features enhance the experience

## Quick Start

### 1. Local Development with Docker

```bash
# Clone and setup
git clone <repo>
cd apps/backend

# Copy environment file
cp .env.example .env

# Start complete development stack
npm run docker:dev

# Backend: http://localhost:8080
# Database: localhost:5432
```

### 2. Development Tools (Optional)

```bash
# Start with database admin tools
docker-compose --profile tools up

# PgAdmin: http://localhost:8081 (admin@daydii.dev / password)
```

### 3. Native Development

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your database URLs

# Run database migrations
npm run db:generate
npm run db:push

# Start development server
npm run dev
```

## Tight Coupling Architecture

```
┌─────────────────────────────────────────────────────────┐
│                 CLIENT APPLICATIONS                     │
├─────────────────────────────────────────────────────────┤
│  React Native App • Web Dashboard • Admin Panel        │
└─────────────────────────┬───────────────────────────────┘
                          │ tRPC Client (End-to-End Typed)
┌─────────────────────────▼───────────────────────────────┐
│                 tRPC + HONO API LAYER                  │
├─────────────────────────────────────────────────────────┤
│  🔒 Type-Safe Procedures • 📊 Auto Validation          │
│  🗜️ Direct Response Handling • 🔄 Real-time Updates    │
│  🔄 WebSocket Subscriptions • 🛡️ Runtime Safety        │
└─────────────────────────┬───────────────────────────────┘
                          │ Typed Procedure Calls
┌─────────────────────────▼───────────────────────────────┐
│              UNIFIED BUSINESS LOGIC SERVICE            │
├─────────────────────────────────────────────────────────┤
│  💤 Sleep + Habits + Sports (Single Service)           │
│  🧠 In-Memory Caching • 🔄 Real-time Processing        │
│  🔒 Direct Transaction Management                       │
└─────────────────────────┬───────────────────────────────┘
                          │ Direct SQL Access
┌─────────────────────────▼───────────────────────────────┐
│                 POSTGRESQL DATABASE                     │
├─────────────────────────────────────────────────────────┤
│  🐘 Direct Connection • 📊 Inline Queries              │
│  🔐 Embedded Security • ⚡ Connection Pooling          │
└─────────────────────────────────────────────────────────┘
```

## Simple Tech Stack

| Component        | Technology             | Why This Choice                               |
| ---------------- | ---------------------- | --------------------------------------------- |
| **Runtime**      | Node.js 20+            | Mature, stable, excellent TypeScript support  |
| **Framework**    | Hono + TypeScript      | Lightweight, fast, strict typing              |
| **API Layer**    | tRPC + Zod             | End-to-end type safety, auto-generated types  |
| **Database**     | PostgreSQL             | Reliable, feature-rich, excellent performance |
| **Cache**        | In-Memory Maps         | No external dependencies, zero latency        |
| **Auth**         | JWT + Clerk (optional) | Simple, stateless, flexible                   |
| **Validation**   | Zod (via tRPC)         | Type-safe, auto-validated procedures          |
| **ORM**          | Drizzle                | Type-safe, minimal overhead, SQL-first        |
| **Architecture** | Tight Coupling         | Maximum performance, simple debugging         |

## Deployment Options

### 🚄 Railway (Recommended for Beginners)

**Why Railway:**

- Simplest deployment experience
- Built-in PostgreSQL and Redis
- $5-20/month including database
- Git-based deployments

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
railway login
railway link
railway up

# Add database
railway add postgresql

# Deploy
git push
```

### ✈️ Fly.io (Recommended for Global)

**Why Fly.io:**

- Global edge deployment
- Excellent performance
- $8-25/month
- Built-in load balancing

```bash
# Install Fly CLI
curl -L https://fly.io/install.sh | sh

# Deploy
fly deploy

# Add database
fly postgres create
```

### ☁️ Google Cloud Run (Enterprise)

**Why Cloud Run:**

- Enterprise-grade scaling
- Pay-per-request pricing
- $10-30/month
- Google Cloud ecosystem

```bash
# Build and deploy
gcloud builds submit --tag gcr.io/PROJECT/daydii-backend
gcloud run deploy --image gcr.io/PROJECT/daydii-backend --source .
```

### 🐳 Self-Hosted Docker

**Why Self-Hosted:**

- Complete control
- Lowest cost ($5-15/month VPS)
- No vendor dependencies
- Custom configurations

```bash
# Build and run
docker build -t daydii-backend .
docker run -p 8080:8080 -e DATABASE_URL=... daydii-backend
```

## Environment Configuration

### Required Variables

```bash
# Database (any PostgreSQL provider)
DATABASE_URL=postgresql://user:pass@host:5432/daydii

# Authentication (generate secure secret)
JWT_SECRET=your-super-secret-minimum-32-characters
```

### Optional Variables

```bash
# File storage (any S3-compatible)
S3_ENDPOINT=https://s3.amazonaws.com
S3_BUCKET=daydii-uploads
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key

# External integrations
CLERK_SECRET_KEY=sk_test_...     # For OAuth
POSTHOG_API_KEY=phc_...          # For analytics
PUSHER_APP_ID=...                # For real-time features
SENTRY_DSN=...                   # For error tracking
```

## tRPC API Procedures (Type-Safe)

### User Management Router (`user`)

- `user.register` - Create user with complete profile setup (end-to-end typed)
- `user.profile` - Get user with all related data (habits, sleep, clubs)
- `user.updateProfile` - Update user profile with automatic validation
- `user.settings` - Manage user preferences with type safety

### Habit Tracking Router (`habits`)

- `habits.create` - Create new habit with behavioral psychology validation
- `habits.complete` - Complete habit with automatic streak calculation
- `habits.list` - Get user habits with progress tracking (fully typed)
- `habits.templates` - Browse habit templates with recommendations

### Sleep Intelligence Router (`sleep`)

- `sleep.createSmartAlarm` - Create smart alarm with personalized sleep analysis
- `sleep.profile` - Manage sleep profile with circadian optimization
- `sleep.sessions` - Log and analyze sleep sessions
- `sleep.insights` - Get AI-powered sleep insights (type-safe responses)

### Sports Community Router (`sports`)

- `sports.joinClub` - Join club with validation and community integration
- `sports.createClub` - Create sports club with geospatial data
- `sports.events` - Manage club events with RSVP system
- `sports.leaderboards` - Get sports achievements and rankings

### tRPC Benefits

- **🔒 End-to-end type safety** - From database to frontend
- **⚡ Auto-completion** - Full IDE support for all procedures
- **🛡️ Runtime validation** - Automatic input/output validation with Zod
- **📱 Client generation** - Auto-generated client types for mobile/web
- **🔄 Real-time subscriptions** - WebSocket support for live updates

### Legacy REST Compatibility

- All tRPC procedures also available as REST endpoints at `/api/legacy/*`
- Full backward compatibility with existing mobile app
- Gradual migration path from REST to tRPC

## tRPC Implementation Details

### Setup and Configuration

```typescript
// Server setup with Hono adapter
import { createTRPCRouter } from '@trpc/server';
import { trpcServer } from '@hono/trpc-server';

// Type-safe context with user authentication
export const createTRPCContext = async (c: Context) => {
  return {
    user: c.get('user'), // From auth middleware
    db: getDatabase(),
    requestId: c.get('requestId'),
  };
};

// Root router combining all sub-routers
const appRouter = createTRPCRouter({
  user: userRouter,
  habits: habitsRouter,
  sleep: sleepRouter,
  sports: sportsRouter,
});

export type AppRouter = typeof appRouter;
```

### Client-Side Usage

```typescript
// Auto-generated client types
import { createTRPCReact } from '@trpc/react-query';
import type { AppRouter } from '../server/routers/_app';

const trpc = createTRPCReact<AppRouter>();

// Type-safe API calls with full autocompletion
const { data: profile } = trpc.user.profile.useQuery();
const createHabit = trpc.habits.create.useMutation();

// WebSocket subscriptions for real-time updates
const habitUpdates = trpc.habits.subscribe.useSubscription();
```

### Middleware Integration

```typescript
// Authentication middleware
const authMiddleware = t.middleware(({ next, ctx }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});

// Rate limiting middleware
const rateLimitMiddleware = t.middleware(async ({ next, ctx }) => {
  await checkRateLimit(ctx.user?.id || ctx.ip);
  return next();
});

// Protected procedures
export const protectedProcedure = t.procedure
  .use(authMiddleware)
  .use(rateLimitMiddleware);
```

### Type-Safe Procedures

```typescript
// Input/output validation with Zod
export const habitsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100),
        frequency: z.enum(['daily', 'weekly', 'custom']),
        difficulty: z.number().int().min(1).max(5),
      }),
    )
    .output(
      z.object({
        id: z.string().uuid(),
        streak: z.number(),
        nextCompletion: z.date(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return await HabitService.createHabit(ctx.user.id, input);
    }),

  complete: protectedProcedure
    .input(
      z.object({
        habitId: z.string().uuid(),
        quality: z.number().int().min(1).max(5),
        notes: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return await HabitService.completeHabit(
        ctx.user.id,
        input.habitId,
        input,
      );
    }),
});
```

### Real-Time Features

```typescript
// WebSocket subscriptions for live updates
export const subscriptionRouter = createTRPCRouter({
  habitUpdates: protectedProcedure.subscription(({ ctx }) => {
    return observable<HabitUpdate>(emit => {
      const unsubscribe = HabitService.onHabitUpdate(ctx.user.id, update =>
        emit.next(update),
      );
      return unsubscribe;
    });
  }),

  sleepAlarms: protectedProcedure.subscription(({ ctx }) => {
    return observable<AlarmNotification>(emit => {
      // Real-time smart alarm notifications
      return SleepService.subscribeToAlarms(ctx.user.id, emit.next);
    });
  }),
});
```

### Error Handling

```typescript
// Standardized error responses
export class AppError extends TRPCError {
  constructor(code: TRPC_ERROR_CODE_KEY, message: string, cause?: unknown) {
    super({ code, message, cause });
  }
}

// Global error handler
app.onError((err, ctx) => {
  if (err instanceof TRPCError) {
    return err; // tRPC handles the response format
  }

  // Convert to tRPC error
  return new TRPCError({
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Something went wrong',
    cause: err,
  });
});
```

### Performance Optimizations

```typescript
// Data loader pattern for efficient queries
const userLoader = new DataLoader(async (userIds: readonly string[]) => {
  return await UserService.getUsers(userIds);
});

// Cached procedures for expensive operations
export const sleepRouter = createTRPCRouter({
  analytics: protectedProcedure.query(async ({ ctx }) => {
    const cacheKey = `sleep-analytics:${ctx.user.id}`;

    return (
      (await cache.get(cacheKey)) ??
      cache.set(
        cacheKey,
        await SleepAnalyticsService.calculateSleepAnalytics(ctx.user.id),
        { ttl: 300 }, // 5 minutes
      )
    );
  }),
});
```

### Migration Strategy

1. **Phase 1**: Add tRPC alongside existing REST routes
2. **Phase 2**: Update mobile app to use tRPC client
3. **Phase 3**: Migrate web dashboard to tRPC
4. **Phase 4**: Deprecate REST endpoints (keep for legacy support)

## Database Schema

### Core Tables

- **users** - User profiles and authentication
- **sleep_profiles** - AI sleep optimization settings
- **smart_alarms** - Intelligent alarm system
- **habits** - User habit tracking
- **sport_clubs** - Community sports groups
- **sync_operations** - Offline sync queue

### Key Features

- **UUID primary keys** for distributed systems
- **Proper indexes** for performance
- **Foreign key constraints** for data integrity
- **JSONB columns** for flexible metadata
- **Timestamp tracking** for all records

## Development

### Code Quality

```bash
# Run all quality checks
npm run quality-check

# Individual checks
npm run lint          # ESLint with auto-fix
npm run format        # Prettier formatting
npm run type-check    # TypeScript validation
npm run test          # Unit tests
```

### Database Management

```bash
# Generate schema changes
npm run db:generate

# Apply migrations
npm run db:push

# Database studio
npm run db:studio

# Custom migrations
npm run db:migrate
```

### Docker Development

```bash
# Full development stack
npm run docker:dev

# Stop everything
npm run docker:down

# Clean reset
npm run docker:clean
```

## Monitoring & Health

### Health Endpoints

```bash
# Basic health (public)
curl http://localhost:8080/health

# Detailed health (authenticated)
curl -H "Authorization: Bearer TOKEN" http://localhost:8080/health/detailed
```

### Built-in Monitoring

- **Response time tracking**
- **Error rate monitoring**
- **Database performance metrics**
- **Memory usage tracking**
- **Request logging**

### External Monitoring

- **Sentry** for error tracking
- **PostHog** for user behavior tracking
- **Custom metrics** exportable to any monitoring service

## Security Features

### Authentication & Authorization

- **JWT tokens** with configurable expiration
- **Clerk integration** for OAuth providers
- **Role-based access control** (RBAC)
- **Permission-based authorization**

### Data Protection

- **Encryption at rest** (database level)
- **TLS encryption** for all API calls
- **SQL injection protection** via Drizzle ORM
- **XSS protection** via security headers
- **Rate limiting** per user/endpoint

### Security Headers

- Content Security Policy (CSP)
- X-Frame-Options (clickjacking protection)
- X-Content-Type-Options (MIME type sniffing)
- Strict-Transport-Security (HSTS)

## Tight Coupling Performance Benefits

### In-Memory Caching Strategy

- **Map-based caching** for user profiles, habit streaks, club memberships
- **Zero-latency access** to frequently used data
- **Automatic cache invalidation** when data changes
- **Memory-efficient** with TTL-based cleanup

### Direct Database Optimization

- **Single transaction** for complex operations (user creation, habit completion)
- **Embedded business logic** eliminates multiple round trips
- **Query optimization** with proper indexes and connection pooling
- **Type-safe queries** with Drizzle ORM prevent runtime errors

### Response Optimization

- **Gzip compression** for all responses
- **Real-time calculations** for optimal performance
- **Single API call** returns comprehensive data
- **Strict TypeScript** ensures consistent response format

## Cost Analysis

### Monthly Costs (10k Users) - Simplified Stack

| Platform        | Compute | Database | Total   | vs Complex Stack |
| --------------- | ------- | -------- | ------- | ---------------- |
| **Railway**     | $15     | $10      | **$25** | $30 → $25 (-17%) |
| **Fly.io**      | $20     | $15      | **$35** | $40 → $35 (-13%) |
| **Cloud Run**   | $25     | $20      | **$45** | $55 → $45 (-18%) |
| **AWS Lambda**  | $30     | $25      | **$55** | $70 → $55 (-21%) |
| **Self-hosted** | $15     | $0       | **$15** | $15 → $15 (0%)   |

**Benefits of Simplified Stack:**

- **No Redis costs** (saved $5-15/month)
- **Reduced complexity** = less maintenance overhead
- **Faster development** = reduced developer costs
- **Better performance** = potential compute savings

## Migration Guide

### From Supabase

1. Export data using Supabase CLI
2. Transform schema to PostgreSQL
3. Import data to new database
4. Update connection strings
5. Deploy to new platform

### From Firebase

1. Export Firestore data
2. Transform to relational schema
3. Migrate authentication system
4. Update client SDKs
5. Test and deploy

## Contributing

### Development Setup

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run quality checks: `npm run quality-check`
5. Submit a pull request

### Code Standards - Tight Coupling Principles

- **Strict TypeScript** with zero `any` types
- **tRPC procedures** with end-to-end type safety
- **Direct service integration** - no unnecessary abstractions
- **Embedded business logic** in service methods
- **In-memory caching** for performance
- **Single transaction** for complex operations
- **Zod validation** through tRPC input/output schemas
- **ESLint + Prettier** for consistent formatting
- **Conventional commits** for clear history

### Architecture Guidelines

- **Favor tight coupling** over loose coupling for performance
- **Embed related logic** in the same service method
- **Use transactions** for data consistency
- **Cache aggressively** in memory
- **Minimize external dependencies**
- **Prefer direct database queries** over complex abstractions

## Support

### Documentation

- **API Reference**: `/docs` endpoint
- **Database Schema**: See `src/db/schema.ts`
- **Environment Variables**: See `.env.example`

### Community

- **GitHub Issues**: Bug reports and features
- **Discussions**: Architecture questions
- **Discord**: Real-time community support

---

**🎯 Bottom Line: A simple, fast, tightly-coupled backend with tRPC for end-to-end type safety, strict TypeScript, and zero unnecessary dependencies. Maximum performance, minimum complexity, full type safety.**

## Why Tight Coupling?

**Performance Benefits:**

- **Direct database access** eliminates abstraction overhead
- **In-memory caching** provides zero-latency data access
- **Single service transactions** reduce round trips
- **Embedded business logic** minimizes function call overhead

**Developer Experience:**

- **Easier debugging** - all related code is in one place
- **Faster development** - no need to navigate multiple layers
- **Type safety** - strict TypeScript catches errors at compile time
- **Simpler testing** - fewer moving parts to mock

**Operational Benefits:**

- **Lower costs** - no external caching services needed
- **Simpler deployment** - fewer dependencies to manage
- **Better reliability** - fewer external failure points
- **Easier monitoring** - centralized business logic

This approach prioritizes **developer productivity** and **system performance** over theoretical "best practices" that often add complexity without clear benefits.
