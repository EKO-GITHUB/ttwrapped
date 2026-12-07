import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { STORY_IMAGES } from "@/lib/story_images";

/** Left out on purpose: see `PARTS`. */
const NOT_PRELOADED = ["@/demo_data_generator/generate_demo_data"];

describe("preload_app", () => {
  test("has every image of the story", () => {
    assert.ok(STORY_IMAGES.length > 0);
    for (const url of STORY_IMAGES) assert.ok(existsSync(join("public", url)), url);
  });

  test("has everything that is loaded on demand", () => {
    const preload_path = join("src", "lib", "preload_app.ts");
    const preloaded = [...find_imports(preload_path), ...NOT_PRELOADED];
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file));
    const on_demand = files.flatMap((file) => find_imports(join("src", file)));
    assert.ok(on_demand.length > preloaded.length);
    assert.deepEqual(
      on_demand.filter((module) => !preloaded.includes(module)),
      [],
    );
  });
});

function find_imports(path: string): string[] {
  return [...readFileSync(path, "utf8").matchAll(/\bimport\("([^"]+)"\)/g)].map((match) => match[1]!);
}
