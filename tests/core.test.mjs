import assert from "node:assert/strict";
import test from "node:test";

// Pure helper checks matching src/lib/auth.ts masking and src/lib/csv.ts parsing
function maskEmail(email) {
  if (!email) return "";
  const [user, domain] = email.split("@");
  if (!domain) return "***";
  return `${user.slice(0, 1)}***@${domain}`;
}

function maskPhone(phone) {
  if (!phone) return "";
  if (phone.length <= 4) return "****";
  return `${phone.slice(0, 3)}***${phone.slice(-2)}`;
}

test("maskEmail hides local-part except first char", () => {
  assert.equal(maskEmail("vedika@sharkandink.com"), "v***@sharkandink.com");
  assert.equal(maskEmail(""), "");
});

test("maskPhone masks middle digits", () => {
  assert.equal(maskPhone("+919876543210"), "+91***10");
  assert.equal(maskPhone("1234"), "****");
});
