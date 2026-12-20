// Caption chunks from the words: break at sentence punctuation, a line change, or ~5 words / 26 chars.
import { WORDS, type Word } from "./lib";
import { EMPH_WORDS } from "./world/emph";
export const EMPH = new Set(EMPH_WORDS.map((w) => w.toLowerCase()));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
export const isEmph = (w: string) => EMPH.has(norm(w));
type W2 = Word & { line: number };
export type Chunk = { s: number; e: number; words: Word[]; i: number };
export const CHUNKS: Chunk[] = (() => {
  const W = WORDS as W2[]; const groups: W2[][] = []; let cur: W2[] = [];
  W.forEach((w, i) => {
    cur.push(w); const next = W[i + 1];
    const chars = cur.map((x) => x.w).join(" ").length;
    const nextChars = next ? chars + 1 + next.w.length : 0;
    const end = /[.?!:]$/.test(w.w) || (/,$/.test(w.w) && cur.length >= 2);
    if (!next || end || next.line !== w.line || cur.length >= 5 || nextChars > 26) { groups.push(cur); cur = []; }
  });
  return groups.map((g, i) => {
    const last = g[g.length - 1], next = groups[i + 1]?.[0];
    return { s: g[0].s - 0.05, e: next ? Math.min(next.s - 0.05, last.e + 0.5) : last.e + 0.8, words: g, i };
  });
})();
export const chunkAt = (t: number) => CHUNKS.find((c) => t >= c.s && t < c.e);
