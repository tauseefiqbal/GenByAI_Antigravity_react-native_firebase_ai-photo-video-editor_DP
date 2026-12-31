export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 6) return 'Password must be at least 6 characters.';
  return null;
}

export function validateDisplayName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Display name is required.';
  if (trimmed.length < 2) return 'Display name must be at least 2 characters.';
  if (trimmed.length > 60) return 'Display name must be under 60 characters.';
  return null;
}

export function validateProjectTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Project title cannot be empty.';
  if (trimmed.length > 120) return 'Project title must be 120 characters or fewer.';
  return null;
}
