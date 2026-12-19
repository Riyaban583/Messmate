import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Replace, Trash2, Upload } from "lucide-react";

const MAX_FILES = 5;
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_TOTAL_SIZE = 40 * 1024 * 1024;
const ACCEPTED = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
};

const formatSize = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default function MediaPicker({ files, onChange, uploadProgress = null, disabled = false }) {
  const inputRef = useRef(null);
  const replaceIndex = useRef(null);
  const [validationError, setValidationError] = useState("");
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const openPicker = (index = null) => {
    replaceIndex.current = index;
    inputRef.current?.click();
  };

  const handleSelection = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    if (!selected.length) return;

    const replacement = replaceIndex.current;
    replaceIndex.current = null;
    const next = [...files];
    let message = "";

    for (const file of selected) {
      const extension = file.name.split(".").pop()?.toLowerCase();
      if (!extension || ACCEPTED[extension] !== file.type) {
        message = `${file.name}: choose a JPG, PNG, WEBP, MP4, or WEBM file.`;
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        message = `${file.name}: files must be 15 MB or smaller.`;
        continue;
      }

      if (replacement !== null) {
        next[replacement] = file;
        if (next.reduce((total, item) => total + item.size, 0) > MAX_TOTAL_SIZE) {
          next[replacement] = files[replacement];
          message = "The combined upload size must be 40 MB or less.";
        }
        break;
      }
      if (next.length >= MAX_FILES) {
        message = `You can attach up to ${MAX_FILES} files.`;
        break;
      }
      next.push(file);
      if (next.reduce((total, item) => total + item.size, 0) > MAX_TOTAL_SIZE) {
        next.pop();
        message = "The combined upload size must be 40 MB or less.";
        break;
      }
    }

    setValidationError(message);
    if (next.some((file, index) => file !== files[index]) || next.length !== files.length) onChange(next);
  };

  return (
    <section className="space-y-2" aria-label="Upload evidence">
      <div className="flex items-center justify-between gap-2">
        <div>
          <label className="text-xs font-bold block">Evidence (optional)</label>
          <p className="text-[11px] text-ink-muted">Up to 5 images or videos, 15 MB each.</p>
        </div>
        <button type="button" disabled={disabled || files.length >= MAX_FILES} onClick={() => openPicker()} className="btn-outline text-xs py-2">
          <Plus size={14} /> Add files
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
        multiple
        onChange={handleSelection}
        className="hidden"
      />

      {files.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {files.map((file, index) => {
            const isVideo = file.type.startsWith("video/");
            const preview = previews[index];
            return (
              <div key={`${file.name}-${file.size}-${index}`} className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface-muted/40 p-2.5">
                {isVideo ? (
                  <video src={preview} controls muted className="h-14 w-16 shrink-0 rounded-lg bg-black object-cover" />
                ) : (
                  <img src={preview} alt="" className="h-14 w-16 shrink-0 rounded-lg object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink-primary" title={file.name}>{file.name}</p>
                  <p className="text-[11px] text-ink-muted">{formatSize(file.size)} · {isVideo ? "Video" : "Image"}</p>
                  {uploadProgress !== null && (
                    <div className="mt-1.5" aria-label={`Upload progress ${uploadProgress}%`}>
                      <div className="h-1.5 overflow-hidden rounded-full bg-border">
                        <div className="h-full bg-primary transition-all" style={{ width: `${uploadProgress}%` }} />
                      </div>
                      <span className="text-[10px] text-ink-muted">{uploadProgress}% uploaded</span>
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" disabled={disabled} onClick={() => openPicker(index)} aria-label={`Replace ${file.name}`} title="Replace file" className="rounded-lg p-2 text-ink-secondary hover:bg-white disabled:opacity-50">
                    <Replace size={15} />
                  </button>
                  <button type="button" disabled={disabled} onClick={() => onChange(files.filter((_, fileIndex) => fileIndex !== index))} aria-label={`Remove ${file.name}`} title="Remove file" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {files.length === 0 && (
        <button type="button" disabled={disabled} onClick={() => openPicker()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-muted/30 p-4 text-xs font-medium text-ink-secondary hover:border-primary hover:text-primary disabled:opacity-50">
          <Upload size={15} /> Attach a photo or video
        </button>
      )}
      {validationError && <p role="alert" className="text-xs font-semibold text-danger">{validationError}</p>}
    </section>
  );
}
