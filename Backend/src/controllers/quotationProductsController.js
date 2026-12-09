import {
  createQuotationProduct as insertQuotationProduct,
  deleteQuotationProduct as deleteQuotationProductRecord,
  getQuotationProduct as findQuotationProduct,
  listQuotationProducts as findQuotationProducts,
  updateQuotationProduct as updateQuotationProductRecord,
} from "../modules/quotationProductsModule.js";
import { validateQuotationProductFields } from "../modules/quotationProductValidation.js";

function parseRowId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

function handleConflict(error, response) {
  if (error.code === "ER_DUP_ENTRY") {
    response.status(409).json({
      message: "That product ID is already in use. Please try again.",
    });
    return true;
  }
  return false;
}

export async function listQuotationProducts(request, response) {
  const search =
    typeof request.query.search === "string" ? request.query.search.trim() : "";
  const sort = request.query.sort || "newest";
  const page = Number(request.query.page || 1);
  const pageSize = Number(request.query.pageSize || 10);

  if (search.length > 100) {
    return response
      .status(400)
      .json({ message: "Search must be at most 100 characters." });
  }
  if (!["newest", "oldest"].includes(sort)) {
    return response
      .status(400)
      .json({ message: "Sort must be newest or oldest." });
  }
  if (!Number.isSafeInteger(page) || page < 1) {
    return response.status(400).json({ message: "Page must be a positive integer." });
  }
  if (![5, 10, 20, 50, 100].includes(pageSize)) {
    return response.status(400).json({
      message: "Page size must be 5, 10, 20, 50, or 100.",
    });
  }

  return response.json(
    await findQuotationProducts({ search, sort, page, pageSize }),
  );
}

export async function getQuotationProduct(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) {
    return response.status(400).json({ message: "Product row ID is invalid." });
  }

  const product = await findQuotationProduct(id);
  if (!product) {
    return response.status(404).json({ message: "Quotation product not found." });
  }
  return response.json({ product });
}

export async function createQuotationProduct(request, response) {
  const validation = validateQuotationProductFields(request.body);
  if (validation.error) {
    return response.status(400).json({ message: validation.error });
  }

  try {
    const product = await insertQuotationProduct(validation.fields);
    return response.status(201).json({ product });
  } catch (error) {
    if (handleConflict(error, response)) return;
    throw error;
  }
}

export async function updateQuotationProduct(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) {
    return response.status(400).json({ message: "Product row ID is invalid." });
  }
  const validation = validateQuotationProductFields(request.body);
  if (validation.error) {
    return response.status(400).json({ message: validation.error });
  }

  const product = await updateQuotationProductRecord(id, validation.fields);
  if (!product) {
    return response.status(404).json({ message: "Quotation product not found." });
  }
  return response.json({ product });
}

export async function deleteQuotationProduct(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) {
    return response.status(400).json({ message: "Product row ID is invalid." });
  }
  const deleted = await deleteQuotationProductRecord(id);
  if (!deleted) {
    return response.status(404).json({ message: "Quotation product not found." });
  }
  return response.json({ message: "Quotation product deleted." });
}
