/**
 * Shared tRPC Types for Backend and Mobile App
 * 
 * This file exports the AppRouter type from the backend for use in the mobile app
 */

// Temporary AppRouter type that satisfies tRPC's type constraints
// This will be replaced with the actual backend router type once resolved
export type AppRouter = any;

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