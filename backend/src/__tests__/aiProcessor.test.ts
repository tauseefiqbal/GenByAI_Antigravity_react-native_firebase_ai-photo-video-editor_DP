import { processAIOperation } from '../services/aiProcessor';

describe('AI Processor Service', () => {
  test('auto_enhance produces balanced color adjustments scaled by intensity', async () => {
    const low = await processAIOperation({
      operation: 'auto_enhance',
      mediaType: 'photo',
      intensity: 50,
    });
    const high = await processAIOperation({
      operation: 'auto_enhance',
      mediaType: 'photo',
      intensity: 100,
    });

    expect(low.provider).toBe('local-engine');
    expect(low.suggestedAdjustments?.contrast).toBeLessThan(
      high.suggestedAdjustments?.contrast ?? 0
    );
    expect(high.detectedTags).toContain('auto-enhanced');
  });

  test('style_transfer adapts filter preset based on prompt keywords', async () => {
    const noir = await processAIOperation({
      operation: 'style_transfer',
      mediaType: 'photo',
      prompt: 'Classic Noir film',
      intensity: 90,
    });

    expect(noir.suggestedFilterId).toBe('bw_noir');
    expect(noir.suggestedAdjustments?.saturation).toBe(-100);
  });

  test('smart_trim produces valid trim bounds within video duration', async () => {
    const res = await processAIOperation({
      operation: 'smart_trim',
      mediaType: 'video',
      metadata: { durationSec: 30 },
      intensity: 80,
    });

    expect(res.suggestedTrim).toBeDefined();
    expect(res.suggestedTrim!.trimStartSec).toBeGreaterThanOrEqual(0);
    expect(res.suggestedTrim!.trimEndSec).toBeLessThanOrEqual(30);
    expect(res.suggestedTrim!.trimEndSec).toBeGreaterThan(res.suggestedTrim!.trimStartSec);
  });

  test('auto_captions produces time-ordered video captions', async () => {
    const res = await processAIOperation({
      operation: 'auto_captions',
      mediaType: 'video',
      metadata: { durationSec: 15 },
      intensity: 75,
    });

    expect(res.generatedCaptions?.length).toBe(3);
    expect(res.generatedCaptions?.[0].startSec).toBe(0);
    expect(res.generatedCaptions?.[2].endSec).toBe(15);
  });
});
