ALTER TABLE participation_forms
  ADD COLUMN IF NOT EXISTS fee_amount NUMERIC(10, 2) NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'participation_forms_fee_amount_nonnegative'
      AND conrelid = 'participation_forms'::regclass
  ) THEN
    ALTER TABLE participation_forms
      ADD CONSTRAINT participation_forms_fee_amount_nonnegative
      CHECK (fee_amount >= 0);
  END IF;
END $$;
