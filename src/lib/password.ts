export interface PasswordCheckResult {
  valid: boolean;
  checks: {
    minLength: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    special: boolean;
  };
  error: string | null;
}

export function validatePasswordStrength(password: string): PasswordCheckResult {
  const checks = {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  if (!checks.minLength) {
    return { valid: false, checks, error: "Password must be at least 8 characters." };
  }
  if (!checks.uppercase || !checks.lowercase) {
    return { valid: false, checks, error: "Password must include both uppercase and lowercase letters." };
  }
  if (!checks.number) {
    return { valid: false, checks, error: "Password must include at least one number." };
  }
  if (!checks.special) {
    return { valid: false, checks, error: "Password must include at least one special character." };
  }

  return { valid: true, checks, error: null };
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254 || /\s/.test(trimmed)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}
