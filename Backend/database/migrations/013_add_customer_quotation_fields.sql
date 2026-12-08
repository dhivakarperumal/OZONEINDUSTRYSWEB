ALTER TABLE customers
  ADD COLUMN gst_number VARCHAR(40) NOT NULL DEFAULT '' AFTER email;

ALTER TABLE customers
  ADD COLUMN full_address VARCHAR(1000) NOT NULL DEFAULT '' AFTER gst_number;
