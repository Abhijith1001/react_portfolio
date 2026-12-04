/**
 * setTimeout calls that pause and resume as a group: a paused timer keeps
 * the time it had left and runs that much later once the group resumes.
 */
export function createTimerGroup() {
  const timers = new Set();
  let paused = false;

  const arm = (t) => {
    t.started = performance.now();
    t.id = setTimeout(() => {
      timers.delete(t);
      t.fn();
    }, t.left);
  };

  return {
    add(fn, ms) {
      const t = { fn, left: ms, id: 0, started: 0 };
      timers.add(t);
      if (!paused) arm(t);
      return t;
    },
    pause() {
      if (paused) return;
      paused = true;
      const now = performance.now();
      timers.forEach((t) => {
        clearTimeout(t.id);
        t.left = Math.max(0, t.left - (now - t.started));
      });
    },
    resume() {
      if (!paused) return;
      paused = false;
      timers.forEach(arm);
    },
    clear() {
      timers.forEach((t) => clearTimeout(t.id));
      timers.clear();
    },
  };
}
