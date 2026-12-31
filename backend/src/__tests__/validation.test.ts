import {
  cancelAIJobRequestSchema,
  createAIJobRequestSchema,
  deleteProjectRequestSchema,
} from '../schemas/validation';

describe('Backend Zod Validation Schemas', () => {
  test('accepts a valid photo auto_enhance AI job request', () => {
    const result = createAIJobRequestSchema.safeParse({
      projectId: 'proj_123',
      operation: 'auto_enhance',
      mediaType: 'photo',
      intensity: 80,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.intensity).toBe(80);
    }
  });

  test('rejects video-only operations on photo projects', () => {
    const result = createAIJobRequestSchema.safeParse({
      projectId: 'proj_123',
      operation: 'smart_trim',
      mediaType: 'photo',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('only supported for video');
    }
  });

  test('accepts auto_captions on video projects with default intensity', () => {
    const result = createAIJobRequestSchema.safeParse({
      projectId: 'proj_vid_1',
      operation: 'auto_captions',
      mediaType: 'video',
      prompt: 'Product launch teaser',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.intensity).toBe(75);
    }
  });

  test('rejects empty IDs for cancel and delete schemas', () => {
    expect(cancelAIJobRequestSchema.safeParse({ jobId: '  ' }).success).toBe(false);
    expect(deleteProjectRequestSchema.safeParse({ projectId: '' }).success).toBe(false);
  });
});
