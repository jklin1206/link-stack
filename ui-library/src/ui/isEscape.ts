type Change = { reason: string; cancel: () => void; allowPropagation: () => void };

/** Escape closes a list or the dialog around it. It never clears what the person chose. */
export function isEscape(change: Change) {
  if (change.reason !== 'escape-key') return false;
  change.cancel();
  change.allowPropagation();
  return true;
}
