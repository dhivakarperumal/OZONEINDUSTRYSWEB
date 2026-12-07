import {
  createBanner as insertBanner,
  createVideo as insertVideo,
  deleteBanner as removeBannerRecord,
  deleteVideo as removeVideoRecord,
  getBanner,
  getVideo,
  listBanners as findBanners,
  listVideos as findVideos,
  updateBanner as updateBannerRecord,
  updateVideo as updateVideoRecord,
} from "../modules/marketingModule.js";
import {
  removeMarketingAsset,
  removeTemporaryMarketingUpload,
  verifyMarketingImage,
  verifyMarketingVideo,
} from "../middleware/marketingUpload.js";

const bannerFields = new Set([
  "title",
  "subtitle",
  "description",
  "image",
  "mobile_image",
  "link",
  "type",
  "active",
]);
const videoFields = new Set(["title", "videoId", "thumbnail", "type", "active"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

function parseActive(value) {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return null;
}

function validateText(value, field, maxLength, fallback = "") {
  const result = value === undefined ? fallback : value;
  if (typeof result !== "string" || result.length > maxLength) {
    return { error: `${field} must be a string of at most ${maxLength} characters.` };
  }
  return { value: result.trim() };
}

function validateBanner(body) {
  if (!isObject(body) || Object.keys(body).some((field) => !bannerFields.has(field))) {
    return { error: "Banner fields are invalid." };
  }
  const title = validateText(body.title, "Title", 255);
  const subtitle = validateText(body.subtitle, "Subtitle", 500);
  const description = validateText(body.description, "Description", 5000);
  const link = validateText(body.link, "Link", 2048);
  if (title.error || subtitle.error || description.error || link.error) {
    return { error: title.error || subtitle.error || description.error || link.error };
  }
  const isRelativeLink =
    link.value.startsWith("/") &&
    !link.value.startsWith("//") &&
    !link.value.includes("\\");
  const isHttpLink = /^https?:\/\/[^/]+/i.test(link.value);
  if (link.value && !isRelativeLink && !isHttpLink) {
    return { error: "Link must be a relative path or an HTTP(S) URL." };
  }

  const type = body.type === undefined ? "hero" : body.type;
  if (!["hero", "offer"].includes(type)) {
    return { error: "Banner type must be hero or offer." };
  }
  const active = body.active === undefined ? true : parseActive(body.active);
  if (active === null) return { error: "Banner active status must be true or false." };
  if (!isStoredAsset(body.image, "banners")) {
    return { error: "Upload a banner image before saving." };
  }
  const mobileImage = body.mobile_image || "";
  if (mobileImage && !isStoredAsset(mobileImage, "banners")) {
    return { error: "The mobile banner image path is invalid." };
  }

  return {
    fields: {
      title: title.value,
      subtitle: subtitle.value,
      description: description.value,
      image: body.image,
      mobile_image: mobileImage,
      link: link.value,
      type,
      active,
    },
  };
}

function isStoredAsset(value, type) {
  if (typeof value !== "string") return false;
  const prefix = `/uploads/${type}/`;
  if (!value.startsWith(prefix)) return false;
  const filename = value.slice(prefix.length);
  const extensionPattern =
    type === "videos" ? /\.(mp4|mov|webm)$/ : /\.(jpg|png|webp)$/;
  return /^[0-9a-f-]{36}$/.test(filename.replace(extensionPattern, "")) &&
    extensionPattern.test(filename);
}

function isValidYoutubeReference(value) {
  const idPattern = /^[A-Za-z0-9_-]{6,20}$/;
  try {
    const url = new URL(value);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      !["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(url.hostname)
    ) {
      return false;
    }
    const pathParts = url.pathname.split("/").filter(Boolean);
    const videoId =
      url.searchParams.get("v") ||
      (url.hostname === "youtu.be"
        ? pathParts[0]
        : ["shorts", "embed"].includes(pathParts[0])
          ? pathParts[1]
          : "");
    return Boolean(videoId && idPattern.test(videoId));
  } catch {
    return idPattern.test(value);
  }
}

function validateVideo(body) {
  if (!isObject(body) || Object.keys(body).some((field) => !videoFields.has(field))) {
    return { error: "Video fields are invalid." };
  }
  const title = validateText(body.title, "Title", 255);
  if (title.error || !title.value) {
    return { error: title.error || "Video title is required." };
  }
  const type = body.type === undefined ? "youtube" : body.type;
  if (!["youtube", "custom"].includes(type)) {
    return { error: "Video type must be youtube or custom." };
  }
  const videoId = body.videoId;
  if (typeof videoId !== "string" || !videoId.trim() || videoId.trim().length > 2048) {
    return { error: "A valid video ID or URL is required." };
  }
  if (type === "custom" && !isStoredAsset(videoId, "videos")) {
    return { error: "Upload a video file before saving." };
  }
  if (type === "youtube" && !isValidYoutubeReference(videoId.trim())) {
    return { error: "Enter a valid YouTube video ID or URL." };
  }
  const thumbnail = body.thumbnail || "";
  if (thumbnail && !isStoredAsset(thumbnail, "video-thumbnails")) {
    return { error: "The video thumbnail path is invalid." };
  }
  const active = body.active === undefined ? true : parseActive(body.active);
  if (active === null) return { error: "Video active status must be true or false." };

  return {
    fields: {
      title: title.value,
      videoId: videoId.trim(),
      thumbnail,
      type,
      active,
    },
  };
}

async function validateImageUpload(file, response) {
  if (!file) {
    response.status(400).json({ message: "An image file is required." });
    return false;
  }
  try {
    await verifyMarketingImage(file);
    return true;
  } catch (error) {
    await removeTemporaryMarketingUpload(file);
    response.status(400).json({ message: error.message });
    return false;
  }
}

async function validateVideoUpload(file, response) {
  if (!file) {
    response.status(400).json({ message: "A video file is required." });
    return false;
  }
  try {
    await verifyMarketingVideo(file);
    return true;
  } catch (error) {
    await removeTemporaryMarketingUpload(file);
    response.status(400).json({ message: error.message });
    return false;
  }
}

async function removeReplacedAssets(...urls) {
  for (const url of urls) {
    try {
      await removeMarketingAsset(url);
    } catch (error) {
      console.error("Failed to remove a replaced marketing asset.", error);
    }
  }
}

export async function listManagedBanners(request, response) {
  return response.json(await findBanners(request.auth.userId));
}

export async function listPublicBanners(_request, response) {
  return response.json(await findBanners(null, { activeOnly: true }));
}

export async function uploadBannerImage(request, response) {
  if (!(await validateImageUpload(request.file, response))) return;
  return response.status(201).json({ url: `/uploads/banners/${request.file.filename}` });
}

export async function createBanner(request, response) {
  const validation = validateBanner(request.body);
  if (validation.error) return response.status(400).json({ message: validation.error });
  const banner = await insertBanner(request.auth.userId, validation.fields);
  return response.status(201).json(banner);
}

export async function updateBanner(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Banner ID is invalid." });
  const validation = validateBanner(request.body);
  if (validation.error) return response.status(400).json({ message: validation.error });

  const existing = await getBanner(request.auth.userId, id);
  if (!existing) return response.status(404).json({ message: "Banner not found." });
  const banner = await updateBannerRecord(request.auth.userId, id, validation.fields);
  await removeReplacedAssets(
    existing.image !== banner.image ? existing.image : "",
    existing.mobile_image !== banner.mobile_image ? existing.mobile_image : "",
  );
  return response.json(banner);
}

export async function deleteBanner(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Banner ID is invalid." });
  const banner = await removeBannerRecord(request.auth.userId, id);
  if (!banner) return response.status(404).json({ message: "Banner not found." });
  await removeReplacedAssets(banner.image, banner.mobile_image);
  return response.json({ message: "Banner deleted." });
}

export async function listManagedVideos(request, response) {
  return response.json(await findVideos({ userId: request.auth.userId }));
}

export async function listPublicVideos(_request, response) {
  return response.json(await findVideos({ activeOnly: true }));
}

export async function uploadVideoFile(request, response) {
  if (!(await validateVideoUpload(request.file, response))) return;
  return response.status(201).json({ url: `/uploads/videos/${request.file.filename}` });
}

export async function uploadVideoThumbnail(request, response) {
  if (!(await validateImageUpload(request.file, response))) return;
  return response.status(201).json({
    url: `/uploads/video-thumbnails/${request.file.filename}`,
  });
}

export async function createVideo(request, response) {
  const validation = validateVideo(request.body);
  if (validation.error) return response.status(400).json({ message: validation.error });
  const video = await insertVideo(request.auth.userId, validation.fields);
  return response.status(201).json(video);
}

export async function updateVideo(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Video ID is invalid." });
  const validation = validateVideo(request.body);
  if (validation.error) return response.status(400).json({ message: validation.error });

  const existing = await getVideo(request.auth.userId, id);
  if (!existing) return response.status(404).json({ message: "Video not found." });
  const video = await updateVideoRecord(request.auth.userId, id, validation.fields);
  await removeReplacedAssets(
    existing.type === "custom" && existing.videoId !== video.videoId
      ? existing.videoId
      : "",
    existing.thumbnail !== video.thumbnail ? existing.thumbnail : "",
  );
  return response.json(video);
}

export async function deleteVideo(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Video ID is invalid." });
  const video = await removeVideoRecord(request.auth.userId, id);
  if (!video) return response.status(404).json({ message: "Video not found." });
  await removeReplacedAssets(
    video.type === "custom" ? video.videoId : "",
    video.thumbnail,
  );
  return response.json({ message: "Video deleted." });
}
