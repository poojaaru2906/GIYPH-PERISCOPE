export class GridScene {
  constructor(onSentryStateChange = null, onObjectiveStateChange = null) {
    this.onSentryStateChange = onSentryStateChange;
    this.onObjectiveStateChange = onObjectiveStateChange;
    this.sentries = [];
    this.observerPosition = null;
    this.advancedMode = false;
    this.wind = {
      active: false,
      intensity: 0,
      elapsed: 0,
      nextGustAt: 8,
      duration: 2.4,
      gustEndsAt: 0,
      affectedComponentId: null,
    };
    this.objective = {
      aligned: false,
      inCorridor: false,
      detected: false,
      corridorDwell: 0,
      completed: false,
      corridorSafe: false,
      opticalPathSafe: false,
    };
    this.completedCorridors = [];
    this.resizeSentries();
    this.advancedCorridors = [
      {
        id: "observatory-west",
        label: "West Observation",
        x: 0.17,
        y: 0.72,
        width: 0.18,
        height: 0.11,
        discovered: false,
        dwell: 0,
        completed: false,
      },
      {
        id: "observatory-core",
        label: "Core Passage",
        x: 0.43,
        y: 0.69,
        width: 0.18,
        height: 0.14,
        completed: false,
      },
      {
        id: "observatory-east",
        label: "East Observation",
        x: 0.69,
        y: 0.72,
        width: 0.17,
        height: 0.11,
        completed: false,
      },
    ];
    this.levelObjectives = [
      { id: "align-optics", label: "Align both prism stalks", completed: false },
      { id: "clear-optical-path", label: "Keep the reflected path clear", completed: false },
      { id: "discover-corridor", label: "Discover the safe corridor", completed: false },
      { id: "hold-corridor", label: "Hold the safe corridor", completed: false },
    ];
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.targets = this.createTargets(width, height);
    const previousComponents = this.components;
    this.components = this.createComponents(width, height);
    this.resizeSentries();
    for (const component of this.components) {
      const previous = previousComponents?.find(
        (item) => item.id === component.id,
      );
      if (previous) {
        component.rotation = previous.rotation;
        component.state = previous.state;
        component.railState = previous.railState;
        component.rail = previous.rail;
      }
    }
    this.selectedComponent ||= "prism";
  }

  render(context, width, height, deltaTime = 0) {
    context.clearRect(0, 0, width, height);
    this.updateSentries(deltaTime);
    this.updateWind(deltaTime);
    this.updateObjective(deltaTime);
    this.drawAtmosphere(context, width, height);
    this.drawDistantArchitecture(context, width, height);
    this.drawCourtyard(context, width, height);
    this.drawPlatforms(context, width, height);
    this.drawMonoliths(context, width, height);
    this.drawSentryRoutes(context, width, height);
    this.drawSentries(context, width, height);
    this.drawSafeCorridor(context);
    if (this.advancedMode) {
      this.drawAdvancedCorridors(context);
    }
    this.drawPeriscope(context, width, height);
    this.drawWind(context);
    this.drawAmbientDetails(context, width, height);
  }

  createComponents(width, height) {
    const scale = Math.min(1.1, Math.max(0.68, width / 1050));
    const centerX = width * 0.54;
    const centerY = height * 0.34;
    if (this.advancedMode) {
      return [
        {
          id: "mirror",
          label: "Prism A",
          identity: "Aster",
          charge: "positive",
          rail: "RAIL-A",
          state: "active",
          railState: "active",
          x: centerX - 170 * scale,
          y: centerY - 45 * scale,
          radius: 26 * scale,
          rotation: 18,
          surfaceAngle: 0,
        },
        {
          id: "prism",
          label: "Prism B",
          identity: "Boreal",
          charge: "negative",
          rail: "RAIL-B",
          state: "active",
          railState: "active",
          x: centerX - 55 * scale,
          y: centerY - 105 * scale,
          radius: 30 * scale,
          rotation: -24,
          surfaceAngle: 0,
        },
        {
          id: "prism-c",
          label: "Prism C",
          identity: "Cinder",
          charge: "neutral",
          rail: "RAIL-C",
          state: "active",
          railState: "active",
          x: centerX + 70 * scale,
          y: centerY - 45 * scale,
          radius: 30 * scale,
          rotation: 12,
          surfaceAngle: 0,
        },
        {
          id: "prism-d",
          label: "Prism D",
          identity: "Dawn",
          charge: "positive",
          rail: "RAIL-D",
          state: "active",
          railState: "active",
          x: centerX + 175 * scale,
          y: centerY + 28 * scale,
          radius: 26 * scale,
          rotation: -18,
          surfaceAngle: 0,
        },
      ];
    }
    return [
      {
        id: "mirror",
        label: "Prism A",
        identity: "Prism A",
        charge: "neutral",
        rail: "RAIL-A",
        state: "active",
        railState: "active",
        x: centerX - 82 * scale,
        y: centerY,
        radius: 28 * scale,
        rotation: 0,
        surfaceAngle: 0,
      },
      {
        id: "prism",
        label: "Prism B",
        identity: "Prism B",
        charge: "positive",
        rail: "RAIL-B",
        state: "active",
        railState: "active",
        x: centerX,
        y: centerY + 54 * scale,
        radius: 34 * scale,
        rotation: -45,
        surfaceAngle: 0,
      },
    ];
  }

  resizeSentries() {
    const previousSentries = this.sentries;
    const scale = Math.min(1.1, Math.max(0.68, this.width / 1050));
    this.sentries = [
      {
        id: "sentry-north",
        name: "North Watch",
        route: [
          { x: 0.19, y: 0.52 },
          { x: 0.36, y: 0.52 },
          { x: 0.36, y: 0.60 },
          { x: 0.19, y: 0.60 },
        ],
        routeIndex: 0,
        progress: 0,
        speed: 0.032,
        range: 145 * scale,
        halfAngle: 38,
        heading: 0,
        detected: false,
      },
    ];

    for (const sentry of this.sentries) {
      const previous = previousSentries.find((item) => item.id === sentry.id);
      if (previous) {
        sentry.routeIndex = previous.routeIndex;
        sentry.progress = previous.progress;
        sentry.heading = previous.heading;
      }
      this.positionSentry(sentry);
    }
  }

  positionSentry(sentry) {
    const from = sentry.route[sentry.routeIndex];
    const to = sentry.route[(sentry.routeIndex + 1) % sentry.route.length];
    sentry.x =
      (from.x + (to.x - from.x) * sentry.progress) * this.width;
    sentry.y =
      (from.y + (to.y - from.y) * sentry.progress) * this.height;
  }

  updateSentries(deltaTime) {
    if (!this.sentries.length) {
      return;
    }

    const seconds = Math.min(0.05, Math.max(0, deltaTime / 1000));
    let changed = false;
    for (const sentry of this.sentries) {
      sentry.progress += sentry.speed * seconds;
      while (sentry.progress >= 1) {
        sentry.progress -= 1;
        sentry.routeIndex =
          (sentry.routeIndex + 1) % sentry.route.length;
      }

      const from = sentry.route[sentry.routeIndex];
      const to = sentry.route[(sentry.routeIndex + 1) % sentry.route.length];
      const dx = (to.x - from.x) * this.width;
      const dy = (to.y - from.y) * this.height;
      sentry.heading = Math.atan2(dy, dx);
      this.positionSentry(sentry);

      const detected = this.isObserverDetected(sentry);
      if (detected !== sentry.detected) {
        sentry.detected = detected;
        changed = true;
      }
    }

    if (changed && this.onSentryStateChange) {
      this.onSentryStateChange(this.getSentrySnapshot());
    }
  }

  isObserverDetected(sentry) {
    if (!this.observerPosition) {
      return false;
    }
    const dx = this.observerPosition.x - sentry.x;
    const dy = this.observerPosition.y - sentry.y;
    const distance = Math.hypot(dx, dy);
    if (distance > sentry.range) {
      return false;
    }
    const relativeAngle = Math.atan2(dy, dx);
    const difference = this.normalizeAngle(
      ((relativeAngle - sentry.heading) * 180) / Math.PI,
    );
    return Math.abs(difference) <= sentry.halfAngle;
  }

  setObserverPosition(x, y) {
    this.observerPosition =
      Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
  }

  getSafeCorridor() {
    return {
      x: this.width * 0.42,
      y: this.height * 0.73,
      width: this.width * 0.46,
      height: this.height * 0.12,
    };
  }

  updateObjective(deltaTime) {
    if (this.advancedMode) {
      this.updateAdvancedObjective(deltaTime);
      return;
    }
    const corridor = this.getSafeCorridor();
    const observer = this.observerPosition;
    const opticalPath = this.calculateIntroOpticalPath();
    const opticalPathSafe = this.isOpticalPathSafe(opticalPath);
    const aligned = opticalPath.aligned;
    const corridorSafe =
      opticalPathSafe && this.isCorridorSafeFromSentries(corridor);
    const inCorridor = Boolean(
      observer &&
        observer.x >= corridor.x &&
        observer.x <= corridor.x + corridor.width &&
        observer.y >= corridor.y &&
        observer.y <= corridor.y + corridor.height,
    );
    const detected = this.sentries.some((sentry) => sentry.detected);
    const previous = { ...this.objective };
    const previousDwellTenths = Math.floor(previous.corridorDwell * 10);

    if (aligned && corridorSafe && inCorridor && !detected) {
      this.objective.corridorDwell += Math.min(
        0.05,
        Math.max(0, deltaTime / 1000),
      );
    } else {
      this.objective.corridorDwell = Math.max(
        0,
        this.objective.corridorDwell -
          Math.min(0.05, Math.max(0, deltaTime / 1000)),
      );
    }

    this.objective.aligned = aligned;
    this.objective.inCorridor = inCorridor;
    this.objective.detected = detected;
    this.objective.corridorSafe = corridorSafe;
    this.objective.opticalPathSafe = opticalPathSafe;
    this.objective.completed =
      this.objective.completed ||
      (aligned &&
        corridorSafe &&
        inCorridor &&
        !detected &&
        this.objective.corridorDwell >= 1.5);

    this.updateLevelObjectives(opticalPathSafe, corridorSafe, inCorridor);

    if (
      previous.aligned !== this.objective.aligned ||
      previous.inCorridor !== this.objective.inCorridor ||
      previous.detected !== this.objective.detected ||
      previous.corridorSafe !== this.objective.corridorSafe ||
      previous.opticalPathSafe !== this.objective.opticalPathSafe ||
      previous.completed !== this.objective.completed ||
      (this.objective.inCorridor &&
        Math.floor(this.objective.corridorDwell * 10) !==
          previousDwellTenths)
    ) {
      this.onObjectiveStateChange?.(this.getObjectiveSnapshot());
    }
  }

  getObjectiveSnapshot() {
    return {
      ...this.objective,
      corridorDwell: Number(this.objective.corridorDwell.toFixed(2)),
      objectives: this.levelObjectives.map((objective) => ({ ...objective })),
      completedCorridors: this.completedCorridors.length,
      levelComplete: this.levelObjectives.every(
        (objective) => objective.completed,
      ),
    };
  }

  getAdvancedCorridorRect(corridor) {
    return {
      x: corridor.x * this.width,
      y: corridor.y * this.height,
      width: corridor.width * this.width,
      height: corridor.height * this.height,
    };
  }

  updateAdvancedObjective(deltaTime) {
    const validRails = this.railsAreValid();
    const pathSafe = this.isAdvancedOpticalPathSafe();
    const aligned = validRails && pathSafe;
    const repositionSafe =
      this.wind.intensity < 0.25 ||
      (this.components || []).every(
        (component) => Math.abs(component.rotation) <= 45,
      );
    const observer = this.observerPosition;
    const detected = this.sentries.some((sentry) => sentry.detected);
    let activeCorridor = null;

    for (const corridor of this.advancedCorridors) {
      const rect = this.getAdvancedCorridorRect(corridor);
      const inside =
        observer &&
        observer.x >= rect.x &&
        observer.x <= rect.x + rect.width &&
        observer.y >= rect.y &&
        observer.y <= rect.y + rect.height;
      if (inside) {
        activeCorridor = corridor;
      }
      if (inside && aligned && !detected) {
        corridor.dwell += Math.min(
          0.05,
          Math.max(0, deltaTime / 1000),
        );
      } else {
        corridor.dwell = Math.max(
          0,
          corridor.dwell -
            Math.min(0.05, Math.max(0, deltaTime / 1000)),
        );
      }
      corridor.discovered ||= inside;
      if (corridor.dwell >= 1.25 && !corridor.completed) {
        corridor.completed = true;
      }
    }

    const completedCount = this.advancedCorridors.filter(
      (corridor) => corridor.completed,
    ).length;
    const firstCorridorCompleted = completedCount >= 1;
    const secondCorridorCompleted = completedCount >= 2;
    if (this.advancedMode && firstCorridorCompleted && this.sentries.length === 1) {
      const scale = Math.min(1.1, Math.max(0.68, this.width / 1050));
      this.sentries.push({
        id: "sentry-east",
        name: "East Watch",
        route: [
          { x: 0.74, y: 0.58 },
          { x: 0.86, y: 0.58 },
          { x: 0.86, y: 0.66 },
          { x: 0.74, y: 0.66 },
        ],
        routeIndex: 0,
        progress: 0,
        speed: 0.020,
        range: 105 * scale,
        halfAngle: 28,
        heading: 0,
        detected: false,
      });
      this.positionSentry(this.sentries[this.sentries.length - 1]);
    }
    if (this.wind.active && secondCorridorCompleted) {
      this.wind.duration = 2.8;
      this.wind.intensity = Math.min(1, this.wind.intensity + 0.08);
    }
    if (secondCorridorCompleted) {
      for (const sentry of this.sentries) {
        sentry.speed = Math.min(0.032, sentry.speed + 0.001);
      }
    }
    this.objective.aligned = aligned;
    this.objective.inCorridor = Boolean(activeCorridor);
    this.objective.detected = detected;
    this.objective.corridorSafe = aligned && !detected;
    this.objective.opticalPathSafe = pathSafe;
    const safeCorridorsAvailable =
      this.advancedCorridors.some((corridor) => {
        const rect = this.getAdvancedCorridorRect(corridor);
        const points = [
          { x: rect.x, y: rect.y },
          { x: rect.x + rect.width, y: rect.y },
          { x: rect.x, y: rect.y + rect.height },
          { x: rect.x + rect.width, y: rect.y + rect.height },
        ];
        return points.every((point) =>
          this.sentries.every((sentry) => !this.isPointInSentryCone(point, sentry)),
        );
      });
    this.objective.completed =
      completedCount === this.advancedCorridors.length &&
      validRails &&
      pathSafe &&
      repositionSafe &&
      safeCorridorsAvailable &&
      !detected;
    this.completedCorridors = this.advancedCorridors
      .filter((corridor) => corridor.completed)
      .map((corridor) => corridor.id);
    this.levelObjectives = [
      {
        id: "coordinate-nodes",
        label: "Coordinate all four charged nodes",
        completed: validRails,
      },
      {
        id: "align-branches",
        label: "Align every prism branch",
        completed: aligned,
      },
      {
        id: "discover-corridors",
        label: "Discover all three safe corridors",
        completed: this.advancedCorridors.every(
          (corridor) => corridor.discovered,
        ),
      },
      {
        id: "complete-corridors",
        label: "Hold and complete all three corridors",
        completed: completedCount === this.advancedCorridors.length,
      },
    ];
    this.onObjectiveStateChange?.(this.getObjectiveSnapshot());
  }

  railsAreValid() {
    const nodes = this.components || [];
    if (nodes.length !== 4) {
      return false;
    }
    return nodes.every((node) => {
      const conflicts = nodes.filter(
        (other) =>
          other.id !== node.id &&
          other.rail === node.rail &&
          other.charge === node.charge,
      );
      return conflicts.length === 0;
    });
  }

  isAdvancedOpticalPathSafe() {
    const nodes = this.components || [];
    if (nodes.length !== 4) {
      return false;
    }
    const targets = nodes.slice(1);
    const directions = [];
    for (let index = 0; index < targets.length; index += 1) {
      directions.push(
        this.reflectDirection(
          { x: 1, y: 0 },
          nodes[index].rotation + targets[index].rotation,
        ),
      );
    }
    const expected = directions.every(
      (direction) =>
        Number.isFinite(direction.x) &&
        Number.isFinite(direction.y) &&
        Math.hypot(direction.x, direction.y) > 0.95,
    );
    const rotationsValid = nodes.every(
      (node) => Math.abs(node.rotation) <= 45,
    );
    return expected && rotationsValid;
  }

  drawAdvancedCorridors(context) {
    context.save();
    for (const corridor of this.advancedCorridors) {
      const rect = this.getAdvancedCorridorRect(corridor);
      const active = corridor.dwell > 0 && !this.objective.detected;
      context.fillStyle = corridor.completed
        ? "rgba(110, 240, 226, 0.24)"
        : active
          ? "rgba(110, 240, 226, 0.14)"
          : "rgba(255, 224, 178, 0.06)";
      context.strokeStyle = corridor.completed
        ? "rgba(110, 240, 226, 0.96)"
        : active
          ? "rgba(110, 240, 226, 0.72)"
          : "rgba(255, 224, 178, 0.42)";
      context.lineWidth = active || corridor.completed ? 2 : 1.5;
      context.setLineDash([8, 6]);
      context.fillRect(rect.x, rect.y, rect.width, rect.height);
      context.strokeRect(rect.x, rect.y, rect.width, rect.height);
      context.setLineDash([]);
      context.fillStyle = "rgba(255, 242, 214, 0.76)";
      context.font = "700 10px sans-serif";
      context.textAlign = "center";
      context.fillText(
        corridor.completed
          ? `${corridor.label} · COMPLETE`
          : corridor.discovered
            ? `${corridor.label} · HOLD`
            : corridor.label,
        rect.x + rect.width / 2,
        rect.y + rect.height / 2,
      );
      context.fillStyle = corridor.completed
        ? "#99f6e4"
        : corridor.discovered
          ? "#fff2d6"
          : "#d9ad75";
      context.beginPath();
      context.arc(
        rect.x + 10,
        rect.y + 10,
        corridor.completed ? 5 : 4,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
    context.restore();
  }

  updateLevelObjectives(opticalPathSafe, corridorSafe, inCorridor) {
    const byId = (id) =>
      this.levelObjectives.find((objective) => objective.id === id);
    byId("align-optics").completed = this.objective.aligned;
    byId("clear-optical-path").completed =
      this.objective.aligned && opticalPathSafe;
    byId("discover-corridor").completed =
      this.objective.aligned &&
      corridorSafe &&
      inCorridor &&
      this.objective.corridorDwell > 0;
    byId("hold-corridor").completed =
      this.objective.aligned &&
      corridorSafe &&
      inCorridor &&
      !this.objective.detected &&
      this.objective.corridorDwell >= 1.5;

    if (
      byId("hold-corridor").completed &&
      !this.completedCorridors.includes("intro-corridor")
    ) {
      this.completedCorridors.push("intro-corridor");
    }

    this.objective.corridorDwell = Math.min(
      this.objective.corridorDwell,
      1.5,
    );
  }

  drawSafeCorridor(context) {
    const corridor = this.getSafeCorridor();
    const active =
      this.objective.corridorSafe &&
      this.objective.inCorridor &&
      !this.objective.detected;
    const ready = this.objective.corridorSafe;
    context.save();
    context.fillStyle = active
      ? "rgba(110, 240, 226, 0.22)"
      : ready
        ? "rgba(110, 240, 226, 0.11)"
        : "rgba(239, 68, 68, 0.08)";
    context.strokeStyle = active
      ? "rgba(110, 240, 226, 0.96)"
      : ready
        ? "rgba(110, 240, 226, 0.58)"
        : "rgba(239, 68, 68, 0.62)";
    context.lineWidth = active ? 2 : 1.5;
    context.setLineDash([10, 7]);
    context.fillRect(corridor.x, corridor.y, corridor.width, corridor.height);
    context.strokeRect(corridor.x, corridor.y, corridor.width, corridor.height);
    context.setLineDash([]);
    context.fillStyle = active
      ? "rgba(224, 253, 249, 0.92)"
      : "rgba(224, 253, 249, 0.68)";
    context.font = "700 11px sans-serif";
    context.textAlign = "center";
    context.fillText(
      active
        ? "SAFE CORRIDOR · HOLD"
        : ready
          ? "SAFE CORRIDOR · OPTICAL PATH CLEAR"
          : "CORRIDOR OCCLUDED · ADJUST PRISMS",
      corridor.x + corridor.width / 2,
      corridor.y + corridor.height / 2,
    );
    context.restore();
  }

  getSentrySnapshot() {
    return this.sentries.map((sentry) => ({
      id: sentry.id,
      name: sentry.name,
      detected: sentry.detected,
      routeIndex: sentry.routeIndex,
      heading: sentry.heading,
    }));
  }

  drawSentryRoutes(context) {
    context.save();
    context.setLineDash([8, 7]);
    context.lineWidth = 1.5;
    context.strokeStyle = "rgba(255, 239, 211, 0.34)";
    for (const sentry of this.sentries) {
      context.beginPath();
      sentry.route.forEach((point, index) => {
        const x = point.x * this.width;
        const y = point.y * this.height;
        if (index === 0) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
      });
      context.closePath();
      context.stroke();
    }
    context.restore();
  }

  drawSentries(context) {
    const scale = Math.min(1.1, Math.max(0.68, this.width / 1050));
    context.save();
    for (const sentry of this.sentries) {
      context.save();
      const direction = { x: Math.cos(sentry.heading), y: Math.sin(sentry.heading) };
      const side = { x: -direction.y, y: direction.x };
      const coneLength = sentry.range;
      const coneHalfWidth =
        Math.tan((sentry.halfAngle * Math.PI) / 180) * coneLength;
      const endCenter = {
        x: sentry.x + direction.x * coneLength,
        y: sentry.y + direction.y * coneLength,
      };
      const left = {
        x: endCenter.x + side.x * coneHalfWidth,
        y: endCenter.y + side.y * coneHalfWidth,
      };
      const right = {
        x: endCenter.x - side.x * coneHalfWidth,
        y: endCenter.y - side.y * coneHalfWidth,
      };

      const zone = context.createLinearGradient(
        sentry.x,
        sentry.y,
        endCenter.x,
        endCenter.y,
      );
      zone.addColorStop(
        0,
        sentry.detected
          ? "rgba(239, 68, 68, 0.34)"
          : "rgba(251, 146, 60, 0.18)",
      );
      zone.addColorStop(1, "rgba(251, 146, 60, 0.03)");
      context.fillStyle = zone;
      context.beginPath();
      context.moveTo(sentry.x, sentry.y);
      context.lineTo(left.x, left.y);
      context.lineTo(right.x, right.y);
      context.closePath();
      context.fill();

      context.strokeStyle = sentry.detected
        ? "rgba(254, 202, 202, 0.98)"
        : "rgba(251, 146, 60, 0.72)";
      context.lineWidth = sentry.detected ? 2.4 : 1.4;
      context.beginPath();
      context.moveTo(sentry.x, sentry.y);
      context.lineTo(left.x, left.y);
      context.moveTo(sentry.x, sentry.y);
      context.lineTo(right.x, right.y);
      context.stroke();

      context.translate(sentry.x, sentry.y);
      context.rotate(sentry.heading);
      context.fillStyle = sentry.detected ? "#ef4444" : "#f59e0b";
      context.strokeStyle = "#fff1d6";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(13 * scale, 0);
      context.lineTo(-9 * scale, 9 * scale);
      context.lineTo(-5 * scale, 0);
      context.lineTo(-9 * scale, -9 * scale);
      context.closePath();
      context.fill();
      context.stroke();
      context.restore();
    }
    context.restore();
  }

  createTargets(width, height) {
    const scale = Math.min(1.15, Math.max(0.72, width / 1050));
    const baseY = height * 0.69;
    return [
      {
        id: "sun-gate",
        title: "The Sun Gate",
        copy: "A north-facing marker records the first light, with a split-circle glyph worn nearly smooth.",
        x: width * 0.31,
        y: baseY - 112 * scale,
        radius: 24 * scale,
      },
      {
        id: "keeper",
        title: "The Keeper",
        copy: "A central monolith is framed by twin ledges; its repeating seal suggests a measured passage.",
        x: width * 0.54,
        y: baseY - 162 * scale,
        radius: 24 * scale,
      },
      {
        id: "echo",
        title: "The Echo Wall",
        copy: "Parallel cuts on the eastern face produce a field record of sound, shadow, and returning light.",
        x: width * 0.78,
        y: baseY - 88 * scale,
        radius: 24 * scale,
      },
    ];
  }

  drawAtmosphere(context, width, height) {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#b96f42");
    sky.addColorStop(0.48, "#d8a06b");
    sky.addColorStop(1, "#5f3929");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    const glow = context.createRadialGradient(
      width * 0.72,
      height * 0.22,
      10,
      width * 0.72,
      height * 0.22,
      width * 0.42,
    );
    glow.addColorStop(0, "rgba(255, 224, 165, 0.72)");
    glow.addColorStop(0.45, "rgba(255, 190, 122, 0.16)");
    glow.addColorStop(1, "rgba(255, 190, 122, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    context.fillStyle = "rgba(78, 43, 31, 0.16)";
    context.beginPath();
    context.arc(width * 0.72, height * 0.22, Math.min(width, height) * 0.075, 0, Math.PI * 2);
    context.fill();

    const haze = context.createLinearGradient(0, height * 0.42, 0, height * 0.72);
    haze.addColorStop(0, "rgba(255, 223, 180, 0)");
    haze.addColorStop(0.55, "rgba(255, 223, 180, 0.22)");
    haze.addColorStop(1, "rgba(255, 223, 180, 0)");
    context.fillStyle = haze;
    context.fillRect(0, height * 0.42, width, height * 0.3);
  }

  drawDistantArchitecture(context, width, height) {
    const horizon = height * 0.53;
    context.fillStyle = "#7a4936";
    context.beginPath();
    context.moveTo(0, horizon + 8);
    context.lineTo(width * 0.13, horizon - 30);
    context.lineTo(width * 0.21, horizon - 14);
    context.lineTo(width * 0.31, horizon - 62);
    context.lineTo(width * 0.46, horizon - 18);
    context.lineTo(width * 0.61, horizon - 46);
    context.lineTo(width * 0.75, horizon - 10);
    context.lineTo(width * 0.88, horizon - 38);
    context.lineTo(width, horizon - 4);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();

    context.fillStyle = "#523129";
    context.fillRect(width * 0.08, horizon - 70, width * 0.18, 72);
    context.fillRect(width * 0.73, horizon - 92, width * 0.17, 94);
    context.fillStyle = "#39251f";
    context.fillRect(width * 0.13, horizon - 48, width * 0.055, 50);
    context.fillRect(width * 0.77, horizon - 67, width * 0.065, 69);
  }

  drawCourtyard(context, width, height) {
    const horizon = height * 0.53;
    const floor = context.createLinearGradient(0, horizon, 0, height);
    floor.addColorStop(0, "#a86f4d");
    floor.addColorStop(0.55, "#8d5940");
    floor.addColorStop(1, "#553426");
    context.fillStyle = floor;
    context.beginPath();
    context.moveTo(0, horizon);
    context.lineTo(width, horizon);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(58, 35, 28, 0.22)";
    context.lineWidth = 1;
    for (let i = 1; i < 9; i += 1) {
      const y = horizon + ((height - horizon) * i) / 9;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }
    for (let i = -8; i <= 8; i += 1) {
      context.beginPath();
      context.moveTo(width * 0.5 + i * width * 0.035, horizon);
      context.lineTo(width * 0.5 + i * width * 0.12, height);
      context.stroke();
    }
  }

  drawPlatforms(context, width, height) {
    const scale = Math.min(1.15, Math.max(0.72, width / 1050));
    const baseY = height * 0.69;
    const platforms = [
      { x: width * 0.31, width: 180 * scale, height: 22 * scale },
      { x: width * 0.54, width: 220 * scale, height: 26 * scale },
      { x: width * 0.78, width: 160 * scale, height: 20 * scale },
    ];

    for (const platform of platforms) {
      context.fillStyle = "#4c3027";
      context.fillRect(
        platform.x - platform.width / 2,
        baseY,
        platform.width,
        platform.height,
      );
      context.fillStyle = "#bb8058";
      context.fillRect(
        platform.x - platform.width / 2 - 8 * scale,
        baseY - 8 * scale,
        platform.width + 16 * scale,
        10 * scale,
      );
      context.strokeStyle = "rgba(255, 221, 175, 0.28)";
      context.beginPath();
      context.moveTo(platform.x - platform.width / 2, baseY - 8 * scale);
      context.lineTo(platform.x + platform.width / 2, baseY - 8 * scale);
      context.stroke();
    }

    context.fillStyle = "#59372b";
    context.fillRect(width * 0.06, baseY + 42 * scale, width * 0.88, 12 * scale);
  }

  drawMonoliths(context, width, height) {
    const scale = Math.min(1.15, Math.max(0.72, width / 1050));
    const baseY = height * 0.69;
    const monoliths = [
      { x: width * 0.31, w: 74 * scale, h: 178 * scale, lean: -0.03, glyph: "sun" },
      { x: width * 0.54, w: 92 * scale, h: 244 * scale, lean: 0.015, glyph: "keeper" },
      { x: width * 0.78, w: 68 * scale, h: 158 * scale, lean: 0.04, glyph: "echo" },
    ];

    for (const monolith of monoliths) {
      context.save();
      context.translate(monolith.x, baseY);
      context.rotate(monolith.lean);
      context.fillStyle = "#6f4432";
      context.fillRect(-monolith.w / 2 + 7, -monolith.h, monolith.w, monolith.h);
      context.fillStyle = "#bc8055";
      context.beginPath();
      context.moveTo(-monolith.w / 2, -monolith.h);
      context.lineTo(monolith.w * 0.34, -monolith.h - 12 * scale);
      context.lineTo(monolith.w / 2, -monolith.h + 5);
      context.lineTo(monolith.w / 2, 0);
      context.lineTo(-monolith.w / 2, 0);
      context.closePath();
      context.fill();

      context.fillStyle = "rgba(67, 39, 29, 0.22)";
      context.fillRect(monolith.w * 0.18, -monolith.h + 18 * scale, monolith.w * 0.18, monolith.h - 20 * scale);
      this.drawGlyph(context, monolith.glyph, monolith.w, monolith.h, scale);
      context.restore();
    }
  }

  drawPeriscope(context, width, height) {
    const scale = Math.min(1.1, Math.max(0.68, width / 1050));
    if (this.advancedMode) {
      this.drawAdvancedObservatory(context, scale);
      return;
    }
    const prism = this.components?.find((component) => component.id === "prism");
    const mirror = this.components?.find((component) => component.id === "mirror");

    this.drawIntroConnection(context, mirror, prism, scale);
    this.drawComponentStalk(context, mirror, scale);
    this.drawComponentStalk(context, prism, scale);
    this.drawComponent(context, mirror, scale, "mirror");
    this.drawComponent(context, prism, scale, "prism");
    this.drawNodeIndicators(context, mirror, prism, scale);
  }

  drawAdvancedObservatory(context, scale) {
    const nodes = this.components || [];
    const chargeColors = {
      positive: "#67e8f9",
      negative: "#fb923c",
      neutral: "#c4b5fd",
    };

    context.save();
    context.lineWidth = 3 * scale;
    context.lineCap = "round";
    for (let index = 0; index < nodes.length - 1; index += 1) {
      const from = nodes[index];
      const to = nodes[index + 1];
      const direction = this.reflectDirection(
        { x: 1, y: 0 },
        (from.rotation + to.rotation) / 2,
      );
      const end = {
        x: to.x - to.radius,
        y: to.y + direction.y * 22 * scale,
      };
      context.strokeStyle = chargeColors[from.charge];
      context.setLineDash([10 * scale, 6 * scale]);
      context.beginPath();
      context.moveTo(from.x + from.radius, from.y);
      context.lineTo(end.x, end.y);
      context.stroke();
      context.setLineDash([]);
      this.drawDirectionArrow(
        context,
        from.x + from.radius,
        from.y,
        end.x,
        end.y,
        scale,
      );
    }
    context.restore();

    for (const node of nodes) {
      this.drawComponentStalk(context, node, scale);
      this.drawComponent(context, node, scale, "prism");
    }
    this.drawNodeIndicators(context, ...nodes, scale);

    context.save();
    context.fillStyle = "rgba(224, 253, 249, 0.82)";
    context.font = `700 ${Math.max(10, 11 * scale)}px sans-serif`;
    context.textAlign = "center";
    context.fillText(
      "ADVANCED OBSERVATORY · INTERCONNECTED RAILS",
      this.width * 0.54,
      this.height * 0.19,
    );
    context.restore();
  }

  enableAdvancedMode() {
    this.advancedMode = true;
    this.components = this.createComponents(this.width, this.height);
    this.selectedComponent = "mirror";
    this.wind = {
      active: false,
      intensity: 0,
      elapsed: 0,
      nextGustAt: 8,
      duration: 2.4,
      gustEndsAt: 0,
      affectedComponentId: null,
    };
    this.completedCorridors = [];
    for (const corridor of this.advancedCorridors) {
      corridor.discovered = false;
      corridor.dwell = 0;
      corridor.completed = false;
    }
  }

  enableIntroMode() {
    this.advancedMode = false;
    this.components = this.createComponents(this.width, this.height);
    this.selectedComponent = "prism";
  }

  updateWind(deltaTime) {
    if (!this.advancedMode) {
      return;
    }
    const seconds = Math.min(0.05, Math.max(0, deltaTime / 1000));
    this.wind.elapsed += seconds;

    if (!this.wind.active && this.wind.elapsed >= this.wind.nextGustAt) {
      this.wind.active = true;
      this.wind.intensity = 0.45;
      this.wind.gustEndsAt = this.wind.elapsed + this.wind.duration;
      const nodeIds = (this.components || []).map((component) => component.id);
      this.wind.affectedComponentId =
        nodeIds[Math.floor(this.wind.elapsed) % nodeIds.length] || null;
    }

    if (this.wind.active) {
      const remaining = this.wind.gustEndsAt - this.wind.elapsed;
      this.wind.intensity = Math.max(
        0,
        Math.min(1, remaining / this.wind.duration),
      );
      const component = this.components?.find(
        (item) => item.id === this.wind.affectedComponentId,
      );
      if (component) {
        const disturbance = 2.5 * this.wind.intensity * seconds;
        component.rotation = this.clamp(
          component.rotation + disturbance,
          -45,
          45,
        );
        component.state = "gusted";
      }
      if (remaining <= 0) {
        this.wind.active = false;
        this.wind.intensity = 0;
        this.wind.nextGustAt = this.wind.elapsed + 10;
        this.wind.affectedComponentId = null;
        for (const node of this.components || []) {
          node.state =
            node.railState === "conflict" ? "conflict" : "active";
        }
      }
    }
  }

  drawWind(context) {
    if (!this.advancedMode) {
      return;
    }
    const width = this.width;
    const height = this.height;
    context.save();
    context.fillStyle = "rgba(38, 22, 15, 0.72)";
    context.strokeStyle = this.wind.active
      ? "rgba(251, 146, 60, 0.92)"
      : "rgba(255, 224, 178, 0.36)";
    context.lineWidth = 1;
    context.fillRect(width * 0.35, height * 0.08, width * 0.3, 28);
    context.strokeRect(width * 0.35, height * 0.08, width * 0.3, 28);
    context.fillStyle = this.wind.active
      ? "rgba(251, 146, 60, 0.92)"
      : "rgba(255, 224, 178, 0.64)";
    context.font = "700 10px sans-serif";
    context.textAlign = "center";
    context.fillText(
      this.wind.active
        ? `WIND GUST · ${Math.round(this.wind.intensity * 100)}%`
        : "WIND · CALM",
      width * 0.5,
      height * 0.08 + 18,
    );
    context.restore();
  }

  repositionPrisms() {
    if (!this.advancedMode) {
      return false;
    }
    for (const component of this.components || []) {
      component.rotation = this.clamp(component.rotation, -12, 12);
      component.state = "repositioned";
    }
    this.wind.active = false;
    this.wind.intensity = 0;
    this.wind.affectedComponentId = null;
    this.wind.nextGustAt = this.wind.elapsed + 6;
    return true;
  }

  clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  drawIntroConnection(context, first, second, scale) {
    if (!first || !second) {
      return;
    }
    const opticalPath = this.calculateIntroOpticalPath();
    const aligned = opticalPath.aligned;
    const pathSafe = this.isOpticalPathSafe(opticalPath);
    context.save();
    context.strokeStyle = pathSafe
      ? "rgba(110, 240, 226, 0.92)"
      : aligned
        ? "rgba(239, 68, 68, 0.92)"
        : "rgba(255, 173, 91, 0.72)";
    context.lineWidth = 3.2 * scale;
    context.setLineDash(pathSafe ? [] : [7 * scale, 7 * scale]);
    context.beginPath();
    context.moveTo(opticalPath.source.x, opticalPath.source.y);
    context.lineTo(opticalPath.mirrorHit.x, opticalPath.mirrorHit.y);
    context.moveTo(opticalPath.mirrorHit.x, opticalPath.mirrorHit.y);
    context.lineTo(opticalPath.prismHit.x, opticalPath.prismHit.y);
    context.moveTo(opticalPath.prismHit.x, opticalPath.prismHit.y);
    context.lineTo(opticalPath.exit.x, opticalPath.exit.y);
    context.stroke();
    context.setLineDash([]);
    this.drawDirectionArrow(
      context,
      opticalPath.source.x,
      opticalPath.source.y,
      opticalPath.mirrorHit.x,
      opticalPath.mirrorHit.y,
      scale,
    );
    this.drawDirectionArrow(
      context,
      opticalPath.mirrorHit.x,
      opticalPath.mirrorHit.y,
      opticalPath.prismHit.x,
      opticalPath.prismHit.y,
      scale,
    );
    this.drawDirectionArrow(
      context,
      opticalPath.prismHit.x,
      opticalPath.prismHit.y,
      opticalPath.exit.x,
      opticalPath.exit.y,
      scale,
    );
    context.fillStyle = pathSafe
      ? "rgba(110, 240, 226, 0.88)"
      : aligned
        ? "rgba(254, 202, 202, 0.94)"
        : "rgba(255, 173, 91, 0.88)";
    context.font = `700 ${Math.max(9, 10 * scale)}px sans-serif`;
    context.textAlign = "center";
    context.fillText(
      pathSafe
        ? "OPTICAL PATH CLEARS SENTRY"
        : aligned
          ? "PATH BLOCKED BY SENTRY"
          : "ADJUST BOTH PRISM ANGLES",
      (first.x + second.x) / 2,
      (first.y + second.y) / 2 - 48 * scale,
    );
    context.restore();
  }

  calculateIntroOpticalPath() {
    const mirror = this.components?.find((component) => component.id === "mirror");
    const prism = this.components?.find((component) => component.id === "prism");
    if (!mirror || !prism) {
      return {
        aligned: false,
        source: { x: 0, y: 0 },
        mirrorHit: { x: 0, y: 0 },
        prismHit: { x: 0, y: 0 },
        exit: { x: 0, y: 0 },
        segments: [],
      };
    }

    const source = { x: mirror.x - mirror.radius, y: mirror.y };
    const mirrorEntry = { x: mirror.x - mirror.radius, y: mirror.y };
    const incoming = { x: 1, y: 0 };
    const mirrorDirection = this.reflectDirection(
      incoming,
      mirror.rotation,
    );
    const prismHit = this.rayCircleIntersection(
      mirrorEntry,
      mirrorDirection,
      prism,
    );
    const prismEntry = prismHit ?? this.rayBoundaryPoint(
      mirrorEntry,
      mirrorDirection,
    );
    const prismDirection = prismHit
      ? this.reflectDirection(mirrorDirection, prism.rotation)
      : mirrorDirection;
    const exit = prismHit
      ? this.rayBoundaryPoint(prismEntry, prismDirection)
      : prismEntry;
    const segments = [
      { from: source, to: mirrorEntry },
      { from: mirrorEntry, to: prismEntry },
      { from: prismEntry, to: exit },
    ];
    const mirrorAngleError = Math.abs(this.normalizeAngle(mirror.rotation - 17));
    const prismAngleError = Math.abs(this.normalizeAngle(prism.rotation - 17));
    return {
      aligned:
        Boolean(prismHit) &&
        mirrorAngleError <= 8 &&
        prismAngleError <= 8,
      source,
      mirrorEntry,
      mirrorHit: mirrorEntry,
      prismHit: prismEntry,
      exit,
      segments,
    };
  }

  isOpticalPathSafe(path) {
    if (!path.aligned) {
      return false;
    }
    return path.segments.every((segment) =>
      this.sentries.every(
        (sentry) =>
          !this.segmentIntersectsSentryCone(segment.from, segment.to, sentry),
      ),
    );
  }

  isCorridorSafeFromSentries(corridor) {
    const points = [
      { x: corridor.x, y: corridor.y },
      { x: corridor.x + corridor.width, y: corridor.y },
      { x: corridor.x, y: corridor.y + corridor.height },
      { x: corridor.x + corridor.width, y: corridor.y + corridor.height },
      {
        x: corridor.x + corridor.width / 2,
        y: corridor.y + corridor.height / 2,
      },
    ];
    return this.sentries.every((sentry) =>
      points.every((point) => !this.isPointInSentryCone(point, sentry)),
    );
  }

  isPointInSentryCone(point, sentry) {
    const dx = point.x - sentry.x;
    const dy = point.y - sentry.y;
    const distance = Math.hypot(dx, dy);
    if (distance > sentry.range) {
      return false;
    }
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    return (
      Math.abs(this.normalizeAngle(angle - (sentry.heading * 180) / Math.PI)) <=
      sentry.halfAngle
    );
  }

  segmentIntersectsSentryCone(from, to, sentry) {
    const direction = {
      x: Math.cos(sentry.heading),
      y: Math.sin(sentry.heading),
    };
    const side = { x: -direction.y, y: direction.x };
    const coneLength = sentry.range;
    const coneHalfWidth =
      Math.tan((sentry.halfAngle * Math.PI) / 180) * coneLength;
    const endCenter = {
      x: sentry.x + direction.x * coneLength,
      y: sentry.y + direction.y * coneLength,
    };
    const left = {
      x: endCenter.x + side.x * coneHalfWidth,
      y: endCenter.y + side.y * coneHalfWidth,
    };
    const right = {
      x: endCenter.x - side.x * coneHalfWidth,
      y: endCenter.y - side.y * coneHalfWidth,
    };
    const sentryPoint = { x: sentry.x, y: sentry.y };
    return (
      this.isPointInSentryCone(from, sentry) ||
      this.isPointInSentryCone(to, sentry) ||
      this.segmentIntersectsSegment(from, to, sentryPoint, left) ||
      this.segmentIntersectsSegment(from, to, sentryPoint, right) ||
      this.segmentIntersectsSegment(from, to, left, right)
    );
  }

  segmentIntersectsSegment(a, b, c, d) {
    const cross = (p, q, r) =>
      (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    const denominator = cross(a, b, c) * cross(a, b, d);
    const reverseDenominator = cross(c, d, a) * cross(c, d, b);
    return denominator <= 0 && reverseDenominator <= 0;
  }

  drawNodeIndicators(context, ...components) {
    const scale = components.pop();
    const chargeColors = {
      positive: "#67e8f9",
      neutral: "#c4b5fd",
      negative: "#fb923c",
    };

    for (const component of components) {
      const color = chargeColors[component.charge];
      const selected = component.id === this.selectedComponent;
      const conflict = this.getRailConflicts().some(
        (nodeId) => nodeId === component.id,
      );
      context.save();
      context.fillStyle = conflict ? "#ef4444" : color;
      context.strokeStyle = selected
        ? "#fff2d6"
        : conflict
          ? "#ef4444"
          : color;
      context.lineWidth = selected || conflict ? 2 : 1;
      context.beginPath();
      context.arc(
        component.x + component.radius * 0.72,
        component.y - component.radius * 0.72,
        7 * scale,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.stroke();
      context.fillStyle = "#26170f";
      context.font = `700 ${Math.max(8, 9 * scale)}px sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(
        component.charge === "positive"
          ? "+"
          : component.charge === "negative"
            ? "-"
            : "0",
        component.x + component.radius * 0.72,
        component.y - component.radius * 0.72,
      );
      context.textBaseline = "alphabetic";
      context.fillStyle = "rgba(255, 242, 214, 0.82)";
      context.font = `${Math.max(8, 9 * scale)}px sans-serif`;
      context.fillText(
        `${component.identity} · ${component.rail}`,
        component.x,
        component.y - component.radius - 16 * scale,
      );
      if (conflict) {
        context.fillStyle = "#fecaca";
        context.fillText(
          "CHARGE CONFLICT",
          component.x,
          component.y - component.radius - 30 * scale,
        );
      }
      context.restore();
    }
  }

  drawComponentStalk(context, component, scale) {
    if (!component) {
      return;
    }

    const stalkWidth = 7 * scale;
    const stalkTop = component.y + component.radius * 0.72;
    const stalkBottom = component.y + 66 * scale;
    context.save();
    context.strokeStyle = "rgba(255, 224, 178, 0.52)";
    context.fillStyle = "rgba(62, 38, 29, 0.88)";
    context.lineWidth = 2 * scale;
    context.beginPath();
    context.moveTo(component.x - stalkWidth / 2, stalkTop);
    context.lineTo(component.x - stalkWidth / 2, stalkBottom);
    context.lineTo(component.x + stalkWidth / 2, stalkBottom);
    context.lineTo(component.x + stalkWidth / 2, stalkTop);
    context.closePath();
    context.fill();
    context.stroke();

    context.beginPath();
    context.ellipse(
      component.x,
      stalkBottom,
      24 * scale,
      7 * scale,
      0,
      0,
      Math.PI * 2,
    );
    context.fill();
    context.stroke();
    context.restore();
  }

  drawOpticalNetwork(context, mirror, prism, eyepiece, scale) {
    if (!mirror || !prism || !eyepiece) {
      return;
    }

    const path = this.calculateOpticalPath(mirror, prism, eyepiece);
    const sourceX = mirror.x - 76 * scale;
    const sourceY = mirror.y;
    const {
      mirrorEntry,
      prismEntry,
      prismExit,
      aligned,
    } = path;
    const railConflicts = this.getRailConflicts();
    const hasRailConflict = railConflicts.length > 0;

    context.save();
    context.lineCap = "round";
    context.lineWidth = 3.2 * scale;
    context.strokeStyle = hasRailConflict
      ? "rgba(239, 68, 68, 0.94)"
      : aligned
        ? "rgba(110, 240, 226, 0.92)"
        : "rgba(255, 173, 91, 0.72)";
    context.setLineDash(aligned && !hasRailConflict ? [] : [7 * scale, 7 * scale]);

    context.beginPath();
    context.moveTo(sourceX, sourceY);
    context.lineTo(mirrorEntry.x, mirrorEntry.y);
    context.moveTo(mirrorEntry.x, mirrorEntry.y);
    context.lineTo(prismEntry.x, prismEntry.y);
    context.moveTo(prismEntry.x, prismEntry.y);
    context.lineTo(prismExit.x, prismExit.y);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = "#fff2d6";
    context.beginPath();
    context.arc(sourceX, sourceY, 5 * scale, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(255, 242, 214, 0.72)";
    context.beginPath();
    context.arc(sourceX, sourceY, 10 * scale, 0, Math.PI * 2);
    context.stroke();

    this.drawDirectionArrow(
      context,
      sourceX,
      sourceY,
      mirrorEntry.x,
      mirrorEntry.y,
      scale,
    );
    this.drawDirectionArrow(
      context,
      mirrorEntry.x,
      mirrorEntry.y,
      prismEntry.x,
      prismEntry.y,
      scale,
    );
    this.drawDirectionArrow(
      context,
      prismEntry.x,
      prismEntry.y,
      prismExit.x,
      prismExit.y,
      scale,
    );

    context.fillStyle = hasRailConflict
      ? "rgba(254, 202, 202, 0.94)"
      : aligned
        ? "rgba(110, 240, 226, 0.88)"
        : "rgba(255, 173, 91, 0.88)";
    context.font = `700 ${Math.max(9, 10 * scale)}px sans-serif`;
    context.textAlign = "center";
    context.fillText(
      hasRailConflict
        ? "RAIL CHARGE CONFLICT"
        : aligned
          ? "NETWORK ALIGNED"
          : "BEAM OUT OF ALIGNMENT",
      prism.x,
      prism.y - 58 * scale,
    );
    context.restore();
  }

  calculateOpticalPath(mirror, prism, eyepiece) {
    const mirrorEntry = { x: mirror.x - mirror.radius, y: mirror.y };
    const mirrorDirection = this.reflectDirection(
      { x: 1, y: 0 },
      mirror.rotation + mirror.surfaceAngle,
    );
    const mirrorHit = this.rayCircleIntersection(
      mirrorEntry,
      mirrorDirection,
      prism,
    );
    const prismEntry = mirrorHit ?? this.rayBoundaryPoint(
      mirrorEntry,
      mirrorDirection,
    );
    const prismDirection = this.reflectDirection(
      mirrorDirection,
      prism.rotation + prism.surfaceAngle,
    );
    const prismHit = this.rayCircleIntersection(
      prismEntry,
      prismDirection,
      eyepiece,
    );
    const prismExit = prismHit ?? this.rayBoundaryPoint(
      prismEntry,
      prismDirection,
    );
    const incomingAngle = (Math.atan2(prismDirection.y, prismDirection.x) * 180) / Math.PI;
    const eyeAccepted =
      prismHit !== null &&
      Math.abs(this.normalizeAngle(incomingAngle - eyepiece.rotation)) <= 45;
    return {
      mirrorEntry,
      prismEntry,
      prismExit,
      aligned: Boolean(mirrorHit && prismHit && eyeAccepted),
    };
  }

  reflectDirection(direction, surfaceAngleDegrees) {
    const angle = (surfaceAngleDegrees * Math.PI) / 180;
    const normal = { x: -Math.sin(angle), y: Math.cos(angle) };
    const dot = direction.x * normal.x + direction.y * normal.y;
    return {
      x: direction.x - 2 * dot * normal.x,
      y: direction.y - 2 * dot * normal.y,
    };
  }

  rayCircleIntersection(origin, direction, component) {
    const offsetX = origin.x - component.x;
    const offsetY = origin.y - component.y;
    const b = 2 * (offsetX * direction.x + offsetY * direction.y);
    const c =
      offsetX * offsetX +
      offsetY * offsetY -
      component.radius * component.radius;
    const discriminant = b * b - 4 * c;
    if (discriminant < 0) {
      return null;
    }
    const root = Math.sqrt(discriminant);
    const distances = [(-b - root) / 2, (-b + root) / 2].filter(
      (distance) => distance > 0.1,
    );
    const distance = Math.min(...distances);
    if (!Number.isFinite(distance)) {
      return null;
    }
    return {
      x: origin.x + direction.x * distance,
      y: origin.y + direction.y * distance,
    };
  }

  rayBoundaryDistance(origin, direction, width, height) {
    const distances = [];
    if (direction.x > 0) {
      distances.push((width - origin.x) / direction.x);
    } else if (direction.x < 0) {
      distances.push(-origin.x / direction.x);
    }
    if (direction.y > 0) {
      distances.push((height - origin.y) / direction.y);
    } else if (direction.y < 0) {
      distances.push(-origin.y / direction.y);
    }
    return Math.max(
      1,
      Math.min(...distances.filter((distance) => distance > 0)),
    );
  }

  rayBoundaryPoint(origin, direction) {
    const distance = this.rayBoundaryDistance(
      origin,
      direction,
      this.width,
      this.height,
    );
    return {
      x: origin.x + direction.x * distance,
      y: origin.y + direction.y * distance,
    };
  }

  normalizeAngle(angle) {
    return ((angle + 180) % 360) - 180;
  }

  isNetworkAligned() {
    return this.calculateIntroOpticalPath().aligned;
  }

  drawDirectionArrow(context, fromX, fromY, toX, toY, scale) {
    const angle = Math.atan2(toY - fromY, toX - fromX);
    const midpointX = (fromX + toX) / 2;
    const midpointY = (fromY + toY) / 2;
    const arrowSize = 7 * scale;
    context.save();
    context.fillStyle = context.strokeStyle;
    context.beginPath();
    context.moveTo(midpointX, midpointY);
    context.lineTo(
      midpointX - Math.cos(angle - Math.PI / 6) * arrowSize,
      midpointY - Math.sin(angle - Math.PI / 6) * arrowSize,
    );
    context.lineTo(
      midpointX - Math.cos(angle + Math.PI / 6) * arrowSize,
      midpointY - Math.sin(angle + Math.PI / 6) * arrowSize,
    );
    context.closePath();
    context.fill();
    context.restore();
  }

  drawComponent(context, component, scale, type) {
    if (!component) {
      return;
    }

    const selected = component.id === this.selectedComponent;
    const hovered = component.id === this.hoveredComponent;
    context.save();
    context.translate(component.x, component.y);
    context.rotate((component.rotation * Math.PI) / 180);
    context.lineWidth = selected ? 2.2 : 1.4;
    context.strokeStyle = selected
      ? "#fff2d6"
      : hovered
        ? "rgba(255, 242, 214, 0.92)"
        : "rgba(255, 224, 178, 0.68)";
    context.fillStyle =
      type === "prism"
        ? "rgba(114, 207, 207, 0.42)"
        : "rgba(56, 35, 27, 0.72)";

    if (type === "prism") {
      context.beginPath();
      context.moveTo(0, -34 * scale);
      context.lineTo(30 * scale, 0);
      context.lineTo(0, 34 * scale);
      context.lineTo(-30 * scale, 0);
      context.closePath();
      context.fill();
      context.stroke();
      context.beginPath();
      context.moveTo(-18 * scale, -10 * scale);
      context.lineTo(18 * scale, 10 * scale);
      context.stroke();
    } else if (type === "mirror") {
      context.beginPath();
      context.moveTo(-24 * scale, -17 * scale);
      context.lineTo(24 * scale, -17 * scale);
      context.lineTo(17 * scale, 17 * scale);
      context.lineTo(-17 * scale, 17 * scale);
      context.closePath();
      context.fill();
      context.stroke();
    } else {
      context.beginPath();
      context.ellipse(0, 0, 24 * scale, 18 * scale, 0, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.beginPath();
      context.ellipse(0, 0, 12 * scale, 9 * scale, 0, 0, Math.PI * 2);
      context.stroke();
    }

    context.restore();

    if (selected || hovered) {
      context.save();
      context.strokeStyle = selected
        ? "rgba(255, 242, 214, 0.72)"
        : "rgba(255, 242, 214, 0.42)";
      context.lineWidth = 1;
      context.setLineDash([4, 4]);
      context.beginPath();
      context.arc(component.x, component.y, component.radius, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }

    context.save();
    context.fillStyle = "rgba(255, 242, 214, 0.76)";
    context.font = `${Math.max(10, 11 * scale)}px sans-serif`;
    context.textAlign = "center";
    context.fillText(component.label, component.x, component.y + component.radius + 18 * scale);
    context.restore();
  }

  drawGlyph(context, glyph, width, height, scale) {
    const glyphY = -height * 0.58;
    context.save();
    context.strokeStyle = "#4c3027";
    context.fillStyle = "#4c3027";
    context.lineWidth = 2.2 * scale;
    context.lineCap = "round";

    if (glyph === "sun") {
      context.beginPath();
      context.arc(0, glyphY, 15 * scale, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(0, glyphY - 24 * scale);
      context.lineTo(0, glyphY - 32 * scale);
      context.moveTo(0, glyphY + 24 * scale);
      context.lineTo(0, glyphY + 32 * scale);
      context.moveTo(-24 * scale, glyphY);
      context.lineTo(-32 * scale, glyphY);
      context.moveTo(24 * scale, glyphY);
      context.lineTo(32 * scale, glyphY);
      context.stroke();
    } else if (glyph === "keeper") {
      context.beginPath();
      context.moveTo(-16 * scale, glyphY - 26 * scale);
      context.lineTo(16 * scale, glyphY - 26 * scale);
      context.lineTo(22 * scale, glyphY);
      context.lineTo(0, glyphY + 28 * scale);
      context.lineTo(-22 * scale, glyphY);
      context.closePath();
      context.stroke();
      context.beginPath();
      context.moveTo(-10 * scale, glyphY - 8 * scale);
      context.lineTo(10 * scale, glyphY - 8 * scale);
      context.moveTo(0, glyphY - 18 * scale);
      context.lineTo(0, glyphY + 18 * scale);
      context.stroke();
    } else {
      for (let i = -2; i <= 2; i += 1) {
        context.beginPath();
        context.moveTo(-18 * scale, glyphY + i * 11 * scale);
        context.lineTo(18 * scale, glyphY + i * 11 * scale);
        context.stroke();
      }
      context.beginPath();
      context.moveTo(0, glyphY - 30 * scale);
      context.lineTo(0, glyphY + 30 * scale);
      context.stroke();
    }

    context.restore();
  }

  drawAmbientDetails(context, width, height) {
    const time = 0;
    context.fillStyle = "rgba(255, 224, 177, 0.42)";
    for (let i = 0; i < 18; i += 1) {
      const x = (Math.sin(i * 91.7 + time) * 0.5 + 0.5) * width;
      const y = height * (0.48 + ((i * 37) % 31) / 100);
      context.beginPath();
      context.arc(x, y, i % 3 === 0 ? 1.3 : 0.7, 0, Math.PI * 2);
      context.fill();
    }

    for (const target of this.targets || []) {
      const active = target.id === this.activeTarget;
      const hover = target.id === this.hoveredTarget;
      const radius = target.radius * (active ? 1.18 : hover ? 1.08 : 1);
      context.save();
      context.strokeStyle = active
        ? "#fff2d6"
        : hover
          ? "rgba(255, 242, 214, 0.9)"
          : "rgba(255, 232, 190, 0.68)";
      context.fillStyle = active
        ? "rgba(255, 242, 214, 0.18)"
        : "rgba(38, 22, 15, 0.28)";
      context.lineWidth = active ? 2 : 1;
      context.beginPath();
      context.arc(target.x, target.y, radius, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.beginPath();
      context.moveTo(target.x - 5, target.y);
      context.lineTo(target.x + 5, target.y);
      context.moveTo(target.x, target.y - 5);
      context.lineTo(target.x, target.y + 5);
      context.stroke();
      context.restore();
    }
  }

  setPointer(x, y) {
    this.hoveredComponent =
      this.components?.find(
        (component) =>
          Math.hypot(x - component.x, y - component.y) <= component.radius * 1.15,
      )?.id ?? null;
    this.hoveredTarget =
      this.hoveredComponent === null
        ? (this.targets?.find(
            (target) =>
              Math.hypot(x - target.x, y - target.y) <=
              target.radius * 1.45,
          )?.id ?? null)
        : null;
    return this.hoveredComponent ?? this.hoveredTarget;
  }

  selectPointer(x, y) {
    const component = this.components?.find(
      (item) => Math.hypot(x - item.x, y - item.y) <= item.radius * 1.15,
    );
    if (component) {
      this.selectedComponent = component.id;
      this.activeTarget = null;
      return component;
    }

    const target = this.targets?.find(
      (item) => Math.hypot(x - item.x, y - item.y) <= item.radius * 1.45,
    );
    if (target) {
      this.activeTarget = target.id;
    }
    return target ?? null;
  }

  adjustComponent(componentId, delta) {
    const component = this.components?.find(
      (item) => item.id === componentId,
    );
    if (!component) {
      return null;
    }

    component.rotation = ((component.rotation + delta + 180) % 360) - 180;
    this.selectedComponent = component.id;
    component.state =
      Math.abs(component.rotation) > 45 ? "out-of-phase" : "active";
    this.updateConnectedRailState(component);
    return component;
  }

  selectComponent(componentId) {
    if (!this.components?.some((component) => component.id === componentId)) {
      return null;
    }
    this.selectedComponent = componentId;
    this.activeTarget = null;
    const component = this.components.find((item) => item.id === componentId);
    if (component) {
      component.state = "active";
    }
    return component;
  }

  updateConnectedRailState(component) {
    const state = component.state;
    for (const node of this.components || []) {
      node.railState =
        node.rail === component.rail
          ? state
          : node.railState || "standby";
    }

    getRailConflicts() {
      const conflicts = new Set();
      for (let index = 0; index < (this.components || []).length; index += 1) {
        const node = this.components[index];
        for (let otherIndex = index + 1; otherIndex < this.components.length; otherIndex += 1) {
          const other = this.components[otherIndex];
          if (node.rail === other.rail && node.charge === other.charge) {
            conflicts.add(node.id);
            conflicts.add(other.id);
          }
        }
      }
      return [...conflicts];
    }

    assignNodeRail(componentId, rail) {
      const component = this.components?.find((item) => item.id === componentId);
      const validRails = ["RAIL-A", "RAIL-B", "RAIL-C", "RAIL-D"];
      if (!component || !validRails.includes(rail)) {
        return {
          accepted: false,
          reason: "Invalid node or rail assignment.",
        };
      }

      const conflictingNode = this.components.find(
        (node) =>
          node.id !== componentId &&
          node.rail === rail &&
          node.charge === component.charge,
      );
      if (conflictingNode) {
        component.railState = "conflict";
        return {
          accepted: false,
          reason: `${component.identity} and ${conflictingNode.identity} cannot share ${rail}.`,
          conflictingNodeId: conflictingNode.id,
        };
      }

      component.rail = rail;
      component.state = "active";
      component.railState = "active";
      this.updateConnectedRailState(component);
      return {
        accepted: true,
        reason: `${component.identity} assigned to ${rail}.`,
      };
    }
  }

  getNodeSnapshot() {
    return (this.components || []).map((component) => ({
      id: component.id,
      identity: component.identity,
      charge: component.charge,
      rail: component.rail,
      state: component.state,
      railState: component.railState || component.state,
      rotation: component.rotation,
      conflict: this.getRailConflicts().includes(component.id),
    }));
  }

  beginComponentDrag(x, y) {
    const component = this.components?.find(
      (item) => Math.hypot(x - item.x, y - item.y) <= item.radius * 1.15,
    );
    if (!component) {
      return null;
    }
    this.dragState = {
      componentId: component.id,
      pointerId: null,
      lastX: x,
    };
    this.selectedComponent = component.id;
    return component;
  }

  dragComponent(x) {
    if (!this.dragState) {
      return null;
    }
    const component = this.components.find(
      (item) => item.id === this.dragState.componentId,
    );
    if (!component) {
      return null;
    }
    const delta = x - this.dragState.lastX;
    this.dragState.lastX = x;
    component.rotation = ((component.rotation + delta * 0.6 + 180) % 360) - 180;
    return component;
  }

  endComponentDrag() {
    this.dragState = null;
  }
}
