import assert from "node:assert/strict";
import test from "node:test";

function escapeTelegramHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

test("escapeTelegramHtml escapes special HTML characters without breaking underscores", () => {
  assert.equal(escapeTelegramHtml("a_b*c <script>&1</script>"), "a_b*c &lt;script&gt;&amp;1&lt;/script&gt;");
});
