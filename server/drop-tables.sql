-- Drop tables to fix schema mismatch
-- Run these in your PostgreSQL database

-- Drop tasks table (has old 'status' column, needs 'statusId')
DROP TABLE IF EXISTS "tasks" CASCADE;

-- Drop project_statuses table (will be recreated with correct schema)
DROP TABLE IF EXISTS "project_statuses" CASCADE;
