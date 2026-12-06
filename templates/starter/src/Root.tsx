import React from "react";
import { Composition } from "remotion";
import { StarterShort, STARTER_FRAMES } from "./videos/starter/StarterShort";
import { LookShowcase, LOOK_SHOWCASE_FRAMES } from "./videos/starter/LookShowcase";
import { FPS } from "./videos/starter/story";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="StarterShort"
      component={StarterShort}
      durationInFrames={STARTER_FRAMES}
      fps={FPS}
      width={720}
      height={1280}
    />
    <Composition
      id="LookShowcase"
      component={LookShowcase}
      durationInFrames={LOOK_SHOWCASE_FRAMES}
      fps={FPS}
      width={720}
      height={1280}
    />
  </>
);
