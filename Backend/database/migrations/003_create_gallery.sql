CREATE TABLE IF NOT EXISTS gallery (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  gallery_id VARCHAR(20) NULL,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  image_filename VARCHAR(255) NOT NULL,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(100) NOT NULL,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  span ENUM('default', 'wide', 'tall', 'large') NOT NULL DEFAULT 'default',
  status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  created_by CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_by CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_gallery_gallery_id (gallery_id),
  KEY idx_gallery_user_status_category (user_id, status, category, id),
  KEY idx_gallery_user_title (user_id, title),
  CONSTRAINT fk_gallery_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;
