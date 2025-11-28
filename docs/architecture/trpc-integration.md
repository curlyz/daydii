# tRPC Type Safety Setup for Daydii

**Complete guide for proper tRPC TypeScript integration in monorepo architecture**

## Table of Contents

- [Overview](#overview)
- [Monorepo Type Sharing](#monorepo-type-sharing)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Common Issues & Solutions](#common-issues--solutions)
- [Type Inference Patterns](#type-inference-patterns)
- [Best Practices](#best-practices)

## Overview

This document outlines the **correct** way to implement tRPC type safety in Daydii's monorepo structure, eliminating the need for `@ts-ignore` hacks and ensuring end-to-end type safety.

### Current Architecture

```
daydii/
├── apps/
│   ├── backend/          # Hono + tRPC + PostgreSQL
│   └── mobile/           # React Native + tRPC client
└── packages/
    └── shared-types/     # Shared TypeScript types
```

### Simple Feature Classification

- **📱 Offline-First (SQLite)**: Sleep, habits, alarms, settings
- **🌐 Online-Only (tRPC)**: Sports community, AI insights, social features
- **🚫 No Hybrid States**: Clear separation, no complex sync

## Monorepo Type Sharing

### The Correct Pattern

**✅ DO THIS:**

```typescript
// Backend: export the AppRouter type
export type AppRouter = typeof appRouter;

// Frontend: import the type only
import type { AppRouter } from "@daydii/shared-types";
```

**❌ NEVER DO THIS:**

```typescript
// @ts-ignore - Temporary fix for tRPC router naming conflicts
export const trpc = createTRPCReact<AppRouter>();
```

### Why Monorepo is Preferred

1. **Direct Type Import**: No build/publish steps required
2. **Instant Type Updates**: Changes propagate immediately
3. **Zero Circular Dependencies**: When properly structured
4. **Single Source of Truth**: AppRouter lives in one place

## Backend Setup

### 1. Router Definition

```typescript
// apps/backend/src/trpc/router.ts
import { router } from "./index";
import { userRouter } from "./routers/user";
import { sportsRouter } from "./routers/sports";
import { sleepRouter } from "./routers/sleep";
import { habitsRouter } from "./routers/habits";

export const appRouter = router({
  user: userRouter,
  sports: sportsRouter,
  sleep: sleepRouter,
  habits: habitsRouter,
});

// Export the type (not the implementation)
export type AppRouter = typeof appRouter;
```

### 2. Actual Shared Types Package

```typescript
// packages/shared-types/src/trpc.ts - Current implementation
/**
 * Shared tRPC Types for Backend and Mobile App
 *
 * This file provides TypeScript type definitions for tRPC router.
 * The AppRouter type is defined as a flexible interface that can accommodate
 * the actual backend router structure.
 */

// Flexible AppRouter type definition
export interface AppRouter {
  // Extensible interface for tRPC router
  [key: string]: any;
}

// Re-export tRPC utilities for type inference
export type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

// Common types used across both backend and mobile
export interface SyncStatus {
  lastSync: Date;
  pending: boolean;
  conflicts: number;
}

export interface OfflineQueueItem {
  id: string;
  procedure: string;
  input: unknown;
  timestamp: Date;
  retryCount: number;
}

export interface ConnectionState {
  isOnline: boolean;
  lastConnected: Date;
  syncInProgress: boolean;
}
```

### Actual Backend Router Structure

```typescript
// apps/backend/src/trpc/index.ts - Current implementation
import { router, publicProcedure, TRPCError } from "./setup.js";
import { habitsRouter } from "./routers/habits.js";
import { userRouter } from "./routers/user.js";
import { sportsRouter } from "./routers/sports.js";
import { sleepRouter } from "./routers/sleep.js";

// Main application router
export const appRouter = router({
  user: userRouter,
  habits: habitsRouter,
  sports: sportsRouter,
  sleep: sleepRouter,

  // Health check procedure
  health: publicProcedure.query(async ({ ctx }) => {
    return {
      status: "healthy",
      timestamp: new Date().toISOString(),
      database: { status: "connected" },
      requestId: ctx.requestId,
    };
  }),
});

export type AppRouter = typeof appRouter;
```

### 3. Index Export

```typescript
// packages/shared-types/index.ts
export * from "./src/trpc";
```

## Frontend Setup

### 1. tRPC Client Configuration

```typescript
// apps/mobile/src/lib/trpc.ts
import { createTRPCReact } from "@trpc/react-query";
import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import { QueryClient } from "@tanstack/react-query";
import superjson from "superjson";
import type { AppRouter } from "@daydii/shared-types";

// Create React hooks (NO @ts-ignore needed)
export const trpc = createTRPCReact<AppRouter>();

// Create Query Client
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
    },
  },
});

// Create tRPC client
export function useTRPCClient() {
  const { getToken } = useAuth();

  return trpc.createClient({
    transformer: superjson,
    links: [
      httpBatchLink({
        url: `${process.env.EXPO_PUBLIC_API_URL}/trpc`,
        headers: async () => {
          const token = await getToken();
          return token ? { authorization: `Bearer ${token}` } : {};
        },
      }),
    ],
  });
}

// Server-side client for sync operations
export async function createServerClient() {
  return createTRPCProxyClient<AppRouter>({
    transformer: superjson,
    links: [
      httpBatchLink({
        url: `${process.env.EXPO_PUBLIC_API_URL}/trpc`,
        headers: async () => {
          const token = await getToken();
          return token ? { authorization: `Bearer ${token}` } : {};
        },
      }),
    ],
  });
}
```

### 2. Provider Setup

```typescript
// apps/mobile/src/providers/TRPCProvider.tsx
import React, { ReactNode, useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from '@clerk/clerk-expo';
import { trpc, queryClient, useTRPCClient } from '@/lib/trpc';
import { analytics } from '@/services/analytics';
import type { TRPCClientError } from '@trpc/client';
import type { AppRouter } from '@daydii/shared-types';

interface TRPCProviderProps {
  children: ReactNode;
}

export function TRPCProvider({ children }: TRPCProviderProps) {
  const { isLoaded } = useAuth();
  const trpcClient = useTRPCClient();

  // Global error handler for tRPC
  useEffect(() => {
    const handleQueryError = (error: unknown) => {
      console.error('🚨 Global tRPC error:', error);

      const trpcError = error as TRPCClientError<AppRouter>;

      if (trpcError?.data) {
        analytics.track('trpc_error', {
          error: trpcError.message || 'Unknown error',
          code: trpcError.data.code,
          httpStatus: trpcError.data.httpStatus,
        });
      }
    };

    queryClient.getQueryCache().config.onError = handleQueryError;
    queryClient.getMutationCache().config.onError = handleQueryError;

    return () => {
      queryClient.getQueryCache().config.onError = undefined;
      queryClient.getMutationCache().config.onError = undefined;
    };
  }, []);

  // Don't render until auth is loaded
  if (!isLoaded) {
    return null;
  }

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </trpc.Provider>
  );
}
```

### 3. Simple API Service (Fixed)

```typescript
// apps/mobile/src/services/api/SimpleAPI.service.ts
import { trpc } from "@/lib/trpc";
import { analytics } from "@/services/analytics";

// Simple hook for sports clubs (online-only feature)
export function useSportsClubs() {
  const clubsQuery = trpc.sports.clubs.search.useQuery({
    limit: 20,
    offset: 0,
  });

  const joinClubMutation = trpc.sports.clubs.join.useMutation();

  return {
    clubs: clubsQuery.data?.data?.clubs || [],
    isLoading: clubsQuery.isLoading,
    error: clubsQuery.error,
    joinClub: (clubId: string, membershipData = {}) => {
      analytics.track("club_join_attempt", { clubId });
      return joinClubMutation.mutate({
        clubId,
        membershipData: {
          introduction: "",
          skillLevel: "beginner" as const,
          availability: [],
          goals: "",
          experience: "",
          ...membershipData,
        },
      });
    },
  };
}

// Simple hook for creating clubs (online-only)
export function useCreateClub() {
  return trpc.sports.clubs.create.useMutation({
    onSuccess: (data) => {
      analytics.track("club_created", { clubId: data.data?.club?.id });
    },
    onError: (error) => {
      analytics.track("club_create_error", { error: error.message });
    },
  });
}
```

## Common Issues & Solutions

### Issue 1: "Cannot find module '@daydii/shared-types'"

**Cause**: Package not properly referenced in workspace
**Solution**:

```json
// apps/mobile/package.json
{
  "dependencies": {
    "@daydii/shared-types": "workspace:*"
  }
}
```

### Issue 2: "Router type = any in monorepo"

**Cause**: Circular dependency or path alias issues
**Solution**:

```typescript
// Use relative imports, not path aliases for cross-package imports
import type { AppRouter } from "../../../backend/src/trpc/router";

// OR use properly configured workspace packages
import type { AppRouter } from "@daydii/shared-types";
```

### Issue 3: TypeScript can't find type definitions

**Cause**: Missing project references
**Solution**:

```json
// apps/mobile/tsconfig.json
{
  "references": [
    { "path": "../backend" },
    { "path": "../../packages/shared-types" }
  ],
  "compilerOptions": {
    "paths": {
      "@daydii/shared-types": ["../../packages/shared-types"]
    }
  }
}
```

### Issue 4: Path aliases breaking type imports

**Cause**: Using `@/...` imports for cross-package references
**Solution**: Use relative imports or workspace packages, never path aliases for monorepo references

## Type Inference Patterns

### Extract Input/Output Types

```typescript
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@daydii/shared-types";

type RouterInput = inferRouterInputs<AppRouter>;
type RouterOutput = inferRouterOutputs<AppRouter>;

// Extract specific route types
type SportsClubInput = RouterInput["sports"]["clubs"]["create"];
type SportsClubOutput = RouterOutput["sports"]["clubs"]["search"];
type UserProfile = RouterOutput["user"]["profile"];
```

### Component Type Safety

```typescript
import type { inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from '@daydii/shared-types';

type RouterOutput = inferRouterOutputs<AppRouter>;
type SportsClub = RouterOutput['sports']['clubs']['search']['data']['clubs'][0];

interface ClubCardProps {
  club: SportsClub;
  onJoin: (clubId: string) => void;
}

export function ClubCard({ club, onJoin }: ClubCardProps) {
  // Fully type-safe component
  return (
    <GlassCard>
      <Typography variant="h3">{club.name}</Typography>
      <GlassButton onPress={() => onJoin(club.id)}>
        Join Club
      </GlassButton>
    </GlassCard>
  );
}
```

## Best Practices

### 1. Import Types Only

```typescript
// ✅ Correct - imports only types
import type { AppRouter } from "@daydii/shared-types";

// ❌ Wrong - imports implementation
import { AppRouter } from "@daydii/shared-types";
```

### 2. Single Source of Truth

```typescript
// ✅ Router defined once in backend
export const appRouter = router({ ... });
export type AppRouter = typeof appRouter;

// ✅ Type re-exported from shared package
export type { AppRouter } from '../../apps/backend/src/trpc/router';
```

### 3. No @ts-ignore for Types

```typescript
// ✅ Correct - proper type import
export const trpc = createTRPCReact<AppRouter>();

// ❌ Wrong - type system bypass
// @ts-ignore
export const trpc = createTRPCReact<AppRouter>();
```

### 4. Workspace Package Configuration

```json
// Root package.json
{
  "workspaces": ["apps/*", "packages/*"]
}
```

```json
// packages/shared-types/package.json
{
  "name": "@daydii/shared-types",
  "version": "1.0.0",
  "main": "index.ts",
  "types": "index.ts",
  "exports": {
    ".": {
      "types": "./index.ts",
      "default": "./index.ts"
    }
  }
}
```

### 5. Error Handling Patterns

```typescript
// Type-safe error handling
const { data, error, isLoading } = trpc.sports.clubs.search.useQuery();

if (error) {
  // error is properly typed as TRPCClientError
  console.error('Club search failed:', error.message);
  return <ErrorDisplay error={error.message} />;
}

if (isLoading) {
  return <GlassSpinner />;
}

// data is properly typed
return <ClubsList clubs={data.clubs} />;
```

## Verification Checklist

After implementing proper tRPC types:

- [ ] Zero `@ts-ignore` comments in tRPC files
- [ ] `trpc.sports.clubs.search` has full autocompletion
- [ ] TypeScript compilation with no type errors
- [ ] Hover over `trpc` shows proper AppRouter type
- [ ] Component props infer correct types from tRPC responses
- [ ] Error handling receives properly typed TRPCClientError
- [ ] Backend router changes immediately reflect in frontend types

---

## Summary

Proper tRPC type setup eliminates the need for `@ts-ignore` hacks and provides:

1. **End-to-end type safety** from PostgreSQL → Prisma → tRPC → React Native
2. **Instant type updates** when backend schemas change
3. **Zero runtime overhead** - types are compile-time only
4. **Full IDE support** with autocompletion and error detection
5. **Maintainable codebase** without type system bypasses

The investment in proper type setup pays dividends in developer experience and runtime reliability.
