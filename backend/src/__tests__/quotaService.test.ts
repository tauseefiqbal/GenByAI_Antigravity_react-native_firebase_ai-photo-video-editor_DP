import {
  buildDefaultUserProfile,
  computeRemainingCredits,
  getCreditCost,
} from '../services/quotaService';

describe('Quota & Credit Service', () => {
  test('returns expected credit costs for AI operations', () => {
    expect(getCreditCost('auto_enhance')).toBe(1);
    expect(getCreditCost('background_remove')).toBe(2);
    expect(getCreditCost('upscale_4k')).toBe(3);
  });

  test('deducts credits when balance is sufficient', () => {
    expect(computeRemainingCredits(50, 3)).toBe(47);
    expect(computeRemainingCredits(2, 2)).toBe(0);
  });

  test('throws resource-exhausted error when credits are insufficient', () => {
    expect(() => computeRemainingCredits(1, 3)).toThrow(/Insufficient AI credits/);
  });

  test('builds default free user profile with sensible defaults', () => {
    const profile = buildDefaultUserProfile({
      uid: 'user_1',
      email: 'alex@studio.app',
    });

    expect(profile.uid).toBe('user_1');
    expect(profile.displayName).toBe('alex');
    expect(profile.plan).toBe('free');
    expect(profile.aiCreditsRemaining).toBe(50);
  });
});
