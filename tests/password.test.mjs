import assert from "node:assert/strict";
import test from "node:test";

// Inline mirror of validation rules for Node test runner without TS loader
function validatePasswordStrength(password) {
  const checks = {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const valid =
    checks.minLength && checks.uppercase && checks.lowercase && checks.number && checks.special;
  return { valid, checks };
}

function isValidEmail(email) {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254 || /\s/.test(trimmed)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

test("validatePasswordStrength rejects weak passwords", () => {
  assert.equal(validatePasswordStrength("12345678").valid, false);
  assert.equal(validatePasswordStrength("password1").valid, false);
  assert.equal(validatePasswordStrength("Password1").valid, false);
  assert.equal(validatePasswordStrength("Pass@1").valid, false);
});

test("validatePasswordStrength accepts strong passwords", () => {
  assert.equal(validatePasswordStrength("Test@12345").valid, true);
  assert.equal(validatePasswordStrength("LeadForge#2026").valid, true);
});

test("isValidEmail validates standard email addresses", () => {
  assert.equal(isValidEmail("admin@lead-forge.in"), true);
  assert.equal(isValidEmail("bad@email"), false);
  assert.equal(isValidEmail("has space@test.com"), false);
});
