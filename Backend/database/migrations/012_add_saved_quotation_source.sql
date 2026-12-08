ALTER TABLE saved_quotations
  ADD COLUMN source_quotation_id INT UNSIGNED NULL AFTER customer_name;

ALTER TABLE saved_quotations
  ADD UNIQUE KEY uq_saved_quotations_user_source (user_id, source_quotation_id);
