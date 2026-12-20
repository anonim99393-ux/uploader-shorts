// Every animation time, from the narration words (words.json) -> cue("phrase").
import { cue } from "../lib";
import lines from "../lines.json";
export const LN = lines as { i: number; s: number; e: number; text: string }[];
export const S = (i: number) => LN[i - 1].s; // start of line i (1-based)
export const E = (i: number) => LN[i - 1].e;
export const T = {
  // 1 hook
  sumpit: cue("sumpit"),
  kok: cue("Kok"),
  // 2 panah api
  gimana: cue("Gimana"),
  abad: cue("Abad"),
  panah: cue("panah api:"),
  mesiu: cue("tabung"),
  diikat: cue("diikat"),
  // 3 fail
  masalah: cue("Masalahnya,"),
  habis: cue("cepat habis,"),
  ngaco: cue("ngaco."),
  melenceng: cue("Melenceng"),
  // 4 Goddard
  tahun: cue("Tahun"),
  goddard: cue("Robert"),
  cair: cue("bahan bakar cair.", 0),
  terbang: cue("Terbangnya"),
  tinggi12: cue("tingginya 12"),
  // 5 liquid
  kecil: cue("Kecil"),
  diatur: cue("diatur,"),
  terus: cue("terus-menerus."),
  kunci: cue("kunci"),
  // 6 stages
  biar: cue("Biar"),
  bertingkat: cue("bertingkat."),
  dilepas: cue("dilepas,"),
  ringan: cue("ringan."),
  // 7 Saturn V
  saturn: cue("Saturn"),
  m110: cue("110"),
  bulan: cue("Bulan."),
  sekali: cue("sekali"),
  dibuang: cue("dibuang."),
  // 8 come home
  mahal: cue("Mahal"),
  pulang: cue("pulang sendiri", 1),
  nyala: cue("mesinnya"),
  pelan: cue("turun pelan,"),
  menara8: cue("ditangkap menara.", 0),
  // 9 catch
  okt: cue("Oktober"),
  m70: cue("70"),
  pertama: cue("pertama"),
  jepret: cue("Jepret!"),
  // 10-11 end
  bedah: cue("Roket udah"),
  gabut: cue("Gabut"),
  tulis: cue("Tulis"),
  like: cue("Jangan"),
};
