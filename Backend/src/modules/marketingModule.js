import { database } from "../config/database.js";
import { allocateBusinessCode } from "./businessCodeModule.js";

const bannerFields = `
  id,
  business_code AS businessCode,
  title,
  subtitle,
  description,
  image_url AS image,
  mobile_image_url AS mobile_image,
  link_url AS link,
  banner_type AS type,
  is_active AS active
`;
const videoFields = `
  id,
  business_code AS businessCode,
  title,
  video_url AS videoId,
  thumbnail_url AS thumbnail,
  video_type AS type,
  is_active AS active
`;

function normalizeActive(row) {
  return row ? { ...row, active: Boolean(row.active) } : null;
}

export async function listBanners(userId, { activeOnly = false } = {}) {
  const conditions = [];
  const values = [];
  if (userId) {
    conditions.push("user_id = ?");
    values.push(userId);
  }
  if (activeOnly) conditions.push("is_active = 1");
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [rows] = await database.execute(
    `SELECT ${bannerFields} FROM marketing_banners ${where} ORDER BY id DESC`,
    values,
  );
  return rows.map(normalizeActive);
}

export async function createBanner(userId, fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const businessCode = await allocateBusinessCode(
      connection,
      userId,
      "marketing",
    );
    const [result] = await connection.execute(
      `INSERT INTO marketing_banners
        (user_id, business_code, title, subtitle, description, image_url, mobile_image_url, link_url, banner_type, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        businessCode,
        fields.title,
        fields.subtitle,
        fields.description,
        fields.image,
        fields.mobile_image,
        fields.link,
        fields.type,
        fields.active ? 1 : 0,
      ],
    );
    await connection.commit();
    transactionStarted = false;
    return getBanner(userId, result.insertId);
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getBanner(userId, id) {
  const [rows] = await database.execute(
    `SELECT ${bannerFields} FROM marketing_banners WHERE id = ? AND user_id = ? LIMIT 1`,
    [id, userId],
  );
  return normalizeActive(rows[0]);
}

export async function updateBanner(userId, id, fields) {
  await database.execute(
    `UPDATE marketing_banners
     SET title = ?, subtitle = ?, description = ?, image_url = ?, mobile_image_url = ?,
         link_url = ?, banner_type = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ? AND user_id = ?`,
    [
      fields.title,
      fields.subtitle,
      fields.description,
      fields.image,
      fields.mobile_image,
      fields.link,
      fields.type,
      fields.active ? 1 : 0,
      id,
      userId,
    ],
  );
  return getBanner(userId, id);
}

export async function deleteBanner(userId, id) {
  const banner = await getBanner(userId, id);
  if (!banner) return null;
  await database.execute(
    "DELETE FROM marketing_banners WHERE id = ? AND user_id = ?",
    [id, userId],
  );
  return banner;
}

export async function listVideos({ userId, activeOnly = false } = {}) {
  const conditions = [];
  const values = [];
  if (userId) {
    conditions.push("user_id = ?");
    values.push(userId);
  }
  if (activeOnly) conditions.push("is_active = 1");
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [rows] = await database.execute(
    `SELECT ${videoFields} FROM marketing_videos ${where} ORDER BY id DESC`,
    values,
  );
  return rows.map(normalizeActive);
}

export async function createVideo(userId, fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const businessCode = await allocateBusinessCode(
      connection,
      userId,
      "marketing",
    );
    const [result] = await connection.execute(
      `INSERT INTO marketing_videos
        (user_id, business_code, title, video_type, video_url, thumbnail_url, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        businessCode,
        fields.title,
        fields.type,
        fields.videoId,
        fields.thumbnail,
        fields.active ? 1 : 0,
      ],
    );
    await connection.commit();
    transactionStarted = false;
    return getVideo(userId, result.insertId);
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getVideo(userId, id) {
  const [rows] = await database.execute(
    `SELECT ${videoFields} FROM marketing_videos WHERE id = ? AND user_id = ? LIMIT 1`,
    [id, userId],
  );
  return normalizeActive(rows[0]);
}

export async function updateVideo(userId, id, fields) {
  await database.execute(
    `UPDATE marketing_videos
     SET title = ?, video_type = ?, video_url = ?, thumbnail_url = ?,
         is_active = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ? AND user_id = ?`,
    [
      fields.title,
      fields.type,
      fields.videoId,
      fields.thumbnail,
      fields.active ? 1 : 0,
      id,
      userId,
    ],
  );
  return getVideo(userId, id);
}

export async function deleteVideo(userId, id) {
  const video = await getVideo(userId, id);
  if (!video) return null;
  await database.execute(
    "DELETE FROM marketing_videos WHERE id = ? AND user_id = ?",
    [id, userId],
  );
  return video;
}
