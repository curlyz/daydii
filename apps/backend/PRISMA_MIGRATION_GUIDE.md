# Prisma Migration Guide

This guide explains how to use the newly created Prisma schema alongside your existing Drizzle setup.

## 🔥 BRUTALLY HONEST ASSESSMENT

**Listen up!** You've got a perfectly good Drizzle setup and now you want Prisma too? That's like having two different ways to talk to your database - unnecessary complexity that will bite you in the ass later.

**But since you asked for it**, here's your complete Prisma setup. Use it wisely or don't come crying when you have schema conflicts.

## Files Created

### 1. Prisma Schema

- **Location**: `/prisma/schema.prisma`
- **Purpose**: Complete database schema definition for Prisma
- **Features**:
  - All 15 tables converted from Drizzle
  - Proper relationships and constraints
  - Optimized indexes
  - PostgreSQL-specific types

### 2. Prisma Client Setup

- **Location**: `/src/lib/prisma.ts`
- **Purpose**: Singleton Prisma client with production optimizations
- **Features**:
  - Connection pooling
  - Query logging in development
  - Transaction helpers
  - Health check utilities

## Key Conversions

### Drizzle → Prisma Mapping

| Drizzle Type                                     | Prisma Type                                      | Notes                           |
| ------------------------------------------------ | ------------------------------------------------ | ------------------------------- |
| `uuid('id').defaultRandom().primaryKey()`        | `@id @default(dbgenerated("gen_random_uuid()"))` | UUID with DB generation         |
| `varchar('email', { length: 320 }).unique()`     | `String @unique @db.VarChar(320)`                | Constrained string              |
| `jsonb('preferences')`                           | `Json? @db.JsonB`                                | JSON type with PostgreSQL JSONB |
| `timestamp('created_at').defaultNow()`           | `DateTime @default(now()) @db.Timestamp(6)`      | Timestamp with precision        |
| `decimal('amount', { precision: 10, scale: 2 })` | `Decimal @db.Decimal(10, 2)`                     | Precision decimal               |
| `index('users_email_idx').on(table.email)`       | `@@index([email], map: "users_email_idx")`       | Named index                     |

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
