CREATE TABLE IF NOT EXISTS business_document_profiles (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  profile_data JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id),
  CONSTRAINT fk_business_document_profiles_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS quotation_pdf_preview (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  quote_number VARCHAR(40) NULL,
  issue_date DATE NOT NULL,
  valid_days SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  customer_name VARCHAR(150) NOT NULL,
  customer_address VARCHAR(1000) NOT NULL DEFAULT '',
  customer_mobile VARCHAR(32) NOT NULL DEFAULT '',
  customer_email VARCHAR(254) NOT NULL DEFAULT '',
  customer_gst_no VARCHAR(40) NOT NULL DEFAULT '',
  profile_snapshot JSON NOT NULL,
  subtotal DECIMAL(14,2) NOT NULL,
  technician_charges DECIMAL(14,2) NOT NULL DEFAULT 0,
  cgst_rate DECIMAL(5,2) NOT NULL DEFAULT 9,
  cgst_amount DECIMAL(14,2) NOT NULL,
  sgst_rate DECIMAL(5,2) NOT NULL DEFAULT 9,
  sgst_amount DECIMAL(14,2) NOT NULL,
  round_off DECIMAL(8,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(14,2) NOT NULL,
  amount_in_words VARCHAR(500) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_quotations_user_number (user_id, quote_number),
  UNIQUE KEY uq_quotations_id_user (id, user_id),
  KEY idx_quotations_user_date (user_id, issue_date, id),
  KEY idx_quotations_user_customer (user_id, customer_name),
  CONSTRAINT fk_quotations_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS quotation_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  quotation_id INT UNSIGNED NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  system_type VARCHAR(255) NOT NULL,
  width_cm DECIMAL(10,2) NOT NULL,
  height_cm DECIMAL(10,2) NOT NULL,
  width_ft DECIMAL(10,2) NOT NULL,
  height_ft DECIMAL(10,2) NOT NULL,
  square_feet DECIMAL(12,2) NOT NULL,
  quantity DECIMAL(10,2) NOT NULL,
  total_square_feet DECIMAL(12,2) NOT NULL,
  rate DECIMAL(12,2) NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  remark VARCHAR(500) NOT NULL DEFAULT '',
  PRIMARY KEY (id),
  KEY idx_quotation_items_parent (quotation_id, id),
  CONSTRAINT fk_quotation_items_parent
    FOREIGN KEY (quotation_id, user_id)
    REFERENCES quotation_pdf_preview (id, user_id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS payment_receipts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  receipt_number VARCHAR(40) NULL,
  receipt_date DATE NOT NULL,
  quotation_id INT UNSIGNED NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_address VARCHAR(1000) NOT NULL DEFAULT '',
  customer_mobile VARCHAR(32) NOT NULL DEFAULT '',
  customer_email VARCHAR(254) NOT NULL DEFAULT '',
  amount DECIMAL(14,2) NOT NULL,
  amount_in_words VARCHAR(500) NOT NULL,
  payment_method ENUM('Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque', 'Other') NOT NULL,
  transaction_reference VARCHAR(150) NOT NULL DEFAULT '',
  remarks VARCHAR(1000) NOT NULL DEFAULT '',
  profile_snapshot JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_payment_receipts_user_number (user_id, receipt_number),
  KEY idx_payment_receipts_user_date (user_id, receipt_date, id),
  KEY idx_payment_receipts_user_customer (user_id, customer_name),
  KEY idx_payment_receipts_quotation (quotation_id),
  CONSTRAINT fk_payment_receipts_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_payment_receipts_quotation_id
    FOREIGN KEY (quotation_id) REFERENCES quotation_pdf_preview (id) ON DELETE SET NULL
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;
