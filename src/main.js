import { CanvasRuntime } from "./canvas/CanvasRuntime.js";
import { GridScene } from "./canvas/GridScene.js";
import {
  loadLevelOneProgress,
  saveLevelOneProgress,
} from "./progression.js";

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
const levelTwoButton = document.querySelector("#level-two");
const levelTwoLock = document.querySelector("#level-two-lock");
const repositionButton = document.querySelector("#reposition-prisms");
const telemetryAngles = document.querySelector("#telemetry-angles");
const telemetryNodes = document.querySelector("#telemetry-nodes");
const telemetryWind = document.querySelector("#telemetry-wind");
const telemetrySentries = document.querySelector("#telemetry-sentries");
const telemetryCorridors = document.querySelector("#telemetry-corridors");
const telemetryObjectives = document.querySelector("#telemetry-objectives");
let scene;

function updateTelemetry() {
  if (!runtime.scene) {
    return;
  }
  const nodes = runtime.scene.components || [];
  const sentries = runtime.scene.sentries || [];
  const corridors = runtime.scene.advancedMode
    ? runtime.scene.advancedCorridors
    : [];
  const objectives = runtime.scene.levelObjectives || [];
  const completedObjectives = objectives.filter(
    (objective) => objective.completed,
  ).length;
  const discoveredCorridors = corridors.filter(
    (corridor) => corridor.discovered,
  ).length;
  const completedCorridors = corridors.filter(
    (corridor) => corridor.completed,
  ).length;

  if (telemetryAngles) {
    telemetryAngles.textContent = nodes
      .map(
        (node) =>
          `${node.label} ${Math.round(node.rotation)}°`,
      )
      .join(" · ");
  }
  if (telemetryNodes) {
    telemetryNodes.textContent = nodes
      .map(
        (node) =>
          `${node.identity}: ${node.charge} · ${node.rail} · ${node.state}`,
      )
      .join(" · ");
  }
  if (telemetryWind) {
    telemetryWind.textContent = runtime.scene.wind.active
      ? `Gust · ${Math.round(runtime.scene.wind.intensity * 100)}%`
      : "Calm · 0%";
  }
  if (telemetrySentries) {
    telemetrySentries.textContent = sentries
      .map((sentry) => {
        const x = Math.round(sentry.x);
        const y = Math.round(sentry.y);
        return `${sentry.name} ${x},${y}${sentry.detected ? " · DETECTED" : ""}`;
      })
      .join(" · ");
  }
  if (telemetryCorridors) {
    telemetryCorridors.textContent = runtime.scene.advancedMode
      ? `${discoveredCorridors} discovered · ${completedCorridors} complete`
      : "Intro corridor ready";
  }
  if (telemetryObjectives) {
    telemetryObjectives.textContent =
      `${completedObjectives}/${objectives.length} complete`;
  }
}

repositionButton?.addEventListener("click", () => {
  const repositioned = runtime.scene.repositionPrisms();
  if (repositioned) {
    objectiveStatus.textContent =
      "Prism stalks repositioned · gust cleared and controls restored";
    updateComponentStatus();
    updateNodeStateList();
  }
});

function bindComponentButton(button) {
  button.addEventListener("click", () => {
    runtime.scene.selectComponent(button.dataset.component);
    canvas.focus({ preventScroll: true });
    updateComponentStatus();
  });
  componentButtons.push(button);
}

function bindRailSelect(select) {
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
  railAssignments.push(select);
}

function updateLevelAccess(savedProgress) {
  const unlocked = Boolean(savedProgress);
  if (levelTwoButton) {
    levelTwoButton.disabled = !unlocked;
    levelTwoButton.setAttribute("aria-disabled", String(!unlocked));
  }
  if (levelTwoLock) {
    levelTwoLock.textContent = unlocked
      ? "Level 2 unlocked"
      : "Level 2 locked · complete Level 1";
  }
}

function preventLockedLevelTwoNavigation(event) {
  const target = event?.target;
  const isLockedLevelTwoMenu =
    target?.closest?.("[data-level='2'], #level-two") &&
    !loadLevelOneProgress(localStorage);
  const isLevelTwoShortcut =
    event?.key === "2" && !loadLevelOneProgress(localStorage);
  const isDirectLevelTwoHash =
    window.location.hash.toLower?.() === "#level-2";

  if (isLockedLevelTwoMenu || isLevelTwoShortcut) {
    event.preventDefault();
  }
  if (isDirectLevelTwoHash) {
    window.history.replaceState(null, "", window.location.pathname);
  }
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
  if (runtime.scene.advancedMode) {
    const completed = snapshot.objectives.filter(
      (objective) => objective.completed,
    ).length;
    objectiveStatus.textContent = snapshot.levelComplete
      ? "Advanced Observatory complete · all corridors verified"
      : `${completed}/4 objectives complete · ${runtime.scene.sentries.length === 1 ? "one patrol" : "two patrols"} · ${runtime.scene.wind.active ? "gust active" : "wind calm"} · coordinate nodes and clear all corridors`;
    objectiveStatus.classList.toggle(
      "is-detected",
      snapshot.detected && !snapshot.levelComplete,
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
    if (snapshot.levelComplete) {
      showAdvancedVictory(snapshot);
    }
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

  const persisted = saveLevelOneProgress(localStorage, snapshot);
  updateLevelAccess(persisted ? snapshot : null);
  if (snapshot.levelComplete) {
    if (persisted) {
      showVictory(snapshot);
    } else {
      objectiveStatus.textContent =
        "Completion could not be saved · retry the final corridor";
    }
  }

  function showAdvancedVictory(snapshot) {
    if (!victoryScreen || !victorySummary || !completedCorridorCount) {
      return;
    }
    victorySummary.textContent =
      "All charged nodes were coordinated, every prism branch was aligned, and three observatory corridors were verified.";
    completedCorridorCount.textContent =
      `${snapshot.completedCorridors} corridors completed`;
    victoryScreen.querySelector(".eyebrow").textContent =
      "Level 2 complete";
    victoryScreen.querySelector("h2").textContent =
      "Advanced Observatory cleared";
    victoryScreen.hidden = false;
    canvas.setAttribute("aria-disabled", "true");
  }
}

scene = new GridScene(updateSentryStatus, updateObjectiveStatus);
const runtime = new CanvasRuntime({
  canvas,
  scene,
});

runtime.init();

const savedProgress = loadLevelOneProgress(localStorage);
updateLevelAccess(savedProgress);
if (savedProgress && victoryScreen) {
  victorySummary.textContent =
    "Saved Level 1 completion restored. The introductory corridor remains verified.";
  completedCorridorCount.textContent =
    `${savedProgress.completedCorridors} corridor completed`;
  victoryScreen.hidden = false;
  canvas.setAttribute("aria-disabled", "true");
}

updateTelemetry();

window.setInterval(updateTelemetry, 250);

levelTwoButton?.addEventListener("click", (event) => {
  preventLockedLevelTwoNavigation(event);
  if (!loadLevelOneProgress(localStorage)) {
    levelTwoLock.textContent =
      "Level 2 remains locked · complete every Level 1 objective";
    return;
  }
  runtime.scene.enableAdvancedMode();
  runtime.resize();
  document.querySelector("h1").textContent = "Advanced Observatory";
  document.querySelector(".subtitle").textContent =
    "Coordinate four prism stalks and charged nodes across interconnected rails.";
  document.querySelector(".interaction-hint").textContent =
    "Select any prism · rotate the stalk · protect every optical branch";
  document.querySelector(".component-controls__label").textContent =
    "Observatory adjustment";
  levelTwoLock.textContent = "Level 2 active";
  levelTwoButton.setAttribute("aria-current", "page");
  victoryScreen.querySelector(".eyebrow").textContent =
    "Level 1 complete";
  victoryScreen.querySelector("h2").textContent =
    "Courtyard survey cleared";

  const componentRow = document.querySelector(".component-controls__row");
  componentRow.classList.add("is-advanced");
  const existingAdvancedButtons = componentRow.querySelectorAll(
    "[data-component]",
  );
  if (existingAdvancedButtons.length === 2) {
    for (const [id, label] of [
      ["prism-c", "Prism C"],
      ["prism-d", "Prism D"],
    ]) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.component = id;
      button.setAttribute("aria-pressed", "false");
      button.textContent = label;
      componentRow.insertBefore(button, componentRow.querySelector("[data-adjust]"));
      bindComponentButton(button);
    }
  }

  const railContainer = document.querySelector(".rail-assignment");
  railContainer.classList.add("is-advanced");
  if (railContainer.children.length === 2) {
    for (const [id, label] of [
      ["prism-c", "Prism C"],
      ["prism-d", "Prism D"],
    ]) {
      const field = document.createElement("label");
      field.append(document.createTextNode(label));
      const select = document.createElement("select");
      select.dataset.nodeRail = id;
      select.setAttribute("aria-label", `${label} rail`);
      for (const rail of ["RAIL-A", "RAIL-B", "RAIL-C", "RAIL-D"]) {
        const option = document.createElement("option");
        option.value = rail;
        option.textContent = rail.replace("-", " ");
        option.selected =
          rail === (id === "prism-c" ? "RAIL-C" : "RAIL-D");
        select.append(option);
      }
      field.append(select);
      railContainer.append(field);
      bindRailSelect(select);
    }
  }

  document.querySelector('[data-component="mirror"]').textContent = "Prism A";
  document.querySelector('[data-component="prism"]').textContent = "Prism B";
  updateComponentStatus();
  updateNodeStateList();
  levelTwoLock.textContent = "Level 2 is available";
});

document.addEventListener("keydown", preventLockedLevelTwoNavigation);

window.addEventListener("hashchange", preventLockedLevelTwoNavigation);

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
