import assert from "node:assert/strict";
import test from "node:test";

import { CanvasRuntime } from "../src/canvas/CanvasRuntime.js";

function createHarness() {
  const calls = [];
  const context = {
    setTransform(...args) {
      calls.push(["setTransform", ...args]);
    },
  };
  const canvas = {
    width: 0,
    height: 0,
    getContext(type) {
      calls.push(["getContext", type]);
      return context;
    },
    getBoundingClientRect() {
      return { width: 640, height: 360 };
    },
  };
  const scene = {
    resize(...args) {
      calls.push(["resizeScene", ...args]);
    },
    render(...args) {
      calls.push(["render", ...args]);
    },
  };
  const resizeObservers = [];
  class ResizeObserverImpl {
    constructor(callback) {
      this.callback = callback;
      resizeObservers.push(this);
    }

    observe(target) {
      calls.push(["observe", target]);
    }

    disconnect() {
      calls.push(["disconnect"]);
    }
  }

  const frames = [];
  const runtime = new CanvasRuntime({
    canvas,
    scene,
    requestFrame(callback) {
      frames.push(callback);
      return frames.length;
    },
    cancelFrame(handle) {
      calls.push(["cancelFrame", handle]);
    },
    ResizeObserverImpl,
  });

  return { runtime, calls, frames, canvas, scene, resizeObservers };
}

test("initializes once and configures the backing store", () => {
  const { runtime, calls, frames, canvas, scene } = createHarness();

  runtime.init();
  runtime.init();

  assert.equal(runtime.initialized, true);
  assert.equal(canvas.width, 640);
  assert.equal(canvas.height, 360);
  assert.equal(frames.length, 1);
  assert.deepEqual(calls[0], ["getContext", "2d"]);
  assert.ok(
    calls.some(
      (call) =>
        call[0] === "resizeScene" &&
        call[1] === 640 &&
        call[2] === 360 &&
        call[3] === 1,
    ),
  );
});

test("destroy stops observation and pending animation", () => {
  const { runtime, calls, frames } = createHarness();

  runtime.init();
  runtime.destroy();

  assert.equal(frames.length, 1);
  assert.equal(runtime.initialized, false);
  assert.equal(runtime.running, false);
  assert.deepEqual(calls.at(-1), ["cancelFrame", 1]);
  assert.ok(calls.some((call) => call[0] === "disconnect"));
});
