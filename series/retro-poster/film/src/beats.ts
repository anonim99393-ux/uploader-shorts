// Beat table = one beat per narration line (no presenter; Raka is drawn in the world).
import { FPS, TOTAL } from "./lib";
import { LN } from "./world/times";
export type Mode = "SIDE" | "END";
const raw = LN.map((l, i) => ({ id: `l${i + 1}`, s: i === 0 ? 0 : l.s - 0.25, mode: "SIDE" as Mode }));
export const BEATS = raw.map((b, i) => ({ ...b, e: raw[i + 1]?.s ?? TOTAL / FPS }));
export const beatIdx = (t: number) => { let i = 0; while (i + 1 < BEATS.length && BEATS[i + 1].s <= t) i++; return i; };
export const beatAt = (t: number) => BEATS[beatIdx(t)];
