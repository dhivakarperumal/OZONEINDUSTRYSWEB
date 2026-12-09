ALTER TABLE quotation_pdf_preview
  ADD COLUMN quotation_image_url VARCHAR(500) NULL AFTER customer_gst_no;
