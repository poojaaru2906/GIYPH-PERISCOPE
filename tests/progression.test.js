import assert from "node:assert/strict";
import test from "node:test";

import {
  isLevelOneComplete,
  loadLevelOneProgress,
  saveLevelOneProgress,
  LEVEL_ONE_STORAGE_KEY,
} from "../src/progression.js";

const completedSnapshot = {
  levelComplete: true,
  completedCorridors: 1,
  corridorDwell: 1.5,
  objectives: [
    { id: "align-optics", completed: true },
    { id: "clear-optical-path", completed: true },
    { id: "discover-corridor", completed: true },
    { id: "hold-corridor", completed: true },
  ],
};

function createStorage(initial = null) {
  const values = new Map(
    initial === null
      ? []
      : [[LEVEL_ONE_STORAGE_KEY, JSON.stringify(initial)]],
  );
  return {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

test("rejects incomplete and partial level states", () => {
  assert.equal(isLevelOneComplete(null), false);
  assert.equal(
    isLevelOneComplete({
      ...completedSnapshot,
      levelComplete: false,
    }),
    false,
  );
  assert.equal(
    isLevelOneComplete({
      ...completedSnapshot,
      objectives: completedSnapshot.objectives.slice(0, 3),
    }),
    false,
  );
  assert.equal(
    isLevelOneComplete({
      ...completedSnapshot,
      corridorDwell: 1.49,
    }),
    false,
  );
});

test("rejects inconsistent corridor and objective counts", () => {
  assert.equal(
    isLevelOneComplete({
      ...completedSnapshot,
      completedCorridors: 0,
    }),
    false,
  );
  assert.equal(
    isLevelOneComplete({
      ...completedSnapshot,
      objectives: completedSnapshot.objectives.map((objective) =>
        objective.id === "hold-corridor"
          ? { ...objective, completed: false }
          : objective,
      ),
    }),
    false,
  );
});

test("persists and restores only verified completion", () => {
  const storage = createStorage();
  assert.equal(saveLevelOneProgress(storage, completedSnapshot), true);
  assert.equal(loadLevelOneProgress(storage)?.levelComplete, true);
  assert.equal(
    saveLevelOneProgress(storage, {
      ...completedSnapshot,
      completedCorridors: 0,
    }),
    false,
  );
});

test("blocks unlock from stale or malformed saved data", () => {
  const malformed = createStorage({
    levelComplete: true,
    completedCorridors: 1,
  });
  const stale = createStorage({
    levelComplete: false,
    completedCorridors: 1,
    corridorDwell: 1.5,
    objectives: completedSnapshot.objectives,
  });
  assert.equal(loadLevelOneProgress(malformed), null);
  assert.equal(loadLevelOneProgress(stale), null);
});
