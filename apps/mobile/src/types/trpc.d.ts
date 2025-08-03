/**
 * tRPC Type Declarations for Mobile App
 *
 * Imports the actual AppRouter type directly from the backend for full type safety.
 * This follows the official tRPC pattern for monorepo setups.
 */

// Import the actual AppRouter type from backend following tRPC best practices
export type { AppRouter } from '../../../backend/src/trpc/index';
