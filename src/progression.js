export const LEVEL_ONE_STORAGE_KEY = "glyph-periscope:level-1";

export const LEVEL_ONE_OBJECTIVES = [
  "align-optics",
  "clear-optical-path",
  "discover-corridor",
  "hold-corridor",
];

export function isLevelOneComplete(snapshot) {
  if (!snapshot || snapshot.levelComplete !== true) {
    return false;
  }
  const objectives = Array.isArray(snapshot.objectives)
    ? snapshot.objectives
    : [];
  const completedIds = new Set(
    objectives
      .filter((objective) => objective?.completed === true)
      .map((objective) => objective.id),
  );
  return (
    LEVEL_ONE_OBJECTIVES.every((id) => completedIds.has(id)) &&
    snapshot.completedCorridors === 1 &&
    snapshot.corridorDwell >= 1.5
  );
}

export function loadLevelOneProgress(storage) {
  try {
    const saved = JSON.parse(
      storage.getItem(LEVEL_ONE_STORAGE_KEY) || "null",
    );
    return isLevelOneComplete(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveLevelOneProgress(storage, snapshot) {
  if (!isLevelOneComplete(snapshot)) {
    return false;
  }
  try {
    storage.setItem(
      LEVEL_ONE_STORAGE_KEY,
      JSON.stringify({
        levelComplete: true,
        completedCorridors: snapshot.completedCorridors,
        corridorDwell: snapshot.corridorDwell,
        objectives: snapshot.objectives,
        completedAt: new Date().toISOString(),
      }),
    );
    return loadLevelOneProgress(storage)?.levelComplete === true;
  } catch {
    return false;
  }
}
