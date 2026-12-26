-- ============================================================
-- Okane Database Migration
-- Run this ONCE in pgAdmin or psql against okane_db
-- before starting the Spring Boot backend
-- ============================================================

-- 1. Make existing NOT NULL columns nullable (phone, full_name)
ALTER TABLE users ALTER COLUMN phone     DROP NOT NULL;
ALTER TABLE users ALTER COLUMN full_name DROP NOT NULL;

-- 2. Add new columns (IF NOT EXISTS prevents re-run errors)
ALTER TABLE users ADD COLUMN IF NOT EXISTS provider               VARCHAR(20)  NOT NULL DEFAULT 'LOCAL';
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id              VARCHAR(255) UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_picture        TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified         BOOLEAN      NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_completed   BOOLEAN      NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS occupation             VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS country                VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS monthly_income         NUMERIC(15,2);
ALTER TABLE users ADD COLUMN IF NOT EXISTS monthly_budget         NUMERIC(15,2);
ALTER TABLE users ADD COLUMN IF NOT EXISTS financial_goals        VARCHAR(1000);
ALTER TABLE users ADD COLUMN IF NOT EXISTS notification_preference VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS theme_preference       VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at             TIMESTAMP    NOT NULL DEFAULT NOW();
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at             TIMESTAMP    NOT NULL DEFAULT NOW();

-- 3. Backfill created_at / updated_at for existing rows
UPDATE users SET created_at = NOW() WHERE created_at IS NULL;
UPDATE users SET updated_at = NOW() WHERE updated_at IS NULL;
UPDATE users SET provider = 'LOCAL'  WHERE provider  IS NULL;

-- 4. Bring legacy categories in line with the Category entity
ALTER TABLE categories ADD COLUMN IF NOT EXISTS type VARCHAR(20);
UPDATE categories SET type = 'EXPENSE' WHERE type IS NULL;
ALTER TABLE categories ALTER COLUMN type SET NOT NULL;
DO $$
BEGIN
	IF EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_name = 'categories' AND column_name = 'category_type'
	) THEN
		ALTER TABLE categories ALTER COLUMN category_type DROP NOT NULL;
	END IF;
END $$;

-- 5. Retire legacy budget columns after Budget was mapped to budget_month/budget_year.
-- Hibernate update does not remove the old columns or relax their NOT NULL constraints.
DO $$
BEGIN
	IF EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = current_schema()
			AND table_name = 'budgets'
			AND column_name = 'month'
	) AND EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = current_schema()
			AND table_name = 'budgets'
			AND column_name = 'budget_month'
	) AND EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = current_schema()
			AND table_name = 'budgets'
			AND column_name = 'year'
	) AND EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = current_schema()
			AND table_name = 'budgets'
			AND column_name = 'budget_year'
	) THEN
		UPDATE budgets
		SET budget_month = COALESCE(budget_month, month),
			budget_year = COALESCE(budget_year, year);
		ALTER TABLE budgets ALTER COLUMN month DROP NOT NULL;
		ALTER TABLE budgets ALTER COLUMN year DROP NOT NULL;
	END IF;
END $$;

-- Done.

-- 6. Persisted, user-scoped notification store
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    type VARCHAR(40) NOT NULL,
    title VARCHAR(160) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    action_url VARCHAR(255),
    dedupe_key VARCHAR(180) NOT NULL,
    CONSTRAINT uk_notifications_user_dedupe UNIQUE (user_id, dedupe_key)
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);

-- Notification preferences are stored as structured JSON.
ALTER TABLE users ALTER COLUMN notification_preference TYPE VARCHAR(1000);
