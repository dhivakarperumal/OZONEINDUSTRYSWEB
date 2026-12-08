ALTER TABLE saved_quotations
  ADD COLUMN status ENUM('Pending', 'Converted', 'Completed', 'Cancelled')
  NOT NULL DEFAULT 'Pending' AFTER customer_name;
