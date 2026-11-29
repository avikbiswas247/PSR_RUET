ALTER TABLE membership_applications
  ADD COLUMN IF NOT EXISTS transaction_number TEXT;
