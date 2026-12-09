import React from "react";
import { Composition } from "remotion";
import { StarterShort, STARTER_FRAMES } from "./scenes/StarterShort";
import { VerificationShowcase, VERIFICATION_FRAMES } from "./scenes/VerificationShowcase";
import { FPS, HEIGHT, WIDTH } from "./scenes/starterStory";
import { LostArmyShort, LOST_ARMY_FRAMES } from "./videos/lost_army/LostArmyShort";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="LostArmyShort"
      component={LostArmyShort}
      durationInFrames={LOST_ARMY_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ withAudio: false }}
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
