/**
 * Shared Types Package for Daydii Monorepo
 *
 * Exports common types used across backend and mobile applications
 */

// tRPC types
export * from "./src/trpc";

// Re-export AppRouter type directly for convenience
export type { AppRouter } from "./src/trpc";

// Common data types (can be expanded as needed)
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface User extends BaseEntity {
  email: string;
  name: string;
  avatar?: string;
  timezone: string;
}
