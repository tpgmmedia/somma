"use client";

import { useState } from "react";

/** Copies the absolute URL of a site path, e.g. /events/my-event. */
export function CopyLink({ path, label = "Copy link", compact = false }: { path: string; label?: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = new URL(path, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this link", url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={`inline-flex items-center gap-2 rounded-full border font-medium transition-colors ${
        copied ? "border-ok/50 text-ok" : "border-line-2 hover:border-fg"
      } ${compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"}`}
    >
      <span className="ico" style={{ fontSize: compact ? 16 : 18 }} aria-hidden="true">{copied ? "check" : "link"}</span>
      {copied ? "Copied" : label}
    </button>
  );
}
