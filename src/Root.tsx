import React from "react";
import { Composition } from "remotion";
import { NakalimotShort, NAKALIMOT_FRAMES } from "./scenes/NakalimotShort";
import { StarterShort, STARTER_FRAMES } from "./scenes/StarterShort";
import { VerificationShowcase, VERIFICATION_FRAMES } from "./scenes/VerificationShowcase";
import { FPS, HEIGHT, WIDTH } from "./scenes/starterStory";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="NakalimotPart3"
      component={NakalimotShort}
      durationInFrames={NAKALIMOT_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="StarterShort"
      component={StarterShort}
      durationInFrames={STARTER_FRAMES}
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
