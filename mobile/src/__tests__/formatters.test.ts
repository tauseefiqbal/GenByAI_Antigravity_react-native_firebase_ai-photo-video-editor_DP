import { clamp, formatDuration, formatFileSize, formatRelativeTime } from '@/utils/formatters';
import {
  validateDisplayName,
  validateEmail,
  validatePassword,
  validateProjectTitle,
} from '@/utils/validators';

describe('Formatters', () => {
  test('formats durations cleanly into M:SS', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(9)).toBe('0:09');
    expect(formatDuration(75)).toBe('1:15');
    expect(formatDuration(-5)).toBe('0:00');
  });

  test('formats file sizes across B, KB, and MB', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(2_621_440)).toBe('2.5 MB');
  });

  test('formats relative timestamps', () => {
    const now = 1_700_000_000_000;
    expect(formatRelativeTime(now - 20_000, now)).toBe('Just now');
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('5m ago');
    expect(formatRelativeTime(now - 3 * 3_600_000, now)).toBe('3h ago');
  });

  test('clamps numbers within bounds', () => {
    expect(clamp(120, -100, 100)).toBe(100);
    expect(clamp(-150, -100, 100)).toBe(-100);
    expect(clamp(42, -100, 100)).toBe(42);
  });
});

describe('Validators', () => {
  test('validates email addresses', () => {
    expect(validateEmail('creator@lumina.ai')).toBeNull();
    expect(validateEmail('bad-email')).not.toBeNull();
    expect(validateEmail('')).not.toBeNull();
  });

  test('validates password strength', () => {
    expect(validatePassword('secret123')).toBeNull();
    expect(validatePassword('123')).not.toBeNull();
  });

  test('validates display names and project titles', () => {
    expect(validateDisplayName('Alex')).toBeNull();
    expect(validateDisplayName('A')).not.toBeNull();
    expect(validateProjectTitle('My Film Reel')).toBeNull();
    expect(validateProjectTitle('   ')).not.toBeNull();
  });
});
