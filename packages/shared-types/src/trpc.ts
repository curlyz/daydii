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
export type { inferRouterInputs, inferRouterOutputs } from '@trpc/server';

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