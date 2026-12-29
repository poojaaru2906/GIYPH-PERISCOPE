export class CanvasRuntime {
  constructor({
    canvas,
    scene,
    requestFrame = (callback) => window.requestAnimationFrame(callback),
    cancelFrame = (handle) => window.cancelAnimationFrame(handle),
    ResizeObserverImpl = globalThis.ResizeObserver,
  }) {
    this.canvas = canvas;
    this.scene = scene;
    this.requestFrame = requestFrame;
    this.cancelFrame = cancelFrame;
    this.ResizeObserverImpl = ResizeObserverImpl;
    this.initialized = false;
    this.running = false;
  }

  init() {
    if (this.initialized) {
      return this;
    }

    const context = this.canvas.getContext("2d");
    if (!context) {
      throw new Error("CanvasRuntime requires a 2D canvas context.");
    }

    this.context = context;
    this.initialized = true;
    this.running = true;
    this.lastTimestamp = null;

    if (this.ResizeObserverImpl) {
      this.resizeObserver = new this.ResizeObserverImpl(() => this.resize());
      this.resizeObserver.observe(this.canvas);
    }

    this.resize();
    this.frameHandle = this.requestFrame((timestamp) => this.tick(timestamp));
    return this;
  }

  resize() {
    if (!this.initialized) {
      return;
    }

    const bounds = this.canvas.getBoundingClientRect();
    const width = Math.max(1, bounds.width);
    const height = Math.max(1, bounds.height);
    const devicePixelRatio = Math.min(
      3,
      Math.max(1, globalThis.devicePixelRatio || 1),
    );

    this.canvas.width = Math.round(width * devicePixelRatio);
    this.canvas.height = Math.round(height * devicePixelRatio);
    this.context.setTransform(
      devicePixelRatio,
      0,
      0,
      devicePixelRatio,
      0,
      0,
    );

    this.width = width;
    this.height = height;
    this.scene.resize(width, height, devicePixelRatio);
  }

  tick(timestamp) {
    if (!this.running) {
      return;
    }

    const deltaTime =
      this.lastTimestamp === null
        ? 0
        : Math.max(0, timestamp - this.lastTimestamp);
    this.lastTimestamp = timestamp;
    this.scene.render(this.context, this.width, this.height, deltaTime);
    this.frameHandle = this.requestFrame((nextTimestamp) =>
      this.tick(nextTimestamp),
    );
  }

  destroy() {
    if (!this.initialized) {
      return;
    }

    this.running = false;
    this.resizeObserver?.disconnect();

    if (this.frameHandle !== undefined) {
      this.cancelFrame(this.frameHandle);
    }

    this.initialized = false;
  }
}
