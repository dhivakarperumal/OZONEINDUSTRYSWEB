import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import test from "node:test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { verifyProductImage } from "../src/middleware/productUpload.js";

async function createUpload(t, bytes, extension = ".png") {
  const directory = await mkdtemp(join(tmpdir(), "ozone-product-upload-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filename = `${randomUUID()}${extension}`;
  const path = join(directory, filename);
  await writeFile(path, bytes);
  return {
    filename,
    mimetype: "image/png",
    path,
  };
}

test("product upload detects the actual format and corrects a mismatched extension", async (t) => {
  const file = await createUpload(t, Buffer.from([0xff, 0xd8, 0xff]));

  await verifyProductImage(file);

  assert.equal(file.filename.endsWith(".jpg"), true);
  assert.equal(file.mimetype, "image/jpeg");
  assert.equal((await readFile(file.path)).length, 3);
});

test("product upload rejects content that is not a supported image format", async (t) => {
  const file = await createUpload(t, Buffer.from("not an image"));

  await assert.rejects(
    verifyProductImage(file),
    /not a valid JPG, PNG, or WebP image/,
  );
});
