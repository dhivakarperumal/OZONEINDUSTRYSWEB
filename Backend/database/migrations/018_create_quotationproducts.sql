CREATE TABLE IF NOT EXISTS quotationproducts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id VARCHAR(24) NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  square_fit_price DECIMAL(10, 2) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_quotationproducts_product_id (product_id),
  KEY idx_quotationproducts_product_name (product_name),
  CONSTRAINT chk_quotationproducts_square_fit_price_nonnegative
    CHECK (square_fit_price >= 0)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;
