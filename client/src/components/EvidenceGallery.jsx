import { useState } from "react";
import { FileImage, FileVideo, X } from "lucide-react";

const formatSize = (bytes = 0) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default function EvidenceGallery({ evidence = [] }) {
  const [preview, setPreview] = useState(null);
  if (!evidence.length) return null;

  return (
    <>
      <div className="space-y-2">
        <p className="text-xs font-bold text-ink-primary">Attached evidence ({evidence.length})</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {evidence.map((item, index) => {
            const isVideo = item.type === "video" || item.mimeType?.startsWith("video/");
            return (
              <div key={item.path || `${item.name}-${index}`} className="overflow-hidden rounded-xl border border-border bg-white">
                {isVideo ? (
                  <video src={item.url} controls preload="metadata" className="aspect-video w-full bg-black object-contain" aria-label={item.name} />
                ) : (
                  <button type="button" onClick={() => setPreview(item)} className="block w-full cursor-zoom-in" aria-label={`Open full-screen preview of ${item.name}`}>
                    <img src={item.url} alt={item.name} loading="lazy" className="aspect-video w-full object-cover" />
                  </button>
                )}
                <div className="flex min-w-0 items-center gap-1.5 px-2.5 py-2 text-[11px] text-ink-secondary">
                  {isVideo ? <FileVideo size={13} className="shrink-0" /> : <FileImage size={13} className="shrink-0" />}
                  <span className="min-w-0 flex-1 truncate" title={item.name}>{item.name}</span>
                  <span className="shrink-0 text-ink-muted">{formatSize(item.size)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {preview && (
        <div role="dialog" aria-modal="true" aria-label="Evidence image preview" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={() => setPreview(null)}>
          <button type="button" onClick={() => setPreview(null)} aria-label="Close preview" className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25">
            <X size={22} />
          </button>
          <img
            src={preview.url}
            alt={preview.name}
            className="max-h-[90vh] max-w-[95vw] object-contain"
            onClick={(event) => event.stopPropagation()}
          />
          <p className="absolute bottom-4 max-w-[90vw] truncate text-xs text-white/80">{preview.name}</p>
        </div>
      )}
    </>
  );
}
