import { act, renderHook } from '@testing-library/react-native';
import { useEditorState } from '@/hooks/useEditorState';
import { createDefaultEditRecipe } from '@/types/domain';

describe('useEditorState hook', () => {
  test('commits adjustments and supports undo / redo history', () => {
    const initial = createDefaultEditRecipe('photo');
    const { result } = renderHook(() => useEditorState(initial, 'photo'));

    expect(result.current.canUndo).toBe(false);
    expect(result.current.dirty).toBe(false);

    act(() => {
      result.current.updateAdjustment('brightness', 25);
    });

    expect(result.current.recipe.adjustments.brightness).toBe(25);
    expect(result.current.canUndo).toBe(true);
    expect(result.current.dirty).toBe(true);

    act(() => {
      result.current.undo();
    });

    expect(result.current.recipe.adjustments.brightness).toBe(0);
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.redo();
    });

    expect(result.current.recipe.adjustments.brightness).toBe(25);
  });

  test('applies AI job result to filters, adjustments, trim, and captions', () => {
    const initial = createDefaultEditRecipe('video', 20);
    const { result } = renderHook(() => useEditorState(initial, 'video', 20));

    act(() => {
      result.current.applyAIResult({
        summary: 'Cinema grade + smart trim',
        confidenceScore: 0.95,
        suggestedFilterId: 'cinematic',
        suggestedAdjustments: { contrast: 20, warmth: 10 },
        suggestedTrim: { trimStartSec: 2, trimEndSec: 16 },
        generatedCaptions: [
          { id: 'c1', startSec: 0, endSec: 5, text: 'Hello studio' },
        ],
        provider: 'local-engine',
        processingTimeMs: 420,
      });
    });

    expect(result.current.recipe.filterId).toBe('cinematic');
    expect(result.current.recipe.adjustments.contrast).toBe(20);
    expect(result.current.recipe.video?.trimStartSec).toBe(2);
    expect(result.current.recipe.video?.trimEndSec).toBe(16);
    expect(result.current.recipe.video?.captions).toHaveLength(1);
  });

  test('rotates clockwise in 90 degree increments and resets cleanly', () => {
    const initial = createDefaultEditRecipe('photo');
    const { result } = renderHook(() => useEditorState(initial, 'photo'));

    act(() => result.current.rotateClockwise());
    expect(result.current.recipe.transform.rotation).toBe(90);

    act(() => result.current.rotateClockwise());
    expect(result.current.recipe.transform.rotation).toBe(180);

    act(() => result.current.reset());
    expect(result.current.recipe.transform.rotation).toBe(0);
  });
});
