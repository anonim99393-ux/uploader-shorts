// "Gimana Roket Dibangun?" in the Retro Space Poster world (screen-printed 1960s/70s travel poster).
// No presenter: Raka (orange hoodie) stands bottom-left on the ground line and builds/points; the stage is x > 330.
// Zones (1080x1920): headline y 300-700 (left), stage y 560-1240 (ground GY), caption label y ~1292, UI below ~1440.
import React from "react";
import { interpolate } from "remotion";
import { clamp, ease, easeIn, easeInOut, lerp, popS, progS, voLevel } from "../lib";
import { Badge, BLACK, COND, CREAM, HANDLE, Ink, MUSTARD, NAVY, ORANGE, PosterDefs, TEAL, ht } from "./kit";
import { Booster, Flame, SnapBurst, Smoke, Tower } from "./rocket";
import { Burst } from "./widgets";
import { E, S, T } from "./times";
import { isEmph, type Chunk } from "../captions";

type P = { t: number; fr: number };
const GY = 1240;
const SKIN = "#e9b48a";
const vis = (t: number, a: number, b: number) => (t < a || t >= b ? 0 : Math.min(a <= 0 ? 1 : progS(t, a, 0.2), 1 - progS(t, b - 0.2, 0.2)));
const G: React.FC<{ o: number; children: React.ReactNode }> = ({ o, children }) => (o <= 0.001 ? null : <g opacity={o}>{children}</g>);
const k1 = (k: number) => Math.min(1, k);
const B = (i: number) => (i === 1 ? 0 : S(i) - 0.25); // beat start
const BE = (i: number) => (i === 11 ? 999 : S(i + 1) - 0.25);
const pk = (t: number, at: number) => (at <= 0 ? 1 : t < at ? 0 : popS(t, at, 12));

// ---------------- backgrounds ----------------
const sunStripes = (cx: number, cy: number, r: number) =>
  [0.25, 0.42, 0.56, 0.68, 0.78].map((p, i) => <rect key={i} x={cx - r} y={cy + r * (p * 2 - 1)} width={r * 2} height={5 + i * 3} fill={CREAM} />);
const Landscape: React.FC = () => {
  const h = GY, [sx, sy, sr] = [860, 1010, 165];
  const hills = `M-200 ${h} L-60 ${h - 140} L120 ${h - 60} L300 ${h - 190} L520 ${h - 50} L720 ${h - 160} L940 ${h - 40} L1150 ${h - 180} L1300 ${h} Z`;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill={CREAM} />
      <rect x={0} y={h - 540} width={1080} height={190} fill={ht("mustard-m")} opacity={0.35} />
      <rect x={0} y={h - 350} width={1080} height={210} fill={ht("mustard-l")} opacity={0.45} />
      <rect x={0} y={h - 140} width={1080} height={140} fill={ht("orange-m")} opacity={0.45} />
      <clipPath id="sunclip"><circle cx={sx} cy={sy} r={sr} /></clipPath>
      <circle cx={sx + 8} cy={sy + 6} r={sr} fill={MUSTARD} />
      <circle cx={sx} cy={sy} r={sr} fill={ORANGE} />
      <g clipPath="url(#sunclip)">{sunStripes(sx, sy, sr)}</g>
      <g filter="url(#misreg)">
        <path d={hills} fill={TEAL} />
        <path d={hills} fill={ht("navy-s")} opacity={0.6} />
      </g>
      <path d={`M-200 ${h + 6} Q200 ${h - 30} 560 ${h + 4} T1300 ${h - 10} V1920 H-200 Z`} fill={NAVY} />
      <rect x={0} y={h + 60} width={1080} height={1920} fill={ht("teal-s")} opacity={0.5} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={60 + i * 150} y={h + 330} width={90} height={12} fill={MUSTARD} opacity={0.8} />)}
    </g>
  );
};
const Night: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill={CREAM} />
    <circle cx={720} cy={900} r={360} fill={ht("mustard-m")} opacity={0.5} />
    {Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2;
      return <path key={i} d={`M720 900 L${720 + Math.cos(a) * 360} ${900 + Math.sin(a) * 360} L${720 + Math.cos(a + 0.12) * 360} ${900 + Math.sin(a + 0.12) * 360} Z`} fill={ORANGE} opacity={0.3} />;
    })}
    <rect x={0} y={GY} width={1080} height={720} fill={NAVY} />
    <rect x={0} y={GY + 60} width={1080} height={720} fill={ht("teal-s")} opacity={0.5} />
    <rect x={0} y={GY - 8} width={1080} height={10} fill={ORANGE} />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={60 + i * 150} y={GY + 330} width={90} height={12} fill={MUSTARD} opacity={0.8} />)}
  </g>
);
export const BackR: React.FC<P> = ({ t }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
    <PosterDefs />
    <Landscape />
    {t >= B(10) && <g opacity={progS(t, B(10), 0.35)}><Night /></g>}
  </svg>
);

// ---------------- shared pieces ----------------
type HL = { text: string; size: number; fill?: string; ghost?: string; at?: number; w?: number };
// Headline block: left-aligned poster lines, each pops in at `at` (default: beat start).
const Head: React.FC<{ t: number; a: number; b: number; lines: HL[]; y0?: number; gap?: number }> = ({ t, a, b, lines, y0 = 410, gap = 18 }) => {
  const o = vis(t, a, b);
  if (o <= 0) return null;
  let y = y0 - lines[0].size;
  return (
    <g opacity={o}>
      {lines.map((l, i) => {
        y += l.size + (i ? gap : 0);
        const k = pk(t, l.at ?? a);
        if (k <= 0) return null;
        const w = l.w ?? Math.min(960, l.text.length * l.size * 0.43);
        return (
          <g key={i} opacity={k1(k * 2)} transform={`translate(56 ${y}) scale(${lerp(0.82, 1, k1(k))}) translate(-56 ${-y})`}>
            <Ink x={56} y={y} size={l.size} width={w} anchor="start" fill={l.fill ?? NAVY} ghost={l.ghost ?? ORANGE}>{l.text}</Ink>
          </g>
        );
      })}
    </g>
  );
};
const Slap: React.FC<{ x: number; y: number; k: number; text: string; w: number; size?: number; rot?: number; bg?: string }> = ({ x, y, k, text, w, size = 56, rot = -8, bg = ORANGE }) =>
  k <= 0 ? null : (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${1.6 - 0.6 * Math.min(1.05, k)})`} opacity={Math.min(1, k * 2)}>
      <rect x={-w / 2 + 7} y={-40} width={w} height={92} rx={10} fill={NAVY} />
      <rect x={-w / 2} y={-46} width={w} height={92} rx={10} fill={bg} stroke={NAVY} strokeWidth={5} />
      <rect x={-w / 2 + 9} y={-37} width={w - 18} height={74} rx={6} fill="none" stroke={CREAM} strokeWidth={3} />
      <text x={0} y={size * 0.36 - 2} textAnchor="middle" fontFamily={COND} fontSize={size} letterSpacing={2} fill={CREAM}>{text}</text>
    </g>
  );
const Chip: React.FC<{ x: number; y: number; w: number; k: number; head: string; lines: string[]; size?: number }> = ({ x, y, w, k, head, lines, size = 44 }) => {
  if (k <= 0) return null;
  const h = 64 + lines.length * (size + 8);
  return (
    <g opacity={k1(k * 2)} transform={`translate(${x} ${y + (1 - k1(k)) * 24})`}>
      <rect x={0} y={0} width={w} height={h} rx={12} fill={ORANGE} transform="translate(6 7)" />
      <rect x={0} y={0} width={w} height={h} rx={12} fill={NAVY} />
      <text x={20} y={46} fontFamily={COND} fontSize={34} letterSpacing={2} fill={MUSTARD}>{head}</text>
      {lines.map((l, i) => <text key={i} x={20} y={46 + (i + 1) * (size + 8)} fontFamily={COND} fontSize={size} letterSpacing={1} fill={CREAM}>{l}</text>)}
    </g>
  );
};

// ---------------- Raka (poster style: flat inks, navy key line, teal mis-registration) ----------------
type Pose = [number, number, number, number]; // left shoulder, left elbow, right shoulder, right elbow (deg; 0 = down, 90 = toward +x, 180 = up)
const POSES: Record<string, Pose> = {
  down: [-8, -6, 8, 6], point: [-10, -8, 125, 15], wow: [-150, -35, 150, 35], shrug: [-55, -70, 55, 70],
  cheer: [-165, -5, 165, 5], wave: [-10, -8, 145, 40],
};
const POSE_AT: [number, string][] = [
  [0, "wow"], [B(2), "point"], [T.masalah + 0.4, "shrug"], [B(4), "point"], [B(6), "cheer"], [B(7), "point"],
  [T.mahal, "shrug"], [T.pulang, "point"], [T.jepret, "cheer"], [B(10), "point"], [T.like, "wave"],
];
const poseAt = (t: number): Pose => {
  let i = 0; while (i + 1 < POSE_AT.length && POSE_AT[i + 1][0] <= t) i++;
  const cur = POSES[POSE_AT[i][1]], prev = POSES[POSE_AT[Math.max(0, i - 1)][1]];
  const k = i === 0 ? 1 : progS(t, POSE_AT[i][0], 0.35, easeInOut);
  return cur.map((v, j) => lerp(prev[j], v, k)) as Pose;
};
const dir = (a: number, l: number) => [Math.sin((a * Math.PI) / 180) * l, Math.cos((a * Math.PI) / 180) * l];
const Arm: React.FC<{ sx: number; sy: number; a1: number; a2: number }> = ({ sx, sy, a1, a2 }) => {
  const [ex, ey] = dir(a1, 84), [hx, hy] = dir(a1 + a2, 78);
  const d = `M${sx} ${sy} L${sx + ex} ${sy + ey} L${sx + ex + hx} ${sy + ey + hy}`;
  return (
    <g>
      <path d={d} stroke={NAVY} strokeWidth={38} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={d} stroke={ORANGE} strokeWidth={29} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx={sx + ex + hx} cy={sy + ey + hy} r={16} fill={SKIN} stroke={NAVY} strokeWidth={4} />
    </g>
  );
};
const Raka: React.FC<{ t: number; fr: number; x: number; y: number; s?: number }> = ({ t, fr, x, y, s = 1 }) => {
  const [l1, l2, r1, r2] = poseAt(t);
  const wave = t >= T.like ? Math.sin(t * 9) * 18 : 0;
  const m = voLevel(fr);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} filter="url(#misreg-t)">
      {/* legs + shoes */}
      <rect x={-40} y={-150} width={34} height={140} rx={8} fill={NAVY} />
      <rect x={6} y={-150} width={34} height={140} rx={8} fill={NAVY} />
      <rect x={-36} y={-150} width={14} height={130} fill={ht("teal-m")} />
      <path d="M-46 -14 h44 a12 12 0 0 1 0 24 h-50 z" fill={CREAM} stroke={NAVY} strokeWidth={4} />
      <path d="M4 -14 h44 a14 12 0 0 1 4 24 h-50 z" fill={CREAM} stroke={NAVY} strokeWidth={4} />
      {/* back arm */}
      <Arm sx={-52} sy={-282} a1={l1} a2={l2} />
      {/* hoodie body */}
      <path d="M-72 -150 L-66 -270 Q-60 -306 -24 -310 L24 -310 Q60 -306 66 -270 L72 -150 Q0 -138 -72 -150 Z" fill={ORANGE} stroke={NAVY} strokeWidth={5} />
      <path d="M12 -306 L24 -310 Q60 -306 66 -270 L72 -150 Q40 -144 12 -144 Z" fill={ht("orange-l")} opacity={0.9} />
      <path d="M-40 -150 L-40 -172 Q-40 -196 -10 -196 L30 -196 Q44 -196 44 -172 L44 -150" fill="none" stroke={NAVY} strokeWidth={4} />
      <line x1={-14} y1={-300} x2={-18} y2={-246} stroke={CREAM} strokeWidth={5} strokeLinecap="round" />
      <line x1={14} y1={-300} x2={18} y2={-250} stroke={CREAM} strokeWidth={5} strokeLinecap="round" />
      {/* hood + head */}
      <path d="M-62 -312 Q-74 -420 0 -432 Q74 -420 62 -312 Z" fill={ORANGE} stroke={NAVY} strokeWidth={5} />
      <circle cx={6} cy={-368} r={52} fill={SKIN} stroke={NAVY} strokeWidth={5} />
      <path d="M-44 -380 Q-40 -428 8 -424 Q52 -422 58 -384 Q30 -404 -6 -398 Q-30 -396 -44 -380 Z" fill={NAVY} />
      <circle cx={20} cy={-370} r={6} fill={NAVY} />
      <circle cx={44} cy={-370} r={6} fill={NAVY} />
      <circle cx={2} cy={-350} r={9} fill={ORANGE} opacity={0.45} />
      <ellipse cx={34} cy={-342} rx={11} ry={3 + 9 * m} fill={NAVY} />
      {/* front arm */}
      <Arm sx={52} sy={-282} a1={r1} a2={r2 + wave} />
    </g>
  );
};

// ---------------- props ----------------
// Fire arrow (abad ke-13): shaft along +x, origin at the centre; tube k / rope k.
const FireArrow: React.FC<{ tube: number; rope: number; spark?: number; fr: number }> = ({ tube, rope, spark = 0, fr }) => (
  <g filter="url(#misreg)">
    <line x1={-250} y1={0} x2={240} y2={0} stroke={NAVY} strokeWidth={14} strokeLinecap="round" />
    <line x1={-250} y1={0} x2={240} y2={0} stroke={MUSTARD} strokeWidth={7} strokeLinecap="round" />
    <path d="M232 -20 L292 0 L232 20 Z" fill={NAVY} />
    <path d="M-250 0 L-290 -30 L-230 -30 L-200 0 Z" fill={ORANGE} stroke={NAVY} strokeWidth={4} />
    <path d="M-250 0 L-290 30 L-230 30 L-200 0 Z" fill={TEAL} stroke={NAVY} strokeWidth={4} />
    {tube > 0 && (
      <g opacity={k1(tube * 2)} transform={`translate(0 ${(1 - k1(tube)) * -40})`}>
        <rect x={60} y={-46} width={120} height={40} rx={6} fill={ORANGE} stroke={NAVY} strokeWidth={5} />
        <rect x={64} y={-42} width={50} height={32} fill={ht("navy-s")} />
        <path d="M60 -26 Q30 -26 20 -50" stroke={NAVY} strokeWidth={4} fill="none" />
        {spark > 0 && <g transform="translate(56 -26) rotate(90)"><Flame len={60 + 30 * Math.sin(fr)} w={36} fr={fr} /></g>}
      </g>
    )}
    {rope > 0 && [84, 156].map((x, i) => <rect key={x} x={x} y={-50} width={10} height={54 * k1(rope * 1.5 - i * 0.3)} fill={CREAM} stroke={NAVY} strokeWidth={3} />)}
  </g>
);
const Rack: React.FC = () => (
  <g>
    <line x1={-90} y1={0} x2={60} y2={-200} stroke={NAVY} strokeWidth={14} strokeLinecap="round" />
    <line x1={90} y1={0} x2={-40} y2={-200} stroke={NAVY} strokeWidth={14} strokeLinecap="round" />
    <line x1={-90} y1={0} x2={60} y2={-200} stroke={MUSTARD} strokeWidth={6} />
    <line x1={90} y1={0} x2={-40} y2={-200} stroke={MUSTARD} strokeWidth={6} />
  </g>
);
// Goddard 1926: motor on top, thin feed pipes down to the tanks and a cone shield. Origin = bottom centre.
const Goddard: React.FC<{ flame: number; fr: number }> = ({ flame, fr }) => (
  <g filter="url(#misreg-t)">
    <line x1={-26} y1={-40} x2={-12} y2={-250} stroke={NAVY} strokeWidth={6} />
    <line x1={26} y1={-40} x2={12} y2={-250} stroke={NAVY} strokeWidth={6} />
    <rect x={-30} y={-96} width={26} height={56} rx={6} fill={TEAL} stroke={NAVY} strokeWidth={4} />
    <rect x={4} y={-96} width={26} height={56} rx={6} fill={ORANGE} stroke={NAVY} strokeWidth={4} />
    <path d="M-34 -40 L0 0 L34 -40 Z" fill={CREAM} stroke={NAVY} strokeWidth={4} />
    <g transform="translate(0 -258)"><Flame len={flame} w={30} fr={fr} /></g>
    <rect x={-16} y={-300} width={32} height={44} rx={6} fill={CREAM} stroke={NAVY} strokeWidth={4} />
    <path d="M-10 -258 L-14 -248 L14 -248 L10 -258 Z" fill={NAVY} />
  </g>
);
// A generic stacked rocket. Origin = bottom centre of stage 1. drop1 = stage 1 separated offset.
const STAGES = [{ h: 230, c: CREAM }, { h: 160, c: CREAM }, { h: 110, c: CREAM }];
const Stacked: React.FC<{ fr: number; flame: number; sep: number; label: number }> = ({ fr, flame, sep, label }) => {
  const w = 96;
  let y = 0;
  const parts = STAGES.map((s, i) => { const y0 = y; y -= s.h; return { ...s, y0, i }; });
  return (
    <g>
      {parts.map((p) => {
        const off = p.i === 0 ? sep : 0;
        const rot = p.i === 0 ? sep * 0.08 : 0;
        const o = p.i === 0 ? 1 - Math.min(1, sep / 700) : 1;
        if (o <= 0) return null;
        return (
          <g key={p.i} opacity={o} transform={`translate(${p.i === 0 ? -sep * 0.15 : 0} ${off}) rotate(${rot} 0 ${p.y0 - p.h / 2})`} filter="url(#misreg-t)">
            {p.i === 0 && <g transform="translate(0 6)"><Flame len={sep > 0 ? 0 : flame} w={84} fr={fr} /></g>}
            {p.i === 1 && sep > 0 && <g transform={`translate(0 ${p.y0 + 6})`}><Flame len={flame * 0.8} w={70} fr={fr} /></g>}
            <rect x={-w / 2} y={p.y0 - p.h} width={w} height={p.h} fill={p.c} stroke={NAVY} strokeWidth={5} />
            <rect x={w / 2 - 32} y={p.y0 - p.h + 3} width={29} height={p.h - 6} fill={ht("teal-s")} />
            <rect x={-w / 2 + 3} y={p.y0 - 28} width={w - 6} height={14} fill={[ORANGE, TEAL, MUSTARD][p.i]} />
            {label > 0 && <Ink x={-6} y={p.y0 - p.h / 2 + 22} size={56} fill={NAVY} opacity={k1(label * 2)}>{String(p.i + 1)}</Ink>}
            {p.i === 0 && <path d={`M${-w / 2} -60 L${-w / 2 - 26} 0 L${-w / 2} 0 Z M${w / 2} -60 L${w / 2 + 26} 0 L${w / 2} 0 Z`} fill={ORANGE} stroke={NAVY} strokeWidth={4} />}
          </g>
        );
      })}
      <path d={`M${-w / 2} ${y} C${-w / 2} ${y - 70} ${-12} ${y - 110} 0 ${y - 116} C12 ${y - 110} ${w / 2} ${y - 70} ${w / 2} ${y} Z`} fill={ORANGE} stroke={NAVY} strokeWidth={5} filter="url(#misreg-t)" />
    </g>
  );
};
// Saturn V: tall white stack with black roll pattern. Origin bottom centre; height ~820 incl. escape tower.
const Saturn: React.FC<{ drop: number }> = ({ drop }) => {
  const w = 84;
  const st = [{ y: 0, h: 330 }, { y: -330, h: 200 }, { y: -530, h: 120 }];
  return (
    <g filter="url(#misreg)">
      {st.map((s, i) => {
        const off = i === 0 ? drop * 900 : 0, o = i === 0 ? 1 - Math.min(1, drop * 1.3) : 1;
        if (o <= 0) return null;
        return (
          <g key={i} opacity={o} transform={`translate(${i === 0 ? -drop * 120 : 0} ${off}) rotate(${i === 0 ? drop * 40 : 0} 0 ${s.y - s.h / 2})`}>
            <rect x={-w / 2} y={s.y - s.h} width={w} height={s.h} fill={CREAM} stroke={NAVY} strokeWidth={5} />
            <rect x={-w / 2} y={s.y - s.h} width={w / 2} height={s.h * 0.16} fill={NAVY} />
            <rect x={0} y={s.y - s.h * 0.55} width={w / 2} height={s.h * 0.14} fill={NAVY} />
            <rect x={w / 2 - 22} y={s.y - s.h + 3} width={19} height={s.h - 6} fill={ht("navy-s")} />
            <rect x={-w / 2} y={s.y - 12} width={w} height={12} fill={NAVY} />
            {i === 0 && <path d={`M${-w / 2} -70 L${-w / 2 - 30} 0 L${-w / 2} 0 Z M${w / 2} -70 L${w / 2 + 30} 0 L${w / 2} 0 Z`} fill={NAVY} />}
          </g>
        );
      })}
      <path d={`M${-w / 2} -650 L${-w / 2 + 14} -700 L${w / 2 - 14} -700 L${w / 2} -650 Z`} fill={CREAM} stroke={NAVY} strokeWidth={5} />
      <path d={`M-20 -700 L0 -770 L20 -700 Z`} fill={ORANGE} stroke={NAVY} strokeWidth={4} />
      <line x1={0} y1={-770} x2={0} y2={-830} stroke={NAVY} strokeWidth={6} />
      <text x={-4} y={-140} transform="rotate(-90 -4 -140)" textAnchor="middle" fontFamily={COND} fontSize={30} letterSpacing={4} fill={NAVY}>SATURN V</text>
    </g>
  );
};
const Moon: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <g filter="url(#misreg)">
    <circle cx={x} cy={y} r={r} fill={CREAM} stroke={NAVY} strokeWidth={5} />
    <circle cx={x} cy={y} r={r} fill={ht("navy-s")} opacity={0.5} />
    <circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.22} fill={MUSTARD} stroke={NAVY} strokeWidth={3} />
    <circle cx={x + r * 0.35} cy={y + r * 0.3} r={r * 0.15} fill={MUSTARD} stroke={NAVY} strokeWidth={3} />
  </g>
);
const Ruler: React.FC<{ x: number; y0: number; h: number; k: number; label: string; lk: number }> = ({ x, y0, h, k, label, lk }) => {
  const hh = h * k1(k);
  return (
    <g>
      <line x1={x} y1={y0} x2={x} y2={y0 - hh} stroke={NAVY} strokeWidth={6} />
      {Array.from({ length: 11 }, (_, i) => (i / 10) * h <= hh ? <line key={i} x1={x - (i % 5 ? 12 : 22)} y1={y0 - (i / 10) * h} x2={x} y2={y0 - (i / 10) * h} stroke={NAVY} strokeWidth={5} /> : null)}
      {lk > 0 && <g opacity={k1(lk * 2)}><Badge x={x - 6} y={y0 - h - 46} w={label.length * 24 + 50} text={label} k={k1(lk)} size={40} /></g>}
    </g>
  );
};
// Valve + two tanks + engine: liquid fuel is controllable.
const LiquidEngine: React.FC<{ fr: number; knob: number; flame: number }> = ({ fr, knob, flame }) => (
  <g filter="url(#misreg-t)">
    <rect x={-150} y={-260} width={130} height={250} rx={40} fill={TEAL} stroke={NAVY} strokeWidth={6} />
    <rect x={20} y={-260} width={130} height={250} rx={40} fill={ORANGE} stroke={NAVY} strokeWidth={6} />
    <rect x={-150} y={-120} width={130} height={110} rx={30} fill={ht("navy-s")} opacity={0.6} />
    <rect x={20} y={-120} width={130} height={110} rx={30} fill={ht("navy-s")} opacity={0.6} />
    <text x={-85} y={-170} textAnchor="middle" fontFamily={COND} fontSize={34} fill={CREAM}>BAHAN</text>
    <text x={-85} y={-130} textAnchor="middle" fontFamily={COND} fontSize={34} fill={CREAM}>BAKAR</text>
    <text x={85} y={-170} textAnchor="middle" fontFamily={COND} fontSize={34} fill={CREAM}>OKSIGEN</text>
    <text x={85} y={-130} textAnchor="middle" fontFamily={COND} fontSize={34} fill={CREAM}>CAIR</text>
    <path d="M-85 -10 L-85 40 L-14 40 M85 -10 L85 40 L14 40" stroke={NAVY} strokeWidth={12} fill="none" />
    <circle cx={0} cy={40} r={30} fill={MUSTARD} stroke={NAVY} strokeWidth={6} />
    <g transform={`translate(0 40) rotate(${knob})`}><rect x={-6} y={-46} width={12} height={40} rx={4} fill={NAVY} /></g>
    <path d="M-16 70 L-46 150 L46 150 L16 70 Z" fill={CREAM} stroke={NAVY} strokeWidth={6} />
    <rect x={-10} y={66} width={20} height={10} fill={NAVY} />
    <g transform="translate(0 152)"><Flame len={flame} w={80} fr={fr} /></g>
  </g>
);
// End-card icons (drawn, no emoji font): thumbs up, speech bubble, share arrow, bell.
const Icon: React.FC<{ kind: string }> = ({ kind }) => {
  const st = { stroke: NAVY, strokeWidth: 7, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (kind === "like") return <g><rect x={-62} y={-10} width={30} height={66} rx={6} fill={TEAL} {...st} /><path d="M-26 52 L-26 -8 L2 -60 Q16 -66 18 -48 L10 -14 L50 -14 Q66 -12 62 6 L52 46 Q48 56 36 56 Z" fill={ORANGE} {...st} /></g>;
  if (kind === "comment") return <g><path d="M-60 -50 H60 Q72 -50 72 -38 V22 Q72 34 60 34 H-10 L-40 60 L-36 34 H-60 Q-72 34 -72 22 V-38 Q-72 -50 -60 -50 Z" fill={TEAL} {...st} />{[-30, 0, 30].map((x) => <circle key={x} cx={x} cy={-8} r={8} fill={CREAM} />)}</g>;
  if (kind === "share") return <g><path d="M-60 50 Q-60 -20 20 -20 L20 -52 L72 0 L20 52 L20 20 Q-30 16 -60 50 Z" fill={MUSTARD} {...st} /></g>;
  return <g><path d="M-48 30 Q-40 22 -40 -6 Q-40 -54 0 -56 Q40 -54 40 -6 Q40 22 48 30 Z" fill={ORANGE} {...st} /><circle cx={0} cy={44} r={12} fill={ORANGE} {...st} /><rect x={-56} y={26} width={112} height={12} rx={6} fill={NAVY} /></g>;
};
const EndTile: React.FC<{ x: number; y: number; k: number; kind: string; label: string }> = ({ x, y, k, kind, label }) =>
  k <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${lerp(0.6, 1, k1(k))}) rotate(${(1 - k1(k)) * -10})`} opacity={k1(k * 2)}>
      <rect x={-112 + 9} y={-112 + 10} width={224} height={224} rx={26} fill={NAVY} />
      <rect x={-112} y={-112} width={224} height={224} rx={26} fill={CREAM} stroke={NAVY} strokeWidth={6} />
      <rect x={-100} y={-100} width={200} height={200} rx={18} fill="none" stroke={ORANGE} strokeWidth={3} />
      <g transform="translate(0 -18) scale(1.05)"><Icon kind={kind} /></g>
      <text x={0} y={88} textAnchor="middle" fontFamily={COND} fontSize={label.length > 7 ? 34 : 42} letterSpacing={2} fill={NAVY}>{label}</text>
    </g>
  );

// ---------------- the film ----------------
// tower positions: hook + lines 8-9
const TW = { x: 720, s: 0.8 };
const towerState = (t: number) => {
  if (t < B(2)) {
    const d = progS(t, 0, T.sumpit - 0.05, ease);
    return { y: lerp(-560, -50, d), flame: t < T.sumpit ? 120 : 0, arms: t < T.sumpit ? 0 : popS(t, T.sumpit, 9), snapAt: T.sumpit };
  }
  const a = progS(t, T.pulang - 0.3, T.pelan - T.pulang + 0.3, ease), b = progS(t, T.pelan, T.menara8 + 0.6 - T.pelan, easeInOut);
  const y = t < T.pelan ? lerp(-1600, -440, a) : lerp(-440, -50, b);
  const flame = t < T.nyala ? 0 : t < T.jepret ? 140 - 40 * b : 0;
  return { y, flame, arms: t < T.jepret ? 0 : popS(t, T.jepret, 9), snapAt: T.jepret };
};
const TowerShot: React.FC<{ t: number; fr: number }> = ({ t, fr }) => {
  const r = towerState(t);
  return (
    <g transform={`translate(${TW.x} ${GY}) scale(${TW.s})`}>
      <Tower low={r.arms} high={0} yLow={-340} yHigh={-580}>
        <g transform={`translate(115 ${r.y})`}><Booster fr={fr} flame={r.flame} /></g>
      </Tower>
      <g transform="translate(170 -340)"><SnapBurst k={progS(t, r.snapAt, 0.5, (x) => x)} r={90} label={t > B(9) ? "JEPRET!" : "KLAK!"} /></g>
    </g>
  );
};

export const FrontR: React.FC<P> = ({ t, fr }) => {
  // arrow flight (line 3): wobbly path, rotate along the tangent
  const PTS: [number, number][] = [[650, 1050], [780, 860], [620, 760], [880, 640], [790, 580], [960, 420], [870, 270], [1120, 40]];
  const fp = progS(t, T.masalah, T.melenceng + 1.0 - T.masalah, (x) => x) * (PTS.length - 1);
  const fi = Math.min(PTS.length - 2, Math.floor(fp)), ff = fp - fi;
  const ax = lerp(PTS[fi][0], PTS[fi + 1][0], ff), ay = lerp(PTS[fi][1], PTS[fi + 1][1], ff);
  const ang = t < T.masalah ? -32 : (Math.atan2(PTS[fi + 1][1] - PTS[fi][1], PTS[fi + 1][0] - PTS[fi][0]) * 180) / Math.PI;
  // Goddard hop (line 4): up 12 m in ~1.3 s, then down
  const up = progS(t, T.terbang, 1.3, ease), dn = progS(t, T.terbang + 1.5, 1.0, easeIn);
  const gy = -300 * up + 300 * dn;
  const timer = Math.min(2.5, Math.max(0, (t - T.terbang) * (2.5 / 2.5)));
  // stages (line 6)
  const rise = interpolate(t, [T.bertingkat + 0.5, T.dilepas], [0, -330], { ...clamp, easing: easeInOut }) + interpolate(t, [T.dilepas, E(6) + 0.4], [0, -520], { ...clamp, easing: easeIn });
  const sep = interpolate(t, [T.dilepas, T.dilepas + 1.6], [0, 760], { ...clamp, easing: easeIn });
  // liquid engine (line 5)
  const knob = interpolate(t, [T.diatur - 0.1, T.diatur + 0.6], [-60, 60], { ...clamp, easing: easeInOut });
  const lflame = t < T.diatur ? 70 : lerp(70, 170, progS(t, T.diatur, 0.6));

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <PosterDefs />

      {/* 1 hook */}
      <Head t={t} a={0} b={BE(1)} y0={392} lines={[
        { text: "ROKET 20 LANTAI", size: 92, w: 600 },
        { text: "DITANGKAP", size: 116, fill: TEAL, w: 500 },
        { text: "SUMPIT RAKSASA?!", size: 100, fill: ORANGE, ghost: NAVY, w: 610 },
      ]} />
      {/* tower shot: hook + lines 8-9 */}
      <G o={Math.max(vis(t, 0, BE(1)), vis(t, T.pulang - 0.3, BE(9)))}><TowerShot t={t} fr={fr} /></G>
      <Burst x={480} y={1020} r={118} k={t < T.kok ? 0 : popS(t, T.kok, 10) * (1 - progS(t, BE(1) - 0.2, 0.2))} text="KOK BISA?" size={52} />

      {/* 2 fire arrow */}
      <Head t={t} a={B(2)} b={T.abad - 0.05} lines={[
        { text: "GIMANA ROKET", size: 120 },
        { text: "DIBANGUN?", size: 140, fill: ORANGE, ghost: NAVY },
      ]} />
      <Head t={t} a={T.abad - 0.05} b={BE(2)} y0={470} lines={[
        { text: "ABAD KE-13", size: 84, fill: TEAL },
        { text: "PANAH API", size: 150, fill: ORANGE, ghost: NAVY, at: T.panah },
      ]} />
      <G o={vis(t, T.abad - 0.05, BE(3))}>
        <g transform={`translate(650 ${GY})`}><Rack /></g>
        {t < T.masalah && <g transform={`translate(650 1050) rotate(-32) scale(${lerp(0.7, 1, k1(pk(t, T.abad)))})`}><FireArrow tube={pk(t, T.mesiu)} rope={progS(t, T.diikat, 0.6)} fr={fr} /></g>}
      </G>
      <Chip x={360} y={760} w={300} k={pk(t, T.mesiu) * (1 - progS(t, BE(2) - 0.2, 0.2))} head="TABUNG ISI" lines={["BUBUK MESIU"]} />

      {/* 3 fail */}
      <Head t={t} a={B(3)} b={BE(3)} lines={[
        { text: "MESIU CEPAT HABIS", size: 92, w: 700 },
        { text: "ARAHNYA NGACO!", size: 118, fill: ORANGE, ghost: NAVY, at: T.ngaco },
      ]} />
      {t >= T.masalah && t < BE(3) && (
        <g>
          {Array.from({ length: 10 }, (_, i) => {
            const q = Math.max(0, fp - i * 0.12), j = Math.min(PTS.length - 2, Math.floor(q)), f2 = q - j;
            return <circle key={i} cx={lerp(PTS[j][0], PTS[j + 1][0], f2)} cy={lerp(PTS[j][1], PTS[j + 1][1], f2)} r={16 - i * 1.3} fill={i % 2 ? ORANGE : MUSTARD} stroke={NAVY} strokeWidth={3} opacity={1 - i * 0.08} />;
          })}
          <g transform={`translate(${ax} ${ay}) rotate(${ang}) scale(0.8)`}><FireArrow tube={1} rope={1} spark={1} fr={fr} /></g>
        </g>
      )}
      <g transform={`translate(650 ${GY})`}><Smoke amt={progS(t, T.masalah, 0.8) * (t < BE(3) ? 1 : 0)} fade={progS(t, T.masalah + 1.4, 1.2)} seed="arrow" spread={0.45} /></g>
      {/* gunpowder gauge */}
      <G o={vis(t, T.habis - 0.2, BE(3))}>
        <g transform="translate(56 590)">
          <rect x={6} y={8} width={420} height={60} rx={10} fill={NAVY} />
          <rect x={0} y={0} width={420} height={60} rx={10} fill={CREAM} stroke={NAVY} strokeWidth={5} />
          <rect x={10} y={10} width={400 * (1 - progS(t, T.habis, 1.1))} height={40} rx={6} fill={ORANGE} />
          <text x={440} y={46} fontFamily={COND} fontSize={44} fill={NAVY}>MESIU</text>
        </g>
      </G>
      <Slap x={720} y={920} k={pk(t, T.melenceng) * (1 - progS(t, BE(3) - 0.2, 0.2))} text="NGACO!" w={300} size={72} rot={-10} />

      {/* 4 Goddard 1926 */}
      <Head t={t} a={B(4)} b={BE(4)} y0={440} lines={[
        { text: "1926", size: 170, fill: ORANGE, ghost: NAVY, w: 330 },
        { text: "BAHAN BAKAR CAIR", size: 92, at: T.cair, w: 690 },
      ]} />
      <Badge x={600} y={330} w={400} text="ROBERT GODDARD" k={k1(pk(t, T.goddard)) * vis(t, B(4), BE(4))} size={40} rot={-4} />
      <G o={vis(t, B(4), BE(4))}>
        <g transform={`translate(700 ${GY})`}>
          <path d="M-90 0 L-20 -330 M90 0 L20 -330 M-60 -140 L60 -140" stroke={NAVY} strokeWidth={8} fill="none" />
          <g transform={`translate(0 ${gy})`}><Goddard flame={t >= T.terbang && dn < 0.3 ? 90 : 0} fr={fr} /></g>
        </g>
        <Ruler x={900} y0={GY} h={300} k={progS(t, T.terbang, 1.3)} label="12 M" lk={pk(t, T.tinggi12)} />
        <Chip x={340} y={700} w={270} k={pk(t, T.terbang)} head="TERBANG" lines={[`${timer.toFixed(1).replace(".", ",")} DETIK`]} size={52} />
      </G>

      {/* 5 liquid fuel */}
      <Head t={t} a={B(5)} b={BE(5)} lines={[
        { text: "BISA DIATUR", size: 130, at: T.diatur - 0.1 },
        { text: "DORONGAN TERUS", size: 96, fill: TEAL, at: T.terus },
      ]} />
      <G o={vis(t, B(5), BE(5))}><g transform="translate(680 960)"><LiquidEngine fr={fr} knob={knob} flame={lflame} /></g></G>
      <Slap x={600} y={1170} k={pk(t, T.kunci) * (1 - progS(t, BE(5) - 0.2, 0.2))} text="KUNCI ROKET MODERN" w={560} size={52} rot={-5} bg={TEAL} />

      {/* 6 stages */}
      <Head t={t} a={B(6)} b={BE(6)} lines={[
        { text: "ROKET", size: 120, w: 300 },
        { text: "BERTINGKAT", size: 140, fill: ORANGE, ghost: NAVY, at: T.bertingkat, w: 560 },
      ]} />
      <G o={vis(t, B(6), BE(6))}>
        <g transform={`translate(800 ${GY + rise})`}><Stacked fr={fr} flame={t > T.bertingkat + 0.5 ? 150 : 0} sep={sep} label={progS(t, T.bertingkat, 0.4)} /></g>
        <g transform={`translate(800 ${GY})`}><Smoke amt={progS(t, T.bertingkat + 0.5, 1.0)} fade={progS(t, T.dilepas + 0.6, 1.0)} seed="stg" spread={0.5} /></g>
        <Chip x={340} y={700} w={300} k={pk(t, T.dilepas)} head="TINGKAT 1" lines={["DILEPAS"]} />
        <Chip x={340} y={870} w={300} k={pk(t, T.ringan)} head="SISANYA" lines={["MAKIN RINGAN"]} />
      </G>

      {/* 7 Saturn V */}
      <Head t={t} a={B(7)} b={BE(7)} y0={420} lines={[
        { text: "SATURN V", size: 150, w: 470 },
        { text: "110 METER", size: 110, fill: ORANGE, ghost: NAVY, at: T.m110, w: 420 },
      ]} />
      <G o={vis(t, B(7), BE(7))}>
        <g transform={`translate(790 ${GY}) scale(${lerp(0.85, 1, k1(pk(t, B(7))))})`}><Saturn drop={progS(t, T.dibuang, 1.4, easeIn)} /></g>
        <Ruler x={930} y0={GY} h={830} k={progS(t, T.m110 - 0.2, 0.8)} label="110 M" lk={pk(t, T.m110)} />
        {t >= T.bulan && (
          <g>
            <path d="M790 400 Q640 520 520 680" stroke={NAVY} strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" fill="none" pathLength={1}
              style={{ strokeDasharray: `${progS(t, T.bulan, 0.8)} 1` }} />
            <g opacity={k1(pk(t, T.bulan) * 2)}><Moon x={470} y={720} r={62} /></g>
          </g>
        )}
        <Slap x={540} y={960} k={pk(t, T.sekali)} text="SEKALI PAKAI" w={400} size={60} rot={-8} />
        <Chip x={340} y={1040} w={300} k={pk(t, T.dibuang)} head="SETELAH TERBANG" lines={["DIBUANG"]} />
      </G>

      {/* 8 come home */}
      <Head t={t} a={B(8)} b={BE(8)} lines={[
        { text: "MAHAL BANGET!", size: 128, fill: ORANGE, ghost: NAVY, w: 640 },
        { text: "BOOSTER PULANG", size: 92, at: T.pulang, w: 620 },
      ]} />
      <Burst x={560} y={860} r={130} k={(t < T.mahal ? 0 : popS(t, T.mahal, 10)) * (1 - progS(t, T.pulang - 0.4, 0.3))} text="$$$" size={90} />
      <Chip x={340} y={680} w={300} k={pk(t, T.nyala) * vis(t, B(8), BE(8))} head="MESIN" lines={["NYALA LAGI"]} />
      <Chip x={340} y={840} w={300} k={pk(t, T.pelan) * vis(t, B(8), BE(8))} head="LALU" lines={["TURUN PELAN"]} />

      {/* 9 the catch */}
      <Head t={t} a={B(9)} b={BE(9)} lines={[
        { text: "OKTOBER 2024", size: 120, w: 600 },
        { text: "DITANGKAP MENARA", size: 92, fill: TEAL, at: T.pertama, w: 620 },
      ]} />
      <Chip x={340} y={590} w={300} k={pk(t, T.m70) * vis(t, B(9), BE(9))} head="BOOSTER" lines={["70 METER"]} />
      <Burst x={580} y={880} r={108} k={t < T.jepret ? 0 : popS(t, T.jepret, 9) * vis(t, B(9), BE(9))} text="JEPRET!" size={56} fill={ORANGE} color={CREAM} />
      <Badge x={560} y={1040} w={340} text="PERTAMA KALI!" k={k1(pk(t, T.pertama)) * vis(t, B(9), BE(9))} size={40} rot={-6} />

      {/* 10 CTA */}
      <Head t={t} a={B(10)} b={BE(10)} y0={430} lines={[
        { text: "BEDAH APA", size: 140 },
        { text: "LAGI?", size: 180, fill: ORANGE, ghost: NAVY },
      ]} />
      <G o={vis(t, B(10), BE(10))}>
        {[["PESAWAT?", 880], ["JEMBATAN?", 980], ["KAPAL SELAM?", 1080]].map(([txt, y], i) => (
          <Badge key={i} x={660} y={y as number} w={360} text={txt as string} k={k1(pk(t, B(10) + 0.8 + i * 0.5))} size={40} rot={i % 2 ? 3 : -3} bg={i === 1 ? TEAL : "#1b2a49"} />
        ))}
      </G>
      <Badge x={600} y={760} w={540} h={84} text="GABUT PRODUKTIF" k={k1(pk(t, T.gabut)) * vis(t, T.gabut - 0.1, BE(10))} size={48} bg={ORANGE} fg={CREAM} rot={-3} />

      {/* 11 like / komen / share / subscribe */}
      <Head t={t} a={B(11)} b={999} y0={420} lines={[
        { text: "TULIS DI KOMEN!", size: 116, w: 700 },
        { text: "JANGAN LUPA:", size: 96, fill: ORANGE, ghost: NAVY, at: T.like, w: 520 },
      ]} />
      <EndTile x={520} y={760} k={pk(t, T.like + 0.45)} kind="like" label="LIKE" />
      <EndTile x={810} y={760} k={pk(t, T.like + 0.85)} kind="comment" label="KOMEN" />
      <EndTile x={520} y={1030} k={pk(t, T.like + 1.2)} kind="share" label="SHARE" />
      <EndTile x={810} y={1030} k={pk(t, T.like + 1.55)} kind="bell" label="SUBSCRIBE" />
      {t >= B(11) && (
        <g opacity={k1(pk(t, B(11) + 0.3))}>
          <rect x={360} y={1176} width={600} height={50} rx={25} fill={NAVY} />
          <text x={660} y={1212} textAnchor="middle" fontFamily={BLACK} fontSize={30} fill={MUSTARD}>{HANDLE}</text>
        </g>
      )}

      {/* Raka, always on the ground at the left */}
      <Raka t={t} fr={fr} x={168} y={GY + 14} s={0.95} />
    </svg>
  );
};

// Caption: cream screen-print label, navy ink, orange block shadow; centred above the UI zone.
let ctx: CanvasRenderingContext2D | null = null;
const measure = (s: string, px: number) => {
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  ctx!.font = `${px}px ${BLACK}`;
  return ctx!.measureText(s).width;
};
export const CaptionR: React.FC<{ t: number; c: Chunk }> = ({ t, c }) => {
  const k = progS(t, c.s, 0.12), out = progS(t, c.e - 0.1, 0.1);
  const txt = c.words.map((w) => w.w).join(" ");
  const px = [60, 54, 48, 44].find((p) => measure(txt, p) <= 860) ?? 44;
  return (
    <div style={{ position: "absolute", left: 60, top: 1298, width: 960, textAlign: "center", opacity: k * (1 - out), transform: `translateY(${(1 - k) * 10}px)` }}>
      <span style={{
        fontFamily: BLACK, fontSize: px, lineHeight: 1.3, color: NAVY, background: CREAM, padding: "4px 20px 8px",
        boxShadow: `8px 9px 0 ${ORANGE}`, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone", border: `4px solid ${NAVY}`,
      }}>
        {c.words.map((w, i) => (
          <React.Fragment key={i}>
            <span style={{ color: isEmph(w.w) ? ORANGE : NAVY }}>{w.w}</span>
            {i < c.words.length - 1 ? " " : ""}
          </React.Fragment>
        ))}
      </span>
    </div>
  );
};
