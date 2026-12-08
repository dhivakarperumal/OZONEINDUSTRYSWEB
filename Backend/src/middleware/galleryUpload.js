import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { readFile, rename, unlink } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";

const galleryUploadDirectory = fileURLToPath(
  new URL("../../uploads/gallery/", import.meta.url),
);
mkdirSync(galleryUploadDirectory, { recursive: true });

const extensionByMimeType = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);
const extensionByFilename = new Map([
  [".jpg", ".jpg"],
  [".jpeg", ".jpg"],
  [".png", ".png"],
  [".webp", ".webp"],
]);

function getImageType(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mimeType: "image/jpeg", extension: ".jpg" };
  }
  if (
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    )
  ) {
    return { mimeType: "image/png", extension: ".png" };
  }
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { mimeType: "image/webp", extension: ".webp" };
  }
  return null;
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => {
      callback(null, galleryUploadDirectory);
    },
    filename: (_request, file, callback) => {
      const extension =
        extensionByMimeType.get(file.mimetype) ||
        extensionByFilename.get(extname(file.originalname).toLowerCase());
      callback(null, `${randomUUID()}${extension}`);
    },
  }),
  limits: {
    files: 1,
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_request, file, callback) => {
    if (
      !extensionByMimeType.has(file.mimetype) &&
      !extensionByFilename.has(extname(file.originalname).toLowerCase())
    ) {
      const error = new Error("Upload a JPG, PNG, or WebP image.");
      error.code = "UNSUPPORTED_IMAGE";
      callback(error);
      return;
    }
    callback(null, true);
  },
});

export function galleryUpload(request, response, next) {
  upload.single("image")(request, response, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      return response.status(status).json({
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Image must be 5 MB or smaller."
            : "Only one image file can be uploaded.",
      });
    }
    if (error.code === "UNSUPPORTED_IMAGE") {
      return response.status(400).json({ message: error.message });
    }
    return next(error);
  });
}

export async function verifyGalleryImage(file) {
  const bytes = await readFile(file.path);
  const imageType = getImageType(bytes);
  if (!imageType) {
    throw new Error("The uploaded file is not a valid JPG, PNG, or WebP image.");
  }

  const extensionIndex = file.filename.lastIndexOf(".");
  const filename = `${file.filename.slice(0, extensionIndex)}${imageType.extension}`;
  if (filename !== file.filename) {
    const path = join(galleryUploadDirectory, filename);
    await rename(file.path, path);
    file.filename = filename;
    file.path = path;
  }
  file.mimetype = imageType.mimeType;
}

async function removeFile(path) {
  try {
    await unlink(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

export async function removeTemporaryGalleryImage(file) {
  if (file?.path) await removeFile(file.path);
}

export async function removeGalleryImage(imageUrl) {
  const prefix = "/uploads/gallery/";
  if (typeof imageUrl !== "string" || !imageUrl.startsWith(prefix)) return;

  const filename = imageUrl.slice(prefix.length);
  if (
    filename.includes("/") ||
    filename.includes("\\") ||
    !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(filename)
  ) {
    return;
  }

  await removeFile(join(galleryUploadDirectory, filename));
}
