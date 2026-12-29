import { CanvasRuntime } from "./canvas/CanvasRuntime.js";
import { GridScene } from "./canvas/GridScene.js";

const canvas = document.querySelector("#periscope-canvas");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Periscope canvas was not found.");
}

const runtime = new CanvasRuntime({
  canvas,
  scene: new GridScene(),
});

runtime.init();
