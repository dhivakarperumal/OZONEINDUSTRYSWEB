ALTER TABLE saved_quotations
  ADD COLUMN cancellation_reason VARCHAR(1000) NULL AFTER status;
