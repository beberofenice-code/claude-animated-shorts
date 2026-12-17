import { Config } from "@remotion/cli/config";

type GlMode = "swangle" | "angle" | "egl" | "swiftshader" | "vulkan" | "angle-egl";
type ChromeMode = "headless-shell" | "chrome-for-testing";

// REMOTION_GL: "swangle" (CPU, default on Linux) | "angle-egl" / "vulkan" (NVIDIA GPU, e.g. Colab L4) | ...
const gl = (process.env.REMOTION_GL as GlMode | undefined) || (process.platform === "linux" ? "swangle" : "angle");

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer(gl);
// Chrome Headless Shell cannot use GPU drivers on Linux; GPU GL modes need Chrome for Testing.
Config.setChromeMode(
  (process.env.REMOTION_CHROME_MODE as ChromeMode | undefined) ||
    (process.platform === "linux" && ["angle-egl", "vulkan", "egl"].includes(gl) ? "chrome-for-testing" : "headless-shell")
);
