CREATE TABLE IF NOT EXISTS saved_quotation_follow_ups (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  quotation_id INT UNSIGNED NOT NULL,
  follow_up_date DATE NOT NULL,
  note VARCHAR(1000) NOT NULL DEFAULT '',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_saved_quotation_follow_ups_user_quotation (user_id, quotation_id, id),
  CONSTRAINT fk_saved_quotation_follow_ups_user_id
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_quotation_follow_ups_quotation_id
    FOREIGN KEY (quotation_id) REFERENCES saved_quotations (id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_general_ci;

INSERT INTO saved_quotation_follow_ups (user_id, quotation_id, follow_up_date, note)
SELECT quotation.user_id, quotation.id, quotation.next_follow_up,
       COALESCE(quotation.follow_up_note, '')
FROM saved_quotations AS quotation
WHERE quotation.status = 'Follow-up'
  AND quotation.next_follow_up IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM saved_quotation_follow_ups AS follow_up
    WHERE follow_up.user_id = quotation.user_id
      AND follow_up.quotation_id = quotation.id
      AND follow_up.follow_up_date = quotation.next_follow_up
      AND follow_up.note = COALESCE(quotation.follow_up_note, '')
  );
