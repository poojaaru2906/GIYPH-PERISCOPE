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

const title = document.querySelector("#observation-title");
const copy = document.querySelector("#observation-copy");

canvas.addEventListener("pointermove", (event) => {
  const bounds = canvas.getBoundingClientRect();
  const scene = runtime.scene;
  const hovered = scene.setPointer(
    event.clientX - bounds.left,
    event.clientY - bounds.top,
  );
  canvas.style.cursor = hovered ? "pointer" : "default";
});

canvas.addEventListener("pointerleave", () => {
  runtime.scene.setPointer(-1, -1);
  canvas.style.cursor = "default";
});

canvas.addEventListener("click", (event) => {
  const bounds = canvas.getBoundingClientRect();
  const target = runtime.scene.selectPointer(
    event.clientX - bounds.left,
    event.clientY - bounds.top,
  );
  if (target && title && copy) {
    title.textContent = target.title;
    copy.textContent = target.copy;
  }
});
