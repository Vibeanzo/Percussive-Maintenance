// Level registry. Add new work orders here and to ORDER.
import tutorial from './tutorial.js';
import level1 from './level1.js';
import sandbox from './sandbox.js';

export const LEVELS = {
  tutorial,
  level1,
  sandbox,
};

// Campaign order (the sandbox isn't part of it).
export const ORDER = ['tutorial', 'level1'];

export function nextLevelId(id) {
  const i = ORDER.indexOf(id);
  return i >= 0 && i < ORDER.length - 1 ? ORDER[i + 1] : null;
}
