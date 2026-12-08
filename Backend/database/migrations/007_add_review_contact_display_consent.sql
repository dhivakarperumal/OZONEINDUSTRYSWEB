ALTER TABLE reviews
  ADD COLUMN show_contact_details TINYINT(1) NOT NULL DEFAULT 0
  AFTER customer_phone;
