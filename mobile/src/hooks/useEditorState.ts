import { useCallback, useReducer } from 'react';
import {
  AIJobResult,
  ColorAdjustments,
  createDefaultEditRecipe,
  EditRecipe,
  FilterPresetId,
  MediaType,
  TextOverlay,
  TransformState,
  VideoEditState,
} from '@/types/domain';
import { getFilterPreset } from '@/constants/filters';

interface HistoryState {
  past: EditRecipe[];
  present: EditRecipe;
  future: EditRecipe[];
  dirty: boolean;
}

type EditorAction =
  | { type: 'LOAD'; recipe: EditRecipe }
  | { type: 'COMMIT'; recipe: EditRecipe }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'RESET'; mediaType: MediaType; durationSec?: number }
  | { type: 'MARK_SAVED' };

const MAX_HISTORY = 30;

function editorReducer(state: HistoryState, action: EditorAction): HistoryState {
  switch (action.type) {
    case 'LOAD':
      return {
        past: [],
        present: action.recipe,
        future: [],
        dirty: false,
      };
    case 'COMMIT':
      return {
        past: [...state.past.slice(-(MAX_HISTORY - 1)), state.present],
        present: action.recipe,
        future: [],
        dirty: true,
      };
    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
        dirty: true,
      };
    }
    case 'REDO': {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        past: [...state.past, state.present],
        present: next,
        future: rest,
        dirty: true,
      };
    }
    case 'RESET':
      return {
        past: [...state.past.slice(-(MAX_HISTORY - 1)), state.present],
        present: createDefaultEditRecipe(action.mediaType, action.durationSec),
        future: [],
        dirty: true,
      };
    case 'MARK_SAVED':
      return {
        ...state,
        dirty: false,
      };
    default:
      return state;
  }
}

export function useEditorState(initialRecipe: EditRecipe, mediaType: MediaType, durationSec?: number) {
  const [state, dispatch] = useReducer(editorReducer, {
    past: [],
    present: initialRecipe,
    future: [],
    dirty: false,
  });

  const loadRecipe = useCallback((recipe: EditRecipe) => {
    dispatch({ type: 'LOAD', recipe });
  }, []);

  const updateAdjustment = useCallback(
    (key: keyof ColorAdjustments, value: number) => {
      dispatch({
        type: 'COMMIT',
        recipe: {
          ...state.present,
          adjustments: {
            ...state.present.adjustments,
            [key]: Math.round(value),
          },
        },
      });
    },
    [state.present]
  );

  const selectFilter = useCallback(
    (filterId: FilterPresetId) => {
      const preset = getFilterPreset(filterId);
      dispatch({
        type: 'COMMIT',
        recipe: {
          ...state.present,
          filterId,
          adjustments: {
            ...state.present.adjustments,
            ...preset.adjustments,
          },
        },
      });
    },
    [state.present]
  );

  const updateTransform = useCallback(
    (partial: Partial<TransformState>) => {
      dispatch({
        type: 'COMMIT',
        recipe: {
          ...state.present,
          transform: {
            ...state.present.transform,
            ...partial,
          },
        },
      });
    },
    [state.present]
  );

  const rotateClockwise = useCallback(() => {
    const nextRotation = ((state.present.transform.rotation + 90) % 360) as
      | 0
      | 90
      | 180
      | 270;
    updateTransform({ rotation: nextRotation });
  }, [state.present.transform.rotation, updateTransform]);

  const addTextOverlay = useCallback(
    (overlay: Omit<TextOverlay, 'id'>) => {
      dispatch({
        type: 'COMMIT',
        recipe: {
          ...state.present,
          textOverlays: [
            ...state.present.textOverlays,
            { ...overlay, id: `txt_${Date.now()}` },
          ],
        },
      });
    },
    [state.present]
  );

  const removeTextOverlay = useCallback(
    (id: string) => {
      dispatch({
        type: 'COMMIT',
        recipe: {
          ...state.present,
          textOverlays: state.present.textOverlays.filter((t) => t.id !== id),
        },
      });
    },
    [state.present]
  );

  const updateVideoState = useCallback(
    (partial: Partial<VideoEditState>) => {
      if (!state.present.video) return;
      dispatch({
        type: 'COMMIT',
        recipe: {
          ...state.present,
          video: {
            ...state.present.video,
            ...partial,
          },
        },
      });
    },
    [state.present]
  );

  const applyAIResult = useCallback(
    (result: AIJobResult) => {
      const nextRecipe: EditRecipe = {
        ...state.present,
        filterId: result.suggestedFilterId ?? state.present.filterId,
        adjustments: {
          ...state.present.adjustments,
          ...(result.suggestedAdjustments ?? {}),
        },
        ...(state.present.video
          ? {
              video: {
                ...state.present.video,
                ...(result.suggestedTrim
                  ? {
                      trimStartSec: result.suggestedTrim.trimStartSec,
                      trimEndSec: result.suggestedTrim.trimEndSec,
                    }
                  : {}),
                ...(result.generatedCaptions
                  ? { captions: result.generatedCaptions }
                  : {}),
              },
            }
          : {}),
      };
      dispatch({ type: 'COMMIT', recipe: nextRecipe });
      return nextRecipe;
    },
    [state.present]
  );

  const undo = useCallback(() => dispatch({ type: 'UNDO' }), []);
  const redo = useCallback(() => dispatch({ type: 'REDO' }), []);
  const reset = useCallback(
    () => dispatch({ type: 'RESET', mediaType, durationSec }),
    [mediaType, durationSec]
  );
  const markSaved = useCallback(() => dispatch({ type: 'MARK_SAVED' }), []);

  return {
    recipe: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    dirty: state.dirty,
    loadRecipe,
    updateAdjustment,
    selectFilter,
    updateTransform,
    rotateClockwise,
    addTextOverlay,
    removeTextOverlay,
    updateVideoState,
    applyAIResult,
    undo,
    redo,
    reset,
    markSaved,
  };
}
