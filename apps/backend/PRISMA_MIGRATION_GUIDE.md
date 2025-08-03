# Prisma Migration Guide - Simplified Schema

This guide explains the current Prisma schema implementation for the Daydii backend with simplified feature classification.

## 🎯 SIMPLIFIED APPROACH

**No more complexity!** We've implemented a **Simple Feature Classification** that eliminates the need for complex sync operations:

- **Mobile SQLite**: Handles sleep, habits, and settings (offline-first)
- **PostgreSQL Backend**: Only handles sports community (online-only)
- **No hybrid sync**: Clean separation means no complex migration headaches

**This is the smart approach** - each feature lives where it makes the most sense.

## Current Implementation

### 1. Prisma Schema

- **Location**: `/prisma/schema.prisma`
- **Purpose**: Simplified PostgreSQL schema for online-only features
- **Features**:
  - **8 models only** (removed sync complexity)
  - **Primary focus**: Sports community (SportClub, ClubMembership)
  - **Optional models**: Sleep/habit models mirror mobile for future sync
  - **Removed models**: SyncOperation, Notification, UserSetting, SportClubMember

### 2. Prisma Client Setup

- **Location**: `/src/db/prisma.ts`
- **Purpose**: Production-ready Prisma client with transaction support
- **Features**:
  - Singleton pattern for optimal connection management
  - Transaction helpers with proper error handling
  - Query logging in development mode
  - Health check utilities for monitoring

## Simplified Database Models

### Current PostgreSQL Schema (8 Models)

**Primary Models (Production Use):**

```sql
User              -- Basic user profiles for community features
SportClub         -- Sports club information and management
ClubMembership    -- User membership in sports clubs (replaces SportClubMember)
```

**Optional Models (Mirror Mobile for Future Sync):**

```sql
SleepProfile      -- Sleep preferences (currently mobile-only)
SmartAlarm        -- Smart alarm configurations (currently mobile-only)
SleepSession      -- Sleep tracking data (currently mobile-only)
Habit             -- Habit definitions (currently mobile-only)
HabitCompletion   -- Habit completion records (currently mobile-only)
```

**Removed Models (No Longer Needed):**

```sql
❌ SyncOperation    -- Mobile app uses offline-first SQLite only
❌ Notification     -- Mobile app handles notifications locally
❌ UserSetting      -- Mobile app handles settings locally
❌ SportClubMember  -- Replaced with ClubMembership model
```

### Relationship Mapping

**Drizzle Relations:**

```typescript
export const usersRelations = relations(users, ({ many }) => ({
  sleepProfiles: many(sleepProfiles),
}));
```

**Prisma Relations:**

```prisma
model User {
  sleepProfiles SleepProfile[]
}

model SleepProfile {
  userId String @db.Uuid
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

## Installation & Setup

### 1. Install Prisma

```bash
npm install prisma @prisma/client
npm install -D prisma
```

### 2. Initialize Prisma (Already Done)

The schema is ready to use at `/prisma/schema.prisma`.

### 3. Generate Prisma Client

```bash
npx prisma generate
```

### 4. Database Migration Options

#### Option A: Introspect Existing Database

```bash
# This will sync Prisma with your current Drizzle database
npx prisma db pull
```

#### Option B: Apply Prisma Schema (DANGEROUS!)

```bash
# DON'T RUN THIS if you have existing data
npx prisma db push
```

#### Option C: Generate Migration Files

```bash
npx prisma migrate dev --name init
```

## Usage Examples

### Basic Operations

```typescript
import { prisma } from './src/lib/prisma';

// Create a user
const user = await prisma.user.create({
  data: {
    email: 'user@example.com',
    name: 'John Doe',
    timezone: 'UTC',
  },
});

// Get user with relations
const userWithProfiles = await prisma.user.findUnique({
  where: { id: userId },
  include: {
    sleepProfiles: true,
    habits: true,
  },
});

// Complex query with filtering
const activeSleepSessions = await prisma.sleepSession.findMany({
  where: {
    userId,
    qualityScore: { gte: 4 },
    createdAt: {
      gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
    },
  },
  include: {
    user: true,
    smartAlarm: true,
  },
  orderBy: { createdAt: 'desc' },
  take: 10,
});
```

### Using Transactions

```typescript
import { withTransaction } from './src/lib/prisma';

const result = await withTransaction(async prisma => {
  const user = await prisma.user.create({
    data: { email: 'test@example.com', name: 'Test User' },
  });

  const profile = await prisma.sleepProfile.create({
    data: {
      userId: user.id,
      targetSleepDuration: 8.0,
      targetBedtime: '22:30:00',
    },
  });

  return { user, profile };
});
```

## Environment Variables

Add to your `.env` file:

```env
# This should already exist from Drizzle
DATABASE_URL="postgresql://username:password@localhost:5432/database"

# Optional: Enable query logging
PRISMA_LOG_QUERIES=true
```

## Integration with Existing Drizzle Code

### Gradual Migration Strategy

1. **Keep both systems** during transition
2. **Use Prisma for new features**
3. **Gradually migrate existing code**
4. **Remove Drizzle once fully migrated**

### Shared Database Access

Both Prisma and Drizzle can access the same database simultaneously:

```typescript
// Drizzle operation
import { getDatabase } from './src/db/connection';
const db = getDatabase();
const drizzleUsers = await db.select().from(schema.users);

// Prisma operation (same data)
import { prisma } from './src/lib/prisma';
const prismaUsers = await prisma.user.findMany();
```

## Common Pitfalls & Solutions

### 1. Schema Conflicts

**Problem**: Changes in one schema don't reflect in the other
**Solution**: Choose ONE source of truth and migrate consistently

### 2. Type Conflicts

**Problem**: Different TypeScript types from Drizzle vs Prisma
**Solution**: Create type adapters or use union types

### 3. Connection Pool Exhaustion

**Problem**: Two ORMs = double connections
**Solution**: Monitor connection usage and consider limits

## Performance Comparison

| Feature              | Drizzle               | Prisma                    | Winner  |
| -------------------- | --------------------- | ------------------------- | ------- |
| Query Builder        | ✅ Type-safe SQL-like | ✅ Method chaining        | Tie     |
| Raw Performance      | ✅ Minimal overhead   | ❌ Additional abstraction | Drizzle |
| Developer Experience | ❌ More boilerplate   | ✅ Auto-complete paradise | Prisma  |
| Migration System     | ❌ Basic              | ✅ Advanced with history  | Prisma  |
| Introspection        | ❌ Manual             | ✅ Automatic              | Prisma  |

## Maintenance Commands

```bash
# Generate types after schema changes
npx prisma generate

# View database in browser
npx prisma studio

# Check database status
npx prisma db status

# Format schema file
npx prisma format

# Reset database (CAREFUL!)
npx prisma migrate reset
```

## Final Recommendations

1. **Pick ONE ORM** and stick with it long-term
2. **If keeping both**, establish clear boundaries
3. **Use Prisma for complex relations** and **Drizzle for performance-critical queries**
4. **Monitor your database connections** - you now have double the potential connections

**Bottom Line**: You've got enterprise-grade database tooling now. Use it responsibly or deal with the maintenance nightmare later.

## Quick Migration Checklist

- [ ] Install Prisma dependencies
- [ ] Run `npx prisma generate`
- [ ] Test basic queries
- [ ] Update environment variables
- [ ] Choose migration strategy
- [ ] Update CI/CD pipelines
- [ ] Train team on Prisma usage
- [ ] Plan Drizzle deprecation timeline

---

_Built with the finest combination of perfectionism and impatience that only a seasoned developer can provide._
