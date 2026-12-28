import { useEffect, useRef, useState } from 'react';

/** Turns on after `delay` and then stays on for at least `least`, so a fast answer never makes a flash. */
export function useSteady(isOn: boolean, { delay = 150, least = 400 } = {}) {
  const [isShown, setShown] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    if (isOn === isShown) return;
    const wait = isOn ? delay : least - (performance.now() - since.current);
    const timer = setTimeout(
      () => {
        since.current = performance.now();
        setShown(isOn);
      },
      Math.max(0, wait),
    );
    return () => clearTimeout(timer);
  }, [isOn, isShown, delay, least]);
  return isShown;
}
