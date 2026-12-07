import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";

const productUploadDirectory = fileURLToPath(
  new URL("../../uploads/products/", import.meta.url),
);
mkdirSync(productUploadDirectory, { recursive: true });

const extensionByMimeType = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => {
      callback(null, productUploadDirectory);
    },
    filename: (_request, file, callback) => {
      callback(null, `${randomUUID()}${extensionByMimeType.get(file.mimetype)}`);
    },
  }),
  limits: {
    files: 21,
    fileSize: 5 * 1024 * 1024,
    fields: 20,
    fieldSize: 64 * 1024,
  },
  fileFilter: (_request, file, callback) => {
    if (!extensionByMimeType.has(file.mimetype)) {
      const error = new Error("Upload JPG, PNG, or WebP product images.");
      error.code = "UNSUPPORTED_IMAGE";
      callback(error);
      return;
    }
    callback(null, true);
  },
});

export function productUpload(request, response, next) {
  upload.fields([
    { name: "coverImage", maxCount: 1 },
    { name: "galleryImages", maxCount: 10 },
    { name: "additionalImages", maxCount: 10 },
  ])(request, response, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "Each product image must be 5 MB or smaller."
          : error.code === "LIMIT_FILE_COUNT"
            ? "Upload up to 10 gallery images and 10 additional images."
            : "The product image upload is invalid.";
      return response.status(status).json({ message });
    }
    if (error.code === "UNSUPPORTED_IMAGE") {
      return response.status(400).json({ message: error.message });
    }
    return next(error);
  });
}

export async function verifyProductImage(file) {
  const bytes = await readFile(file.path);
  const isJpeg =
    file.mimetype === "image/jpeg" &&
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;
  const isPng =
    file.mimetype === "image/png" &&
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  const isWebp =
    file.mimetype === "image/webp" &&
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP";

  if (!isJpeg && !isPng && !isWebp) {
    throw new Error("An uploaded file is not a valid JPG, PNG, or WebP image.");
  }
}

async function removeFile(path) {
  try {
    await unlink(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

export async function removeTemporaryProductImage(file) {
  if (file?.path) await removeFile(file.path);
}

export async function removeProductImage(imageUrl) {
  const prefix = "/uploads/products/";
  if (typeof imageUrl !== "string" || !imageUrl.startsWith(prefix)) return;

  const filename = imageUrl.slice(prefix.length);
  if (
    filename.includes("/") ||
    filename.includes("\\") ||
    !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(filename)
  ) {
    return;
  }
  await removeFile(join(productUploadDirectory, filename));
}
