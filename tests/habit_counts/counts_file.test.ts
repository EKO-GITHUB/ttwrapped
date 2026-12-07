import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { SCALES, Scale_Id } from "@/lib/habit_counts/scales";
import {
  Counts_File,
  MAX_PEOPLE_PER_DAY,
  MIN_BATCH,
  add_to_counts,
  parse_counts,
} from "@/lib/habit_counts/server/counts_file";

describe("counting habits", () => {
  test("saves how many people are on each step and nothing that keeps a person's steps together", async () => {
    const store = create_store();
    assert.equal(await add_to_counts(store.file, { likes: 3, pace: 0 }, on("2026-12-01")), "counted");
    assert.equal(await add_to_counts(store.file, { likes: 3, posts: 8 }, on("2026-12-02")), "counted");

    const on_steps = (id: Scale_Id, people: Record<number, number>) =>
      Array.from({ length: SCALES[id].edges.length + 1 }, (_, step) => people[step] ?? 0);
    assert.deepEqual(parse_counts(store.get_text()), {
      day: "2026-12-02",
      people_on_day: 1,
      batches: [
        {
          from: "2026-12",
          people: 2,
          counts: {
            likes: on_steps("likes", { 3: 2 }),
            pace: on_steps("pace", { 0: 1 }),
            posts: on_steps("posts", { 8: 1 }),
          },
        },
      ],
    });
  });

  test("counts everybody who shares at the same moment", async () => {
    const store = create_store();
    const results = await Promise.all([1, 2, 3].map((likes) => add_to_counts(store.file, { likes }, on("2026-12-01"))));
    assert.deepEqual(results, ["counted", "counted", "counted"]);
    assert.deepEqual(parse_counts(store.get_text()).batches[0]?.counts.likes?.slice(0, 5), [0, 1, 1, 1, 0]);
  });

  test("gives up when the file keeps changing", async () => {
    const store = create_store();
    const file = { ...store.file, write: () => Promise.resolve(false) };
    assert.equal(await add_to_counts(file, { likes: 1 }, on("2026-12-01")), "busy");
  });

  test("stops for the day at the limit and goes on the next", async () => {
    const store = create_store();
    for (let person = 0; person < MAX_PEOPLE_PER_DAY; person++) {
      assert.equal(await add_to_counts(store.file, { likes: 1 }, on("2026-11-29")), "counted");
    }
    assert.equal(await add_to_counts(store.file, { likes: 1 }, on("2026-11-29")), "full");
    const reads = store.count_reads();
    assert.equal(await add_to_counts(store.file, { likes: 1 }, on("2026-11-29")), "full");
    assert.equal(store.count_reads(), reads);
    assert.equal(await add_to_counts(store.file, { likes: 1 }, on("2026-11-30")), "counted");
    assert.equal(parse_counts(store.get_text()).batches[0]?.people, MAX_PEOPLE_PER_DAY + 1);
  });

  test("begins a new batch in a new month, but never leaves one with few people behind", async () => {
    const store = create_store();
    const share = async (people: number, month: string) => {
      for (let person = 0; person < people; person++) {
        await add_to_counts(store.file, { likes: 1 }, on(`${month}-${10 + Math.floor(person / MAX_PEOPLE_PER_DAY)}`));
      }
      return parse_counts(store.get_text()).batches.map((batch) => [batch.from, batch.people]);
    };
    assert.deepEqual(await share(1, "2027-01"), [["2027-01", 1]]);
    assert.deepEqual(await share(MIN_BATCH - 1, "2027-03"), [["2027-01", MIN_BATCH]]);
    assert.deepEqual(await share(2, "2027-03"), [
      ["2027-01", MIN_BATCH],
      ["2027-03", 2],
    ]);
  });

  test("counts on when a habit is new or gone, but not on other steps than before", async () => {
    const batch = { from: "2026-12", people: 5, counts: { likes: [5, 0], an_old_habit: [2, 3] } };
    const text = JSON.stringify({ day: "", people_on_day: 0, batches: [batch] });
    const store = create_store(text);
    assert.equal(await add_to_counts(store.file, { posts: 0 }, on("2026-12-05")), "counted");
    assert.deepEqual(Object.keys(parse_counts(store.get_text()).batches[0]!.counts), [
      "likes",
      "an_old_habit",
      "posts",
    ]);
    await assert.rejects(add_to_counts(store.file, { likes: 0 }, on("2026-12-05")), /other edges/);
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
