/**
 * "Mission briefing" illustrations for the How the academy trains section.
 * Original line art in the site palette, drawn as top-down tactical diagrams:
 * people are seen from above (shoulders + head), facing the way they look.
 * Decorative only (aria-hidden); motion is CSS and stops for reduced-motion users.
 */

type Tone = "squad" | "lead" | "gold";

/** One person seen from above. Forward is "up" before rotation. */
function Person({ x, y, rot = 0, tone = "squad", book = false }: { x: number; y: number; rot?: number; tone?: Tone; book?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} className={`ill-p ill-${tone}`}>
      {book && (
        <g className="ill-book">
          <path d="M-7.5 -21 h6.8 v8.5 h-6.8 z M0.7 -21 h6.8 v8.5 h-6.8 z" />
        </g>
      )}
      <ellipse className="ill-body" rx="11" ry="6.5" />
      <circle className="ill-head" r="5" cy="-0.5" />
    </g>
  );
}

const Corners = ({ w, h, inset = 6, len = 16 }: { w: number; h: number; inset?: number; len?: number }) => (
  <path
    className="ill-frame"
    d={[
      `M${inset} ${inset + len} V${inset} H${inset + len}`,
      `M${w - inset - len} ${inset} H${w - inset} V${inset + len}`,
      `M${w - inset} ${h - inset - len} V${h - inset} H${w - inset - len}`,
      `M${inset + len} ${h - inset} H${inset} V${h - inset - len}`,
    ].join(" ")}
  />
);

const Grid = ({ w, h, step = 20 }: { w: number; h: number; step?: number }) => (
  <g className="ill-grid">
    {Array.from({ length: Math.floor(w / step) - 1 }, (_, i) => (
      <line key={`v${i}`} x1={(i + 1) * step} y1={0} x2={(i + 1) * step} y2={h} />
    ))}
    {Array.from({ length: Math.floor(h / step) - 1 }, (_, i) => (
      <line key={`h${i}`} x1={0} y1={(i + 1) * step} x2={w} y2={(i + 1) * step} />
    ))}
  </g>
);

/** Classes: the teacher briefs the squad, who sit in rows with open Bibles. */
export function BriefingIllustration() {
  const W = 400, H = 270;
  const cols = [88, 144, 200, 256, 312];
  const rows = [138, 184, 230];
  return (
    <svg className="ill ill-briefing" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <Grid w={W} h={H} />
      <Corners w={W} h={H} />
      <text className="ill-label" x="16" y="26">BRIEFING · CLASS 01</text>
      <text className="ill-label" x={W - 16} y="26" textAnchor="end">SQUAD A · 15</text>
      {/* teaching board */}
      <rect className="ill-board" x="146" y="40" width="108" height="6" rx="2" />
      {/* teacher, facing the squad, behind a lectern */}
      <Person x={200} y={64} rot={180} tone="lead" />
      <rect className="ill-lectern" x="186" y="78" width="28" height="9" rx="2" />
      {/* the word going out */}
      <g className="ill-waves">
        <path className="ill-wave w1" d="M168 98 Q200 116 232 98" />
        <path className="ill-wave w2" d="M150 106 Q200 132 250 106" />
        <path className="ill-wave w3" d="M132 114 Q200 148 268 114" />
      </g>
      {rows.map((y, r) =>
        cols.map((x, c) => <Person key={`${r}-${c}`} x={x} y={y} book tone={r === 1 && c === 3 ? "gold" : "squad"} />),
      )}
      {/* marker on one trainee */}
      <g className="ill-mark" transform="translate(256 184)">
        <circle r="17" />
        <path d="M-23 0 h6 M17 0 h6 M0 -23 v6 M0 17 v6" />
      </g>
    </svg>
  );
}

/** Tests: hits grouped on target. Drawn for the cream card. */
export function TargetIllustration() {
  return (
    <svg className="ill ill-target" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
      <circle className="ill-t-spin" cx="80" cy="80" r="74" />
      <g className="ill-t-ring">
        <circle cx="80" cy="80" r="58" />
        <circle cx="80" cy="80" r="40" />
        <circle cx="80" cy="80" r="22" />
        <path d="M80 2 v26 M80 132 v26 M2 80 h26 M132 80 h26" />
      </g>
      <circle className="ill-t-hit" cx="80" cy="80" r="5.5" />
      <circle className="ill-t-hit" cx="88" cy="72" r="4" />
      <circle className="ill-t-hit" cx="73" cy="86" r="4" />
      <circle className="ill-t-hit soft" cx="101" cy="94" r="3.5" />
      <circle className="ill-t-ping" cx="80" cy="80" r="10" />
    </svg>
  );
}

/** Practical project: the squad's route across the map to the mission field. */
export function RouteIllustration() {
  const route = "M26 150 C70 150 72 108 112 104 S168 120 190 86 S226 40 270 36";
  return (
    <svg className="ill ill-route-map" viewBox="0 0 300 180" aria-hidden="true" focusable="false">
      <Corners w={300} h={180} inset={4} len={12} />
      <path className="ill-route-base" d={route} />
      <path className="ill-route" d={route} pathLength={100} />
      {[
        [112, 104, "CP1"],
        [190, 86, "CP2"],
      ].map(([x, y, t]) => (
        <g key={t as string}>
          <circle className="ill-wp" cx={x as number} cy={y as number} r="5" />
          <text className="ill-label" x={(x as number) + 9} y={(y as number) + 16}>{t}</text>
        </g>
      ))}
      {/* destination: the mission field */}
      <g transform="translate(270 36)">
        <circle className="ill-pulse" r="12" />
        <circle className="ill-dest" r="9" />
        <path className="ill-cross" d="M0 -5.5 v11 M-3.8 -2 h7.6" />
      </g>
      {/* squad moving out in formation */}
      <Person x={46} y={150} rot={90} tone="lead" />
      <Person x={24} y={135} rot={90} />
      <Person x={24} y={165} rot={90} />
      <text className="ill-label" x="12" y="118">SQUAD</text>
    </svg>
  );
}

/** Group work: the squad in a huddle around an open Bible. */
export function HuddleIllustration() {
  const cx = 130, cy = 84, R = 50, n = 8;
  const people = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = cx + R * Math.cos(t);
    const y = cy + R * Math.sin(t);
    const facing = (Math.atan2(cy - y, cx - x) * 180) / Math.PI + 90;
    return { x, y, rot: facing, tone: (i === 0 ? "lead" : "squad") as Tone };
  });
  return (
    <svg className="ill ill-huddle" viewBox="0 0 260 168" aria-hidden="true" focusable="false">
      <Corners w={260} h={168} inset={4} len={12} />
      <circle className="ill-unity" cx={cx} cy={cy} r={R + 18} />
      <circle className="ill-ring-in" cx={cx} cy={cy} r={R - 18} />
      {/* open Bible in the middle */}
      <g transform={`translate(${cx} ${cy})`} className="ill-bible">
        <path d="M-15 -10 Q-7 -13 0 -9 V11 Q-7 7 -15 10 Z M15 -10 Q7 -13 0 -9 V11 Q7 7 15 10 Z" />
        <path className="ill-bible-cross" d="M-7.5 -4 v9 M-10.5 -1 h6" />
      </g>
      {people.map((p, i) => (
        <Person key={i} x={p.x} y={p.y} rot={p.rot} tone={p.tone} />
      ))}
      <text className="ill-label" x="12" y="22">HUDDLE</text>
      <text className="ill-label" x="248" y="160" textAnchor="end">ONE MISSION</text>
    </svg>
  );
}
