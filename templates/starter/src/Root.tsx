import React from "react";
import { Composition } from "remotion";
import { StarterShort, STARTER_FRAMES } from "./videos/starter/StarterShort";
import { FPS } from "./videos/starter/story";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="StarterShort"
      component={StarterShort}
      durationInFrames={STARTER_FRAMES}
      fps={FPS}
      width={1080}
      height={1920}
    />
  </>
);
