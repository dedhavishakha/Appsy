import { useCallback, useRef, useState } from "react";

// Undo and redo for the editor's design, like Shopify's theme editor. Every change is one
// step, except quick runs of the same change (typing into one field, dragging a colour),
// which `key` joins into a single step. Saving keeps the history; Discard clears it.

// How many steps back the merchant can go, and how close together two changes with the
// same key must be to count as one step.
const MAX_STEPS = 100;
const JOIN_WITHIN_MS = 1000;

type History<T> = { past: T[]; present: T; future: T[] };

export type DesignHistory<T> = {
  present: T;
  // `key` names what changed, e.g. a field; null when it's a step of its own.
  change: (update: (current: T) => T, key?: string | null) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  // Starts over from `value`, with no steps to undo or redo.
  reset: (value: T) => void;
};

export function useDesignHistory<T>(initial: T): DesignHistory<T> {
  const [history, setHistory] = useState<History<T>>({
    past: [],
    present: initial,
    future: [],
  });
  // The last change, to join a quick run of the same change into one step.
  const last = useRef<{ key: string; at: number } | null>(null);

  const change = useCallback(
    (update: (current: T) => T, key: string | null = null) => {
      const now = Date.now();
      const join =
        key !== null &&
        last.current?.key === key &&
        now - last.current.at < JOIN_WITHIN_MS;
      last.current = key === null ? null : { key, at: now };
      setHistory((current) => {
        const next = update(current.present);
        if (Object.is(next, current.present)) return current;
        if (join) return { ...current, present: next, future: [] };
        return {
          past: [...current.past, current.present].slice(-MAX_STEPS),
          present: next,
          future: [],
        };
      });
    },
    [],
  );

  const undo = useCallback(() => {
    last.current = null;
    setHistory((current) => {
      const previous = current.past.at(-1);
      if (previous === undefined) return current;
      return {
        past: current.past.slice(0, -1),
        present: previous,
        future: [current.present, ...current.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    last.current = null;
    setHistory((current) => {
      const [next, ...rest] = current.future;
      if (next === undefined) return current;
      return {
        past: [...current.past, current.present].slice(-MAX_STEPS),
        present: next,
        future: rest,
      };
    });
  }, []);

  const reset = useCallback((value: T) => {
    last.current = null;
    setHistory({ past: [], present: value, future: [] });
  }, []);

  return {
    present: history.present,
    change,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    reset,
  };
}
