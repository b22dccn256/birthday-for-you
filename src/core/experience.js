// Each offline document owns a single scene host, including sandboxed Studio frames.
export function createExperience(scenes) {
  const mounted = new Set();
  let active,
    disposed = false;
  function pause() {
    active?.pause?.();
  }
  function resume() {
    if (!document.hidden && !disposed) active?.resume?.();
  }
  function visibility() {
    document.hidden ? pause() : resume();
  }
  const signal = new AbortController();
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal.abort();
    active?.exit?.();
    for (const scene of mounted) scene.dispose?.();
    mounted.clear();
    active = null;
  }
  document.addEventListener("visibilitychange", visibility, {
    signal: signal.signal,
  });
  window.addEventListener(
    "pagehide",
    (e) => (e.persisted ? pause() : dispose()),
    { signal: signal.signal },
  );
  window.addEventListener(
    "pageshow",
    (e) => {
      if (e.persisted) resume();
    },
    { signal: signal.signal },
  );
  return {
    enter(id) {
      if (disposed) return;
      active?.exit?.();
      active = scenes[id];
      if (!active) return;
      if (!mounted.has(active)) {
        mounted.add(active);
        active.mount?.();
      }
      active.enter?.();
      if (document.hidden) pause();
    },
    dispose,
  };
}
