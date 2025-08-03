-- EMERGENCY DATABASE SCHEMA REPAIR MIGRATION
-- Run this migration to add the missing metadata field to the users table
-- This migration corresponds to the Prisma schema changes made to fix TypeScript errors

-- Add metadata column to users table if it doesn't exist
ALTER TABLE users ADD COLUMN IF NOT EXISTS metadata JSONB;

-- Verify that all required fields exist in sleep_profiles table
-- These should already exist based on the Prisma schema, but adding verification comments

-- Verify targetSleepDuration field exists (it should already exist)
-- ALTER TABLE sleep_profiles ADD COLUMN IF NOT EXISTS target_sleep_duration DECIMAL(3, 1) DEFAULT 8.0;

-- Verify isSmartAlarmEnabled field exists (it should already exist)
-- ALTER TABLE sleep_profiles ADD COLUMN IF NOT EXISTS is_smart_alarm_enabled BOOLEAN DEFAULT true;

-- Verify smartAlarmWindow field exists (it should already exist)
-- ALTER TABLE sleep_profiles ADD COLUMN IF NOT EXISTS smart_alarm_window INTEGER DEFAULT 30;

-- Verify currentStreak field exists in habits table (it should already exist)
-- ALTER TABLE habits ADD COLUMN IF NOT EXISTS current_streak INTEGER DEFAULT 0;

-- Create indexes for the new metadata column
CREATE INDEX IF NOT EXISTS users_metadata_idx ON users USING GIN (metadata);

-- Update table comments for documentation
COMMENT ON COLUMN users.metadata IS 'Additional user metadata stored as JSON';
COMMENT ON TABLE users IS 'Users table with complete schema including metadata field added in emergency fix';

-- Migration completion verification
SELECT 'Migration completed successfully. Added metadata field to users table.' as status;