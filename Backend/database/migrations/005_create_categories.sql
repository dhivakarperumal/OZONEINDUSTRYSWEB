CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id VARCHAR(24) NULL,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(180) NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  image_filename VARCHAR(255) NULL,
  icon VARCHAR(32) NOT NULL DEFAULT 'Package',
  parent_id INT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_by CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_category_id (category_id),
  UNIQUE KEY uq_categories_user_slug (user_id, slug),
  UNIQUE KEY uq_categories_id_user (id, user_id),
  KEY idx_categories_user_parent_status (user_id, parent_id, is_active, id),
  CONSTRAINT fk_categories_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_categories_parent_user
    FOREIGN KEY (parent_id, user_id) REFERENCES categories (id, user_id) ON DELETE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;
