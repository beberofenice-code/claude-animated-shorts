import React from "react";
import { Composition } from "remotion";
import { StarterShort, STARTER_FRAMES } from "./scenes/StarterShort";
import { VerificationShowcase, VERIFICATION_FRAMES } from "./scenes/VerificationShowcase";
import { FPS, HEIGHT, WIDTH } from "./scenes/starterStory";
import { BarangayP4, BARANGAY_FRAMES } from "./scenes/barangay/BarangayP4";
import { BarangayP5, BARANGAY_P5_FRAMES } from "./scenes/barangay/BarangayP5";
import { BarangayP6, BARANGAY_P6_FRAMES } from "./scenes/barangay/BarangayP6";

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
      id="BarangayP4"
      component={BarangayP4}
      durationInFrames={BARANGAY_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="BarangayP5"
      component={BarangayP5}
      durationInFrames={BARANGAY_P5_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="BarangayP6"
      component={BarangayP6}
      durationInFrames={BARANGAY_P6_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  </>
);
