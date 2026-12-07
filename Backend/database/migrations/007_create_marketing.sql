CREATE TABLE IF NOT EXISTS marketing_banners (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  title VARCHAR(255) NOT NULL DEFAULT '',
  subtitle VARCHAR(500) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  mobile_image_url VARCHAR(500) NOT NULL DEFAULT '',
  link_url VARCHAR(2048) NOT NULL DEFAULT '',
  banner_type ENUM('hero', 'offer') NOT NULL DEFAULT 'hero',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_marketing_banners_user_active (user_id, is_active, id),
  CONSTRAINT fk_marketing_banners_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS marketing_videos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  title VARCHAR(255) NOT NULL,
  video_type ENUM('youtube', 'custom') NOT NULL DEFAULT 'youtube',
  video_url VARCHAR(2048) NOT NULL,
  thumbnail_url VARCHAR(500) NOT NULL DEFAULT '',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_marketing_videos_user_active (user_id, is_active, id),
  KEY idx_marketing_videos_public_active (is_active, id),
  CONSTRAINT fk_marketing_videos_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;
