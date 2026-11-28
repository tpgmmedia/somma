"use client";

import { useEffect, useState } from "react";

/** Copy link + one-tap sharing. `path` is site-relative, e.g. /events/school-of-apologetics-2027. */
export function ShareButtons({ path, title }: { path: string; title: string }) {
  const [url, setUrl] = useState(path);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setUrl(new URL(path, window.location.origin).toString());
    setCanShare(typeof navigator.share === "function");
  }, [path]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  };
  const text = encodeURIComponent(title);
  const u = encodeURIComponent(url);

  return (
    <div className="share">
      <button type="button" className="share-copy" onClick={copy}>
        <span className="ico" aria-hidden="true">{copied ? "check" : "content_copy"}</span>
        {copied ? "Link copied" : "Copy link"}
      </button>
      <a href={`https://wa.me/?text=${text}%20${u}`} target="_blank" rel="noopener" className="share-chip">WhatsApp</a>
      <a href={`https://twitter.com/intent/tweet?text=${text}&url=${u}`} target="_blank" rel="noopener" className="share-chip">X</a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener" className="share-chip">Facebook</a>
      <a href={`mailto:?subject=${text}&body=${u}`} className="share-chip">Email</a>
      {canShare && (
        <button type="button" className="share-chip" onClick={() => navigator.share({ title, url }).catch(() => {})}>
          More…
        </button>
      )}
    </div>
  );
}
