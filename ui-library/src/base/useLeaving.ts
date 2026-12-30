import { useEffect, useState } from 'react';
import { durations, skipsMotion } from './motion';

/**
 * Keeps a thing for the moment it takes to fade out. While `isLeaving`, mark it `data-leaving` and
 * make it inert. After a key press and with reduced motion it is gone at once.
 */
export function useLeaving(isOpen: boolean) {
  const [stays, setStays] = useState(isOpen);
  if (isOpen && !stays) setStays(true);
  const isLeaving = stays && !isOpen && !skipsMotion();
  if (stays && !isOpen && !isLeaving) setStays(false);
  useEffect(() => {
    if (!isLeaving) return;
    const timer = setTimeout(() => setStays(false), durations.leave);
    return () => clearTimeout(timer);
  }, [isLeaving]);
  return { isShown: isOpen || isLeaving, isLeaving };
}
