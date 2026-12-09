import React from "react";
import { Composition } from "remotion";
import { StarterShort, STARTER_FRAMES } from "./scenes/StarterShort";
import { VerificationShowcase, VERIFICATION_FRAMES } from "./scenes/VerificationShowcase";
import { FPS, HEIGHT, WIDTH } from "./scenes/starterStory";
import { ClarissaPart1, CLARISSA_FRAMES } from "./shorts/clarissaPart1/ClarissaPart1";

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
      id="VerificationShowcase"
      component={VerificationShowcase}
      durationInFrames={VERIFICATION_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="ClarissaPart1"
      component={ClarissaPart1}
      durationInFrames={CLARISSA_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  </>
);
