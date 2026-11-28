BEGIN;

INSERT INTO roles (name, description)
VALUES
  ('ALUMNI', 'PSR alumni community access'),
  ('COMMITTEE_MEMBER', 'Approved PSR committee member'),
  ('COMMITTEE_PENDING', 'Pending PSR committee approval')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS alumni_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  graduation_year SMALLINT,
  department VARCHAR(160),
  current_position VARCHAR(160),
  location VARCHAR(160),
  bio TEXT,
  interests TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS committee_applications (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  committee_role VARCHAR(120) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_committee_applications_status_created
  ON committee_applications (status, created_at DESC);

COMMIT;
