import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { SCALES, SCALE_IDS } from "@/lib/habit_counts/scales";
import { Counts_File, MAX_PEOPLE_PER_DAY, add_to_counts, parse_counts } from "@/lib/habit_counts/server/counts_file";

describe("counting habits", () => {
  test("saves how many people are on each step and nothing that keeps a person's steps together", async () => {
    const store = create_store();
    assert.equal(await add_to_counts(store.file, { likes: 3, pace: 0 }, on("2026-12-01")), "counted");
    assert.equal(await add_to_counts(store.file, { likes: 3, posts: 8 }, on("2026-12-02")), "counted");

    const { counts, ...rest } = parse_counts(store.get_text());
    assert.deepEqual(rest, { people: 2, day: "2026-12-02", people_on_day: 1 });
    for (const id of SCALE_IDS) {
      const expected: number[] = Array(SCALES[id].edges.length + 1).fill(0);
      if (id === "likes") expected[3] = 2;
      if (id === "pace") expected[0] = 1;
      if (id === "posts") expected[8] = 1;
      assert.deepEqual(counts[id], expected, id);
    }
  });

  test("counts everybody who shares at the same moment", async () => {
    const store = create_store();
    const results = await Promise.all([1, 2, 3].map((likes) => add_to_counts(store.file, { likes }, on("2026-12-01"))));
    assert.deepEqual(results, ["counted", "counted", "counted"]);
    assert.deepEqual(parse_counts(store.get_text()).counts.likes.slice(0, 5), [0, 1, 1, 1, 0]);
  });

  test("gives up when the file keeps changing", async () => {
    const store = create_store();
    const file = { ...store.file, write: () => Promise.resolve(false) };
    assert.equal(await add_to_counts(file, { likes: 1 }, on("2026-12-01")), "busy");
  });

  test("stops for the day at the limit and goes on the next", async () => {
    const store = create_store();
    for (let person = 0; person < MAX_PEOPLE_PER_DAY; person++) {
      assert.equal(await add_to_counts(store.file, { likes: 1 }, on("2026-11-30")), "counted");
    }
    assert.equal(await add_to_counts(store.file, { likes: 1 }, on("2026-11-30")), "full");
    const reads = store.count_reads();
    assert.equal(await add_to_counts(store.file, { likes: 1 }, on("2026-11-30")), "full");
    assert.equal(store.count_reads(), reads);
    assert.equal(await add_to_counts(store.file, { likes: 1 }, on("2026-12-01")), "counted");
    assert.equal(parse_counts(store.get_text()).people, MAX_PEOPLE_PER_DAY + 1);
  });

  test("never overwrites a file it can't read", async () => {
    for (const text of ["", "{}", '{"people":1}']) {
      const store = create_store(text);
      await assert.rejects(add_to_counts(store.file, { likes: 1 }, on("2026-12-01")));
      assert.equal(store.get_text(), text);
    }
  });
});

function on(day: string) {
  return new Date(`${day}T12:00:00Z`);
}

function create_store(text: string | null = null) {
  let version = 0;
  let reads = 0;
  const file: Counts_File = {
    read: () => {
      reads += 1;
      return Promise.resolve(text === null ? null : { text, version: String(version) });
    },
    write: (next, expected) => {
      if (expected !== (text === null ? null : String(version))) return Promise.resolve(false);
      text = next;
      version += 1;
      return Promise.resolve(true);
    },
  };
  return { file, get_text: () => text ?? "", count_reads: () => reads };
}
