import test from "node:test";
import assert from "node:assert/strict";
import { validateEvidenceFile } from "../src/services/evidenceStorage.js";

test("validates signatures for supported image and video formats", () => {
  const files = [
    { originalname: "meal.jpg", mimetype: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff]) },
    { originalname: "meal.png", mimetype: "image/png", buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]) },
    { originalname: "meal.webp", mimetype: "image/webp", buffer: Buffer.from("RIFF0000WEBP") },
    { originalname: "clip.mp4", mimetype: "video/mp4", buffer: Buffer.from("0000ftypisom") },
    { originalname: "clip.webm", mimetype: "video/webm", buffer: Buffer.from([0x1a, 0x45, 0xdf, 0xa3]) },
  ];

  for (const file of files) assert.doesNotThrow(() => validateEvidenceFile(file));
});

test("rejects a MIME type that does not match the file extension", () => {
  assert.throws(
    () => validateEvidenceFile({ originalname: "photo.png", mimetype: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff]) }),
    { statusCode: 400 }
  );
});

test("rejects files whose signature does not match their declared image type", () => {
  assert.throws(
    () => validateEvidenceFile({ originalname: "photo.jpg", mimetype: "image/jpeg", buffer: Buffer.from("not an image") }),
    { statusCode: 400 }
  );
});
