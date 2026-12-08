CREATE TABLE IF NOT EXISTS customers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  customer_id VARCHAR(24) NULL,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_name VARCHAR(150) NOT NULL,
  mobile_number CHAR(10) NOT NULL,
  alternate_mobile_number CHAR(10) NOT NULL DEFAULT '',
  email VARCHAR(254) NULL DEFAULT NULL,
  gst_number VARCHAR(40) NOT NULL DEFAULT '',
  full_address VARCHAR(1000) NOT NULL DEFAULT '',
  door_number VARCHAR(80) NOT NULL DEFAULT '',
  street_name VARCHAR(150) NOT NULL DEFAULT '',
  area_locality VARCHAR(150) NOT NULL DEFAULT '',
  city VARCHAR(100) NOT NULL DEFAULT '',
  district VARCHAR(100) NOT NULL DEFAULT '',
  state VARCHAR(100) NOT NULL DEFAULT 'Tamil Nadu',
  country VARCHAR(100) NOT NULL DEFAULT 'India',
  notes TEXT NOT NULL,
  status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_customer_id (customer_id),
  UNIQUE KEY uq_customers_user_mobile (user_id, mobile_number),
  KEY idx_customers_user_name (user_id, customer_name),
  KEY idx_customers_user_status (user_id, status, id),
  CONSTRAINT fk_customers_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;
