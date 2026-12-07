import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";

test("the store doesn't load components or fonts", () => {
  const start = join("src", "stores", "useData_store.ts");
  const imported_by = new Map([[start, ""]]);
  for (const file of imported_by.keys()) {
    for (const [, name = ""] of readFileSync(file, "utf8").matchAll(
      /(?:from|import)\s*\(?\s*"([@.]\/[^"]+|\.\.\/[^"]+)"/g,
    )) {
      assert.doesNotMatch(name, /^@\/components\/|^@\/lib\/fonts/, `${file} imports ${name}`);
      const path = name.startsWith("@/") ? join("src", name.slice(2)) : join(dirname(file), name);
      const found = [`${path}.ts`, `${path}.tsx`, join(path, "index.ts")].find(existsSync);
      if (found && !imported_by.has(found)) imported_by.set(found, file);
    }
  }
  assert.ok(imported_by.has(join("src", "stores", "story", "calculate_story_stats.ts")), "imports are followed");
});
