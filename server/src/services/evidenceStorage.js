import { randomUUID } from "crypto";
import path from "path";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "messmate-evidence";
const SIGNED_URL_TTL_SECONDS = 60 * 60;
const MIME_EXTENSIONS = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "video/mp4": [".mp4"],
  "video/webm": [".webm"],
};
const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

const storageKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const storageClient =
  process.env.SUPABASE_URL && storageKey
    ? createClient(process.env.SUPABASE_URL, storageKey, { auth: { persistSession: false } })
    : null;

const contentMatchesMime = (buffer, mimeType) => {
  if (mimeType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (mimeType === "image/webp") {
    return buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  }
  if (mimeType === "video/mp4") {
    return buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp";
  }
  if (mimeType === "video/webm") {
    return buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  }
  return false;
};

export const validateEvidenceFile = (file) => {
  const allowedExtensions = MIME_EXTENSIONS[file.mimetype];
  const extension = path.extname(file.originalname || "").toLowerCase();
  if (!allowedExtensions || !allowedExtensions.includes(extension) || !contentMatchesMime(file.buffer, file.mimetype)) {
    const error = new Error("One or more files are not valid supported image or video files.");
    error.statusCode = 400;
    throw error;
  }
};

const safeOriginalName = (name) =>
  path
    .basename((name || "evidence").replace(/\\/g, "/"))
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .slice(0, 255);

export const removeEvidence = async (evidence = []) => {
  const paths = evidence.map((item) => item.path).filter(Boolean);
  if (!paths.length) return;
  if (!storageClient) throw new Error("Secure media storage is not configured.");

  const { error } = await storageClient.storage.from(BUCKET).remove(paths);
  if (error) throw new Error(`Unable to remove stored evidence: ${error.message}`);
};

export const uploadEvidence = async (files = [], entity, recordId) => {
  if (!files.length) return [];
  if (!storageClient) {
    const error = new Error("Secure media storage is not configured. Contact the administrator.");
    error.statusCode = 503;
    throw error;
  }

  const uploaded = [];
  try {
    for (const file of files) {
      validateEvidenceFile(file);
      const objectPath = `${entity}/${recordId}/${randomUUID()}${EXTENSIONS[file.mimetype]}`;
      const { error } = await storageClient.storage.from(BUCKET).upload(objectPath, file.buffer, {
        contentType: file.mimetype,
        cacheControl: "3600",
        upsert: false,
      });
      if (error) {
        const uploadError = new Error(`Unable to upload evidence: ${error.message}`);
        uploadError.statusCode = 502;
        throw uploadError;
      }
      uploaded.push({
        path: objectPath,
        name: safeOriginalName(file.originalname),
        size: file.size,
        mimeType: file.mimetype,
        type: file.mimetype.startsWith("image/") ? "image" : "video",
      });
    }
    return uploaded;
  } catch (error) {
    try {
      await removeEvidence(uploaded);
    } catch (cleanupError) {
      console.error("[Evidence cleanup failed]", cleanupError);
    }
    throw error;
  }
};

export const signEvidenceList = async (items = []) => {
  if (!Array.isArray(items) || !items.length) return [];
  if (!storageClient) {
    const error = new Error("Secure media storage is not configured. Contact the administrator.");
    error.statusCode = 503;
    throw error;
  }

  return Promise.all(
    items.map(async (item) => {
      if (!item?.path) return item;
      const { data, error } = await storageClient.storage.from(BUCKET).createSignedUrl(item.path, SIGNED_URL_TTL_SECONDS);
      if (error || !data?.signedUrl) {
        console.warn(`[Evidence sign skipped] ${item.path}: ${error?.message || "missing signed URL"}`);
        return { ...item, url: null };
      }
      return { ...item, url: data.signedUrl };
    })
  );
};

export const withSignedEvidence = async (record) => {
  const signedEvidence = await signEvidenceList(record.evidence || []);
  return { ...record, evidence: signedEvidence };
};

export const withSignedComplaintMedia = async (record) => {
  const [signedEvidence, signedResolutionMedia] = await Promise.all([
    signEvidenceList(record.evidence || []),
    signEvidenceList(record.resolutionMedia || []),
  ]);
  return {
    ...record,
    evidence: signedEvidence,
    resolutionMedia: signedResolutionMedia,
  };
};
