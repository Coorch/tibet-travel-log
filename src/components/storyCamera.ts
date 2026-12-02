import type { Map as LibreMap } from 'maplibre-gl';

export function storyCamera(map: LibreMap) {
  let manualUntil = 0;
  let interacting = false;
  let pending: (() => void) | undefined;
  let timer = 0;

  function cancel() {
    window.clearTimeout(timer);
    pending = undefined;
  }

  function resume() {
    window.clearTimeout(timer);
    if (!pending || interacting) return;
    const remaining = manualUntil - Date.now();
    if (remaining > 0) {
      timer = window.setTimeout(resume, remaining);
      return;
    }
    const fly = pending;
    pending = undefined;
    fly();
  }

  const start = (event: { originalEvent?: Event }) => {
    if (!event.originalEvent) return;
    cancel();
    interacting = true;
  };
  const subscriptions = [
    map.on('movestart', start),
    map.on('dragstart', start),
    map.on('moveend', event => {
      if (!interacting && !event.originalEvent) return;
      interacting = false;
      manualUntil = Date.now() + 1200;
      resume();
    }),
  ];
  return {
    follow(fly: () => void) {
      pending = fly;
      resume();
    },
    cancel,
    dispose() {
      cancel();
      subscriptions.forEach(subscription => subscription.unsubscribe());
    },
  };
}
