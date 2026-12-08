CREATE TABLE IF NOT EXISTS saved_quotations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  quote_number VARCHAR(40) NULL,
  issue_date DATE NOT NULL,
  customer_name VARCHAR(150) NOT NULL,
  status ENUM('Pending', 'Converted', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  quotation_data JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_saved_quotations_user_number (user_id, quote_number),
  KEY idx_saved_quotations_user_date (user_id, issue_date, id),
  KEY idx_saved_quotations_user_customer (user_id, customer_name),
  CONSTRAINT fk_saved_quotations_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;
