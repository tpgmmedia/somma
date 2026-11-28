"use client";

import { useEffect, useState } from "react";

const UNITS = [
  ["Days", 86400],
  ["Hours", 3600],
  ["Minutes", 60],
  ["Seconds", 1],
] as const;

/** Live countdown to an event; each digit change rolls in. */
export function Countdown({ startsAt, endsAt }: { startsAt: string; endsAt?: string | null }) {
  const start = new Date(startsAt).getTime();
  const end = endsAt ? new Date(endsAt).getTime() : start + 2 * 3600 * 1000;
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (now === null) return <div className="countdown" aria-hidden="true" style={{ visibility: "hidden" }} />;
  if (now >= end) return <div className="countdown-state">This event has ended</div>;
  if (now >= start) return <div className="countdown-state live"><i /> Happening now</div>;

  let left = Math.floor((start - now) / 1000);
  const parts = UNITS.map(([label, size]) => {
    const v = Math.floor(left / size);
    left -= v * size;
    return { label, v };
  });

  return (
    <div className="countdown" role="timer" aria-label={`Starts in ${parts[0].v} days, ${parts[1].v} hours and ${parts[2].v} minutes`}>
      {parts.map((p) => (
        <div className="cd-unit" key={p.label}>
          <b key={p.v}>{String(p.v).padStart(2, "0")}</b>
          <span>{p.label}</span>
        </div>
      ))}
    </div>
  );
}
