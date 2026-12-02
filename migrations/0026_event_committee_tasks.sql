BEGIN;

ALTER TABLE committee_tickets
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

UPDATE committee_tickets
SET completed_at = updated_at
WHERE status = 'DONE' AND completed_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_committee_tickets_event_updated
  ON committee_tickets (event_id, updated_at DESC)
  WHERE event_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_committee_tickets_completed_at
  ON committee_tickets (completed_at DESC)
  WHERE completed_at IS NOT NULL;

COMMIT;
