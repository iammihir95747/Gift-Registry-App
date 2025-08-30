-- Fix price field overflow issue
ALTER TABLE gifts ALTER COLUMN price TYPE NUMERIC(12,2);
ALTER TABLE contributions ALTER COLUMN amount TYPE NUMERIC(12,2);