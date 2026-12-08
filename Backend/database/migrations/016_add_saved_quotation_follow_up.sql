ALTER TABLE saved_quotations
  MODIFY COLUMN status ENUM('Pending', 'Converted', 'Completed', 'Cancelled', 'Follow-up')
  NOT NULL DEFAULT 'Pending';

ALTER TABLE saved_quotations
  ADD COLUMN next_follow_up DATE NULL AFTER cancellation_reason;

ALTER TABLE saved_quotations
  ADD COLUMN follow_up_note VARCHAR(1000) NULL AFTER next_follow_up;
