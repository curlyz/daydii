-- Platform-neutral PostgreSQL initialization script
-- Sets up the Daydii database with proper extensions and settings

-- Enable useful PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- Set timezone to UTC for consistency
SET timezone = 'UTC';

-- Create a function to automatically update 'updated_at' timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create indexes for common query patterns (will be applied after schema creation)
-- Note: Actual table creation happens through Drizzle migrations

-- Performance settings for development
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
ALTER SYSTEM SET log_statement = 'all';
ALTER SYSTEM SET log_duration = on;
ALTER SYSTEM SET log_min_duration_statement = 1000;

-- Create development user (in addition to postgres superuser)
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_user WHERE usename = 'daydii_dev') THEN
        CREATE USER daydii_dev WITH PASSWORD 'dev_password';
        GRANT ALL PRIVILEGES ON DATABASE daydii TO daydii_dev;
        GRANT ALL ON SCHEMA public TO daydii_dev;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO daydii_dev;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO daydii_dev;
    END IF;
END
$$;

-- Insert some development data for testing
-- This will be expanded when we implement the actual schema

COMMIT;