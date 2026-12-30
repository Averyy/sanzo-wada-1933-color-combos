import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { claude } from "../../tools/pack/pack.mjs";

test("the package for Claude's directory has only files that the directory accepts", () => {
  const folder = mkdtempSync(join(tmpdir(), "wada-test-"));
  try {
    claude(folder);
    const files = readdirSync(folder, { recursive: true }).filter(name => statSync(join(folder, name)).isFile());
    assert.ok(files.includes(".claude-plugin/plugin.json"));
    for (const name of files) {
      assert.match(name, /\.(md|json|png)$|^LICENSE$/);
      assert.ok(name.endsWith(".png") || !readFileSync(join(folder, name), "utf8").startsWith("#!"), name);
    }
    const size = files.filter(name => !name.endsWith(".png")).reduce((sum, name) => sum + statSync(join(folder, name)).size, 0);
    assert.ok(size < 500 * 1024, `${size} bytes`);
  } finally {
    rmSync(folder, { recursive: true });
  }
});
