import { CanvasRuntime } from "./canvas/CanvasRuntime.js";
import { GridScene } from "./canvas/GridScene.js";

const canvas = document.querySelector("#periscope-canvas");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Periscope canvas was not found.");
}

const sentryStatus = document.querySelector("#sentry-status");
const objectiveStatus = document.querySelector("#objective-status");
const victoryScreen = document.querySelector("#victory-screen");
const victorySummary = document.querySelector("#victory-summary");
const completedCorridorCount = document.querySelector(
  "#completed-corridor-count",
);
const objectiveChecklist = document.querySelector("#objective-checklist");
const victoryClose = document.querySelector("#victory-close");
let scene;

const LEVEL_STORAGE_KEY = "glyph-periscope:level-1";

function loadLevelProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(LEVEL_STORAGE_KEY) || "null");
    return saved?.levelComplete === true ? saved : null;
  } catch {
    return null;
  }
}

function saveLevelProgress(snapshot) {
  if (!snapshot.levelComplete) {
    return;
  }
  localStorage.setItem(
    LEVEL_STORAGE_KEY,
    JSON.stringify({
      levelComplete: true,
      completedCorridors: snapshot.completedCorridors,
      objectives: snapshot.objectives,
      completedAt: new Date().toISOString(),
    }),
  );
}

function showVictory(snapshot) {
  if (!victoryScreen || !victorySummary || !completedCorridorCount) {
    return;
  }
  victorySummary.textContent =
    "Both prism stalks were aligned, the reflected path avoided the sentry, and the safe corridor was held.";
  completedCorridorCount.textContent =
    `${snapshot.completedCorridors} corridor completed`;
  victoryScreen.hidden = false;
  canvas.setAttribute("aria-disabled", "true");
}

function updateSentryStatus(snapshot) {
  if (!sentryStatus) {
    return;
  }
  const detected = snapshot.filter((sentry) => sentry.detected);
  sentryStatus.textContent = detected.length
    ? `${detected.map((sentry) => sentry.name).join(", ")} detected`
    : "North Watch · patrol clear";
  sentryStatus.classList.toggle("is-detected", detected.length > 0);
}

function updateObjectiveStatus(snapshot) {
  if (!objectiveStatus) {
    return;
  }
  if (snapshot.completed) {
    objectiveStatus.textContent =
      "Objective complete · beam aligned and safe corridor held";
  } else if (snapshot.detected) {
    objectiveStatus.textContent =
      "Sentry detected · leave the orange cone and try again";
  } else if (snapshot.aligned && snapshot.inCorridor) {
    objectiveStatus.textContent =
      `Safe corridor · hold position ${Math.round(snapshot.corridorDwell * 10) / 10}s / 1.5s`;
  } else if (snapshot.aligned) {
    objectiveStatus.textContent = snapshot.corridorSafe
      ? "Beam clears the sentry · move to the highlighted lower corridor"
      : "Beam aligned · corridor blocked; adjust reflected paths";
  } else {
    objectiveStatus.textContent =
      "Rotate both prism stalks until the optical connection is cyan";
  }
  objectiveStatus.classList.toggle(
    "is-detected",
    snapshot.detected && !snapshot.completed,
  );

  if (objectiveChecklist) {
    objectiveChecklist.replaceChildren(
      ...snapshot.objectives.map((objective) => {
        const item = document.createElement("li");
        item.textContent = `${objective.completed ? "Complete" : "Pending"} · ${objective.label}`;
        item.className = objective.completed ? "is-complete" : "";
        return item;
      }),
    );
  }

  saveLevelProgress(snapshot);
  if (snapshot.levelComplete) {
    showVictory(snapshot);
  }
}

scene = new GridScene(updateSentryStatus, updateObjectiveStatus);
const runtime = new CanvasRuntime({
  canvas,
  scene,
});

runtime.init();

const savedProgress = loadLevelProgress();
if (savedProgress && victoryScreen) {
  victorySummary.textContent =
    "Saved Level 1 completion restored. The introductory corridor remains verified.";
  completedCorridorCount.textContent =
    `${savedProgress.completedCorridors} corridor completed`;
  victoryScreen.hidden = false;
  canvas.setAttribute("aria-disabled", "true");
}

victoryClose?.addEventListener("click", () => {
  if (victoryScreen) {
    victoryScreen.hidden = true;
  }
  canvas.removeAttribute("aria-disabled");
  canvas.focus({ preventScroll: true });
});

const title = document.querySelector("#observation-title");
const copy = document.querySelector("#observation-copy");
const componentStatus = document.querySelector("#component-status");
const nodeStateList = document.querySelector("#node-state-list");
const componentButtons = Array.from(
  document.querySelectorAll("[data-component]"),
);
const adjustmentButtons = Array.from(
  document.querySelectorAll("[data-adjust]"),
);
const railAssignments = Array.from(
  document.querySelectorAll("[data-node-rail]"),
);
let pointerState = null;

function updateNodeStateList() {
  if (!nodeStateList) {
    return;
  }
  const nodes = runtime.scene.getNodeSnapshot();
  for (const select of railAssignments) {
    const node = nodes.find(
      (item) => item.id === select.dataset.nodeRail,
    );
    if (node) {
      select.value = node.rail;
    }
  }
  nodeStateList.replaceChildren(
    ...nodes.map((node) => {
      const item = document.createElement("span");
      item.textContent =
        `${node.identity} · ${node.rail} · ${node.charge === "positive" ? "+" : node.charge === "negative" ? "-" : "0"} · ${node.state}`;
      item.title =
        `${node.identity}: ${node.charge} charge, ${node.rail}, ${node.state}, ${Math.round(node.rotation)} degrees`;
      item.style.color = node.conflict
        ? "#fecaca"
        : node.charge === "positive"
          ? "#67e8f9"
          : node.charge === "negative"
            ? "#fb923c"
            : "#c4b5fd";
      return item;
    }),
  );
}

function canvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top,
  };
}

function updateComponentStatus() {
  const component = runtime.scene.components?.find(
    (item) => item.id === runtime.scene.selectedComponent,
  );
  if (!component || !componentStatus) {
    return;
  }
  componentStatus.textContent =
    `${component.label} selected · ${Math.round(component.rotation)}° · ${
      runtime.scene.isNetworkAligned()
        ? "Optical network aligned"
        : "Beam out of alignment"
    }`;
  componentButtons.forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.component === component.id),
    );
  });
  updateNodeStateList();
}

canvas.addEventListener("pointermove", (event) => {
  const point = canvasPoint(event);
  runtime.scene.setObserverPosition(point.x, point.y);
  if (pointerState?.pointerId === event.pointerId) {
    const component = runtime.scene.dragComponent(point.x);
    if (component) {
      updateComponentStatus();
      event.preventDefault();
    }
    return;
  }

  const hovered = runtime.scene.setPointer(point.x, point.y);
  canvas.style.cursor = hovered ? "pointer" : "default";
});

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) {
    return;
  }
  const point = canvasPoint(event);
  canvas.focus({ preventScroll: true });
  const component = runtime.scene.beginComponentDrag(point.x, point.y);
  if (component) {
    pointerState = {
      pointerId: event.pointerId,
      moved: false,
    };
    runtime.scene.dragState.pointerId = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  } else {
    runtime.scene.endComponentDrag();
  }
  updateComponentStatus();
  event.preventDefault();
});

canvas.addEventListener("pointerleave", () => {
  if (!pointerState) {
    runtime.scene.setPointer(-1, -1);
    runtime.scene.setObserverPosition(null, null);
  }
  canvas.style.cursor = "default";
});

canvas.addEventListener("pointerup", (event) => {
  if (pointerState?.pointerId !== event.pointerId) {
    return;
  }
  const point = canvasPoint(event);
  const target = runtime.scene.selectPointer(point.x, point.y);
  if (target && title && copy) {
    if ("title" in target) {
      title.textContent = target.title;
      copy.textContent = target.copy;
    }
  }
  runtime.scene.endComponentDrag();
  pointerState = null;
  canvas.releasePointerCapture(event.pointerId);
  canvas.style.cursor = "grab";
  updateComponentStatus();
  event.preventDefault();
});

canvas.addEventListener("pointercancel", () => {
  runtime.scene.endComponentDrag();
  runtime.scene.setObserverPosition(null, null);
  pointerState = null;
  canvas.style.cursor = "default";
});

canvas.addEventListener("keydown", (event) => {
  const handledKeys = [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "q",
    "Q",
    "e",
    "E",
    "r",
    "R",
  ];
  if (!handledKeys.includes(event.key)) {
    return;
  }

  event.preventDefault();
  const direction =
    event.key === "ArrowLeft" ||
    event.key === "ArrowDown" ||
    event.key.toLowerCase() === "q"
      ? -1
      : 1;
  const step = event.shiftKey ? 15 : 5;

  if (event.key.toLowerCase() === "r") {
    const component = runtime.scene.components.find(
      (item) => item.id === runtime.scene.selectedComponent,
    );
    if (component) {
      runtime.scene.adjustComponent(component.id, -component.rotation);
    }
  } else {
    runtime.scene.adjustComponent(
      runtime.scene.selectedComponent,
      direction * step,
    );
  }
  updateComponentStatus();
});

for (const button of componentButtons) {
  button.addEventListener("click", () => {
    runtime.scene.selectComponent(button.dataset.component);
    canvas.focus({ preventScroll: true });
    updateComponentStatus();
  });
}

for (const button of adjustmentButtons) {
  button.addEventListener("click", () => {
    runtime.scene.adjustComponent(
      runtime.scene.selectedComponent,
      Number(button.dataset.adjust),
    );
    canvas.focus({ preventScroll: true });
    updateComponentStatus();
  });
}

for (const select of railAssignments) {
  select.addEventListener("change", () => {
    const componentId = select.dataset.nodeRail;
    const previousRail = runtime.scene.components.find(
      (component) => component.id === componentId,
    )?.rail;
    const result = runtime.scene.assignNodeRail(componentId, select.value);
    if (!result.accepted) {
      select.value = previousRail;
      select.setAttribute("aria-invalid", "true");
      componentStatus.textContent = result.reason;
      window.setTimeout(() => select.removeAttribute("aria-invalid"), 1200);
    } else {
      select.removeAttribute("aria-invalid");
      componentStatus.textContent = result.reason;
    }
    updateNodeStateList();
  });
}

updateComponentStatus();
