import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { chunkAt } from "./captions";
import { FPS } from "./lib";
import { BackR, FrontR, CaptionR } from "./world/roket";
import { PaperFinish } from "./world/kit";

export const Film: React.FC = () => {
  const fr = useCurrentFrame();
  const t = fr / FPS;
  const c = chunkAt(t);
  return (
    <AbsoluteFill style={{ background: "#f2e6cf" }}>
      <BackR t={t} fr={fr} />
      <FrontR t={t} fr={fr} />
      {c && <CaptionR t={t} c={c} />}
      <PaperFinish fr={fr} />
      <Audio src={staticFile("vo.wav")} />
      <Audio src={staticFile("bed.wav")} />
    </AbsoluteFill>
  );
};
