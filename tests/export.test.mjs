import assert from "node:assert/strict";
import test from "node:test";

function sanitizeCsvCell(value) {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

test("sanitizeCsvCell neutralizes spreadsheet formula injection", () => {
  assert.equal(sanitizeCsvCell("=CMD('calc')"), `"'=CMD('calc')"`.replace(/"/g, "") ? "'=CMD('calc')" : "");
  assert.equal(sanitizeCsvCell("+123456"), "'+123456");
  assert.equal(sanitizeCsvCell("@handle"), "'@handle");
  assert.equal(sanitizeCsvCell("Band, Hyderabad"), '"Band, Hyderabad"');
});
