import { z } from 'zod';

export const mediaTypeSchema = z.enum(['photo', 'video']);

export const aiOperationSchema = z.enum([
  'auto_enhance',
  'background_remove',
  'style_transfer',
  'upscale_4k',
  'magic_denoise',
  'color_grade',
  'smart_trim',
  'auto_captions',
]);

export const createAIJobRequestSchema = z
  .object({
    projectId: z.string().trim().min(1, 'Project ID is required').max(128),
    operation: aiOperationSchema,
    mediaType: mediaTypeSchema,
    prompt: z.string().trim().max(500).optional(),
    stylePreset: z.string().trim().max(64).optional(),
    intensity: z.number().min(0).max(100).default(75),
  })
  .superRefine((data, ctx) => {
    const videoOnlyOps = new Set(['smart_trim', 'auto_captions']);
    if (videoOnlyOps.has(data.operation) && data.mediaType !== 'video') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['operation'],
        message: `Operation '${data.operation}' is only supported for video projects.`,
      });
    }
  });

export const cancelAIJobRequestSchema = z.object({
  jobId: z.string().trim().min(1, 'Job ID is required').max(128),
});

export const colorAdjustmentsSchema = z.object({
  brightness: z.number().min(-100).max(100),
  contrast: z.number().min(-100).max(100),
  saturation: z.number().min(-100).max(100),
  exposure: z.number().min(-100).max(100),
  warmth: z.number().min(-100).max(100),
  sharpness: z.number().min(0).max(100),
  vignette: z.number().min(0).max(100),
  highlights: z.number().min(-100).max(100),
  shadows: z.number().min(-100).max(100),
});

export const deleteProjectRequestSchema = z.object({
  projectId: z.string().trim().min(1, 'Project ID is required').max(128),
});

export const initUserProfileRequestSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
});

export type CreateAIJobRequest = z.infer<typeof createAIJobRequestSchema>;
export type CancelAIJobRequest = z.infer<typeof cancelAIJobRequestSchema>;
export type DeleteProjectRequest = z.infer<typeof deleteProjectRequestSchema>;
export type InitUserProfileRequest = z.infer<typeof initUserProfileRequestSchema>;
