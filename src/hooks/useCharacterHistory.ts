import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { CharacterState } from '../types';

const MAX_HISTORY_STEPS = 50;
// Trigger history restoration checkpoint after 2500ms delay of inactivity or extended continuous changes (25 changes)
const BATCH_CHANGE_THRESHOLD = 25;
const DEBOUNCE_DELAY_MS = 2500;

export interface SetCharacterStateOptions {
  discrete?: boolean; // Force an immediate standalone history checkpoint (e.g. Randomize, Reset, Load)
  overwriteLast?: boolean;
}

export interface UseCharacterHistoryReturn {
  characterState: CharacterState;
  setCharacterState: (
    updater: CharacterState | ((prev: CharacterState) => CharacterState),
    options?: SetCharacterStateOptions
  ) => void;
  resetHistory: (newState: CharacterState) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  history: CharacterState[];
  historyIndex: number;
  historyLength: number;
}

const sanitizeCharacterState = (state?: CharacterState | null): CharacterState => {
  return {
    backgroundColor: state?.backgroundColor || '#F7D6B3',
    backgroundPattern: state?.backgroundPattern || 'solid',
    selections: state?.selections ? { ...state.selections } : {},
  };
};

export function useCharacterHistory(initialState: CharacterState): UseCharacterHistoryReturn {
  const safeInitialState = useMemo(() => sanitizeCharacterState(initialState), []);

  // Stored state array of consolidated steps
  const [history, setHistory] = useState<CharacterState[]>([safeInitialState]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // References to keep callbacks current and handle batching/delay
  const historyRef = useRef<CharacterState[]>([safeInitialState]);
  const historyIndexRef = useRef<number>(0);
  const initialStateRef = useRef<CharacterState>(safeInitialState);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isBatchingRef = useRef<boolean>(false);
  const batchChangeCountRef = useRef<number>(0);

  // Update initial reference if it changes
  initialStateRef.current = safeInitialState;

  // Synchronize refs with state
  historyRef.current = history;
  historyIndexRef.current = historyIndex;

  // Current active character state guaranteed to never be undefined or missing selections
  const currentState: CharacterState = useMemo(() => {
    const raw = history[historyIndex] || history[0] || initialStateRef.current;
    return sanitizeCharacterState(raw);
  }, [history, historyIndex]);

  /**
   * Finalizes any ongoing active batch session
   */
  const finalizeBatch = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    isBatchingRef.current = false;
    batchChangeCountRef.current = 0;
  }, []);

  /**
   * Pushes or updates state in the history array with 5-10 changes delay & batching
   */
  const setCharacterState = useCallback(
    (
      updater: CharacterState | ((prev: CharacterState) => CharacterState),
      options?: SetCharacterStateOptions
    ) => {
      const historyList = historyRef.current;
      const curIdx = historyIndexRef.current;
      const rawCurrent =
        curIdx >= 0 && curIdx < historyList.length
          ? historyList[curIdx]
          : historyList[0] || initialStateRef.current;

      const current = sanitizeCharacterState(rawCurrent);
      const computedNext = typeof updater === 'function' ? updater(current) : updater;
      const next = sanitizeCharacterState(computedNext);

      // Deep compare check to avoid redundant history states
      if (JSON.stringify(current) === JSON.stringify(next)) {
        return;
      }

      // Discrete Action (e.g. Randomize All, Reset Character, Load Creation)
      if (options?.discrete) {
        finalizeBatch();

        setHistory(prevHistory => {
          const currentIndex = historyIndexRef.current;
          let newHistory = prevHistory.slice(0, currentIndex + 1);
          newHistory.push(next);

          if (newHistory.length > MAX_HISTORY_STEPS) {
            newHistory = newHistory.slice(newHistory.length - MAX_HISTORY_STEPS);
          }

          const newIndex = newHistory.length - 1;
          setHistoryIndex(newIndex);
          historyIndexRef.current = newIndex;
          historyRef.current = newHistory;
          return newHistory;
        });
        return;
      }

      // Continuous or micro-changes (nudging arrows, holding arrow, dragging sliders, changing items/colors)
      batchChangeCountRef.current += 1;
      const currentBatchCount = batchChangeCountRef.current;

      // Reset / start delay timer (1000ms after last change, the batch finalizes)
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        isBatchingRef.current = false;
        batchChangeCountRef.current = 0;
        debounceTimerRef.current = null;
      }, DEBOUNCE_DELAY_MS);

      // Check if we should update in-place or start a new history entry
      const isOngoingBatch =
        isBatchingRef.current &&
        currentBatchCount > 1 &&
        currentBatchCount <= BATCH_CHANGE_THRESHOLD;

      if (!isOngoingBatch) {
        // Start a new batch entry
        isBatchingRef.current = true;

        setHistory(prevHistory => {
          const currentIndex = historyIndexRef.current;
          let newHistory = prevHistory.slice(0, currentIndex + 1);

          if (options?.overwriteLast && newHistory.length > 1) {
            newHistory[newHistory.length - 1] = next;
          } else {
            newHistory.push(next);
            if (newHistory.length > MAX_HISTORY_STEPS) {
              newHistory = newHistory.slice(newHistory.length - MAX_HISTORY_STEPS);
            }
          }

          const newIndex = newHistory.length - 1;
          setHistoryIndex(newIndex);
          historyIndexRef.current = newIndex;
          historyRef.current = newHistory;
          return newHistory;
        });
      } else {
        // Update the active batch's latest state in-place
        setHistory(prevHistory => {
          const newHistory = [...prevHistory];
          const targetIndex = historyIndexRef.current;

          if (targetIndex >= 0 && targetIndex < newHistory.length) {
            newHistory[targetIndex] = next;
          } else {
            newHistory.push(next);
          }

          historyRef.current = newHistory;
          return newHistory;
        });
      }

      // If batch reached the threshold (5-10 changes), close this batch so next change starts a new undo step
      if (currentBatchCount >= BATCH_CHANGE_THRESHOLD) {
        isBatchingRef.current = false;
        batchChangeCountRef.current = 0;
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
      }
    },
    [finalizeBatch]
  );

  /**
   * Reset entire history with a new state baseline
   */
  const resetHistory = useCallback((newState: CharacterState) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    isBatchingRef.current = false;
    batchChangeCountRef.current = 0;

    const safeNewState = sanitizeCharacterState(newState);
    setHistory([safeNewState]);
    setHistoryIndex(0);
    historyRef.current = [safeNewState];
    historyIndexRef.current = 0;
  }, []);

  /**
   * Undo to the previous step in history (reverting the batched 5-10 changes)
   */
  const undo = useCallback(() => {
    finalizeBatch();

    setHistoryIndex(prevIndex => {
      if (prevIndex > 0) {
        const nextIndex = prevIndex - 1;
        historyIndexRef.current = nextIndex;
        return nextIndex;
      }
      return prevIndex;
    });
  }, [finalizeBatch]);

  /**
   * Redo to the next step in history
   */
  const redo = useCallback(() => {
    finalizeBatch();

    setHistoryIndex(prevIndex => {
      const maxIndex = historyRef.current.length - 1;
      if (prevIndex < maxIndex) {
        const nextIndex = prevIndex + 1;
        historyIndexRef.current = nextIndex;
        return nextIndex;
      }
      return prevIndex;
    });
  }, [finalizeBatch]);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  // Keyboard shortcut listener: Ctrl+Z / Cmd+Z to undo, Ctrl+Y / Cmd+Shift+Z to redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
      const modKey = isMac ? e.metaKey : e.ctrlKey;

      if (modKey && !e.altKey) {
        if (e.key === 'z' || e.key === 'Z') {
          e.preventDefault();
          if (e.shiftKey) {
            redo();
          } else {
            undo();
          }
        } else if ((e.key === 'y' || e.key === 'Y') && !e.shiftKey) {
          e.preventDefault();
          redo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  return {
    characterState: currentState,
    setCharacterState,
    resetHistory,
    undo,
    redo,
    canUndo,
    canRedo,
    history,
    historyIndex,
    historyLength: history.length,
  };
}
