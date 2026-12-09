import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";

const directories = {
  banners: fileURLToPath(new URL("../../uploads/banners/", import.meta.url)),
  videos: fileURLToPath(new URL("../../uploads/videos/", import.meta.url)),
  thumbnails: fileURLToPath(new URL("../../uploads/video-thumbnails/", import.meta.url)),
  businessLogos: fileURLToPath(new URL("../../uploads/business-logos/", import.meta.url)),
  quotationImages: fileURLToPath(new URL("../../uploads/quotation-images/", import.meta.url)),
};

Object.values(directories).forEach((directory) => mkdirSync(directory, { recursive: true }));

const imageExtensions = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);
const videoExtensions = new Map([
  ["video/mp4", ".mp4"],
  ["video/quicktime", ".mov"],
  ["video/webm", ".webm"],
]);

function createUploader({
  directory,
  allowedTypes,
  sizeLimit,
  field,
  typeMessage,
  multiple = false,
  maxFiles = 1,
  createFilename = (_request, _file, extension) => `${randomUUID()}${extension}`,
}) {
  const upload = multer({
    storage: multer.diskStorage({
      destination: (_request, _file, callback) => callback(null, directory),
      filename: (request, file, callback) => {
        callback(
          null,
          createFilename(request, file, allowedTypes.get(file.mimetype)),
        );
      },
    }),
    limits: { files: maxFiles, fileSize: sizeLimit },
    fileFilter: (_request, file, callback) => {
      if (!allowedTypes.has(file.mimetype)) {
        const error = new Error(typeMessage);
        error.code = "UNSUPPORTED_MARKETING_MEDIA";
        callback(error);
        return;
      }
      callback(null, true);
    },
  });

  return (request, response, next) => {
    const handleUpload = multiple
      ? upload.array(field, maxFiles)
      : upload.single(field);
    handleUpload(request, response, (error) => {
      if (!error) return next();
      const uploadedFiles = Array.isArray(request.files)
        ? request.files
        : request.file
          ? [request.file]
          : [];
      void Promise.all(uploadedFiles.map(removeTemporaryMarketingUpload))
        .then(() => {
          if (error instanceof multer.MulterError) {
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            return response.status(tooLarge ? 413 : 400).json({
              message: tooLarge
                ? `Each uploaded file must be ${Math.floor(sizeLimit / (1024 * 1024))} MB or smaller.`
                : multiple
                  ? `Upload no more than ${maxFiles} files at a time.`
                  : "Only one file can be uploaded at a time.",
            });
          }
          if (error.code === "UNSUPPORTED_MARKETING_MEDIA") {
            return response.status(400).json({ message: error.message });
          }
          return next(error);
        })
        .catch(next);
    });
  };
}

export const bannerImageUpload = createUploader({
  directory: directories.banners,
  allowedTypes: imageExtensions,
  sizeLimit: 5 * 1024 * 1024,
  field: "image",
  typeMessage: "Upload a JPG, PNG, or WebP banner image.",
});

export const videoFileUpload = createUploader({
  directory: directories.videos,
  allowedTypes: videoExtensions,
  sizeLimit: 50 * 1024 * 1024,
  field: "video",
  typeMessage: "Upload an MP4, MOV, or WebM video.",
});

export const videoThumbnailUpload = createUploader({
  directory: directories.thumbnails,
  allowedTypes: imageExtensions,
  sizeLimit: 2 * 1024 * 1024,
  field: "image",
  typeMessage: "Upload a JPG, PNG, or WebP thumbnail.",
});

export const documentLogoUpload = createUploader({
  directory: directories.businessLogos,
  allowedTypes: imageExtensions,
  sizeLimit: 2 * 1024 * 1024,
  field: "image",
  typeMessage: "Upload a JPG, PNG, or WebP business logo.",
  createFilename: (request, _file, extension) =>
    `${request.auth.userId}-${randomUUID()}${extension}`,
});

export const quotationImageUpload = createUploader({
  directory: directories.quotationImages,
  allowedTypes: imageExtensions,
  sizeLimit: 5 * 1024 * 1024,
  field: "image",
  typeMessage: "Upload a JPG, PNG, or WebP quotation image.",
});

export const quotationImagesUpload = createUploader({
  directory: directories.quotationImages,
  allowedTypes: imageExtensions,
  sizeLimit: 5 * 1024 * 1024,
  field: "images",
  typeMessage: "Upload JPG, PNG, or WebP quotation images.",
  multiple: true,
  maxFiles: 5,
});

export async function verifyMarketingImage(file) {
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
    throw new Error("The uploaded image is not a valid JPG, PNG, or WebP file.");
  }
}

export async function verifyMarketingVideo(file) {
  const bytes = await readFile(file.path);
  const isWebm =
    file.mimetype === "video/webm" &&
    bytes.length >= 4 &&
    bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  const isIsoBmff =
    (file.mimetype === "video/mp4" || file.mimetype === "video/quicktime") &&
    bytes.length >= 8 &&
    bytes.toString("ascii", 4, 8) === "ftyp";

  if (!isWebm && !isIsoBmff) {
    throw new Error("The uploaded file is not a valid MP4, MOV, or WebM video.");
  }
}

async function removeFile(path) {
  try {
    await unlink(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

export async function removeTemporaryMarketingUpload(file) {
  if (file?.path) await removeFile(file.path);
}

export async function removeMarketingAsset(url) {
  if (typeof url !== "string") return;
  const prefixByDirectory = new Map([
    ["/uploads/banners/", directories.banners],
    ["/uploads/videos/", directories.videos],
    ["/uploads/video-thumbnails/", directories.thumbnails],
    ["/uploads/quotation-images/", directories.quotationImages],
  ]);
  const prefix = [...prefixByDirectory.keys()].find((candidate) => url.startsWith(candidate));
  if (!prefix) return;

  const filename = url.slice(prefix.length);
  if (
    filename.includes("/") ||
    filename.includes("\\") ||
    !/^[0-9a-f-]{36}\.(jpg|png|webp|mp4|mov|webm)$/.test(filename)
  ) {
    return;
  }
  await removeFile(join(prefixByDirectory.get(prefix), filename));
}

export async function removeDocumentLogo(url, userId) {
  const prefix = "/uploads/business-logos/";
  if (typeof url !== "string" || !url.startsWith(prefix)) return;

  const filename = url.slice(prefix.length);
  const ownedLogoPattern = new RegExp(
    `^${userId}-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(jpg|png|webp)$`,
  );
  if (
    filename.includes("/") ||
    filename.includes("\\") ||
    !ownedLogoPattern.test(filename)
  ) {
    return;
  }
  await removeFile(join(directories.businessLogos, filename));
}
