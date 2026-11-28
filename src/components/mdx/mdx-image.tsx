"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Maximize2, X } from "lucide-react";
import { withBasePath } from "@/lib/paths";

interface MdxImageProps {
  src?: string | Blob;
  alt?: string;
}

const emptySubscribe = () => () => {};

export function MdxImage({ src, alt }: MdxImageProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const rawSrc = typeof src === "string" ? src : "";
  const resolvedSrc = withBasePath(rawSrc);
  const cleanAlt = alt || "AI Infra 架构图解";

  const openZoom = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.showModal();
    }
  }, []);

  const closeZoom = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCancel = (e: Event) => {
      e.preventDefault();
      closeZoom();
    };
    dialog.addEventListener("cancel", onCancel);
    return () => dialog.removeEventListener("cancel", onCancel);
  }, [closeZoom, mounted]);

  if (!resolvedSrc) return null;

  return (
    <>
      {/* Use phrasing elements (span/button) so Markdown <p>![img]</p> never causes invalid HTML hydration mismatch */}
      <span className="my-7 block overflow-hidden rounded-2xl border border-hairline bg-surface">
        <button
          type="button"
          onClick={openZoom}
          aria-label={`放大查看图片：${cleanAlt}`}
          className="group relative block w-full cursor-zoom-in bg-white p-3 sm:p-4 text-left"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedSrc}
            alt={cleanAlt}
            loading="lazy"
            className="mx-auto max-h-[520px] w-auto rounded-lg object-contain transition-transform duration-300 group-hover:scale-[1.01]"
          />
          <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg border border-black/10 bg-white/90 px-2 py-1 font-mono text-[10px] text-neutral-700 opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100">
            <Maximize2 className="h-3 w-3" />
            点击放大
          </span>
        </button>
        {cleanAlt && !cleanAlt.startsWith("image-") && (
          <span className="block border-t border-hairline bg-recessed/60 px-4 py-2 text-center font-mono text-[11px] text-ink-muted">
            {cleanAlt}
          </span>
        )}
      </span>

      {mounted &&
        createPortal(
          <dialog
            ref={dialogRef}
            aria-label={cleanAlt}
            onClick={(e) => {
              if (e.target === dialogRef.current) closeZoom();
            }}
            className="img-lightbox-dialog"
          >
            <div className="relative flex flex-col bg-surface">
              <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
                <span className="truncate font-mono text-xs text-ink-secondary">{cleanAlt}</span>
                <button
                  type="button"
                  onClick={closeZoom}
                  aria-label="关闭大图"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-recessed text-ink-secondary hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="max-h-[80vh] overflow-auto bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={resolvedSrc} alt={cleanAlt} className="mx-auto max-w-full h-auto" />
              </div>
            </div>
          </dialog>,
          document.body
        )}
    </>
  );
}
