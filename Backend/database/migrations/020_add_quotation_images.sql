ALTER TABLE quotation_pdf_preview
  ADD COLUMN quotation_image_urls JSON NULL AFTER quotation_image_url;
