import React from "react";
import { Composition } from "remotion";
import { StarterShort, STARTER_FRAMES } from "./scenes/StarterShort";
import { VerificationShowcase, VERIFICATION_FRAMES } from "./scenes/VerificationShowcase";
import { FPS, HEIGHT, WIDTH } from "./scenes/starterStory";
import { ItimNaPlastik, ITIM_FRAMES } from "./videos/itim/ItimShort";
import { ItimNaPlastik2, ITIM2_FRAMES } from "./videos/itim2/Itim2Short";
import { ItimNaPlastik3, ITIM3_FRAMES } from "./videos/itim3/Itim3Short";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="StarterShort"
      component={StarterShort}
      durationInFrames={STARTER_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="ItimNaPlastik"
      component={ItimNaPlastik}
      durationInFrames={ITIM_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="ItimNaPlastik2"
      component={ItimNaPlastik2}
      durationInFrames={ITIM2_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="ItimNaPlastik3"
      component={ItimNaPlastik3}
      durationInFrames={ITIM3_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="VerificationShowcase"
      component={VerificationShowcase}
      durationInFrames={VERIFICATION_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  </>
);
