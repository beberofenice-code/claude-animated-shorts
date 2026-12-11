import React from "react";
import { Composition } from "remotion";
import { StarterShort, STARTER_FRAMES } from "./scenes/StarterShort";
import { VerificationShowcase, VERIFICATION_FRAMES } from "./scenes/VerificationShowcase";
import { FPS, HEIGHT, WIDTH } from "./scenes/starterStory";
import { HermitShort, HERMIT_FRAMES } from "./videos/hermit/HermitShort";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="HermitShort"
      component={HermitShort}
      durationInFrames={HERMIT_FRAMES}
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
