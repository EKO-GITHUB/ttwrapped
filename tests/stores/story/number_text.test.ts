import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { format_minutes } from "@/lib/format";
import {
  Landmark_Id,
  fit_stack,
  format_age,
  format_ratio,
  get_block_unit,
  get_landmark,
  get_like_options,
  get_pile_unit,
  get_tile_unit,
  get_time_options,
  round_hours,
  round_minutes,
  share_out,
} from "@/stores/story/number_text";
import { Like_Facts, Watch_Facts } from "@/stores/story/story_types";
import { DAY, HOUR, MINUTE, tidy, times } from "./made_up_people";

describe("number forms", () => {
  test("ratios", () => {
    const cases: [number, string][] = [
      [1, "10 in 10"],
      [1.7, "6 in 10"],
      [3.9, "3 in 10"],
      [4, "1 in 4"],
      [15.2, "1 in 15"],
      [99.6, "1 in 100"],
      [218, "1 in 220"],
      [12_344, "1 in 12,340"],
    ];
    for (const [ratio, text] of cases) assert.equal(format_ratio(ratio), text);
  });

  test("minutes a day", () => {
    const cases: [number, string][] = [
      [2.5, "5 min"],
      [23, "25 min"],
      [58, "1 h"],
      [118, "2 h"],
      [130, "2 h 15 min"],
      [179, "3 h"],
      [200, "3 h 30 min"],
    ];
    for (const [minutes, text] of cases) assert.equal(tidy(format_minutes(round_minutes(minutes))), text);
  });

  test("hours in all", () => {
    const cases = [
      [1.4, 1],
      [9.6, 10],
      [73, 75],
      [98, 100],
      [243, 240],
      [996, 1000],
      [1370, 1350],
    ];
    for (const [hours, rounded] of cases) assert.equal(round_hours(hours!), rounded);
  });

  test("ages change their unit where the next one reads better", () => {
    const cases: [number, string][] = [
      [0, "minutes old"],
      [HOUR - MINUTE, "minutes old"],
      [HOUR, "1 hour old"],
      [47.4 * HOUR, "47 hours old"],
      [47.5 * HOUR, "2 days old"],
      [30.4 * DAY, "30 days old"],
      [30.5 * DAY, "4 weeks old"],
      [83 * DAY, "12 weeks old"],
      [84 * DAY, "3 months old"],
      [729 * DAY, "24 months old"],
      [730 * DAY, "2 years old"],
      [8 * 365.25 * DAY, "8 years old"],
    ];
    for (const [age, text] of cases) assert.equal(tidy(format_age(age)), text);
  });

  test("the stack is always clearly taller than its landmark", () => {
    const cases: [number, number, Landmark_Id][] = [
      [20, 1.4, "door"],
      [44, 1.2, "giraffe"],
      [811, 1.2, "statue_of_liberty"],
      [2_876, 1.2, "eiffel_tower"],
      [16_319, 6.9, "eiffel_tower"],
      [77_083, 1.2, "mount_everest"],
      [1_000_000, 16, "mount_everest"],
    ];
    for (const [videos, times, id] of cases) {
      const landmark = get_landmark(videos);
      assert.deepEqual([landmark.times, landmark.id], [times, id]);
    }
    for (let videos = 20; videos < 500_000; videos = Math.ceil(videos * 1.01)) {
      assert.ok(get_landmark(videos).share_of_stack <= 0.82, `${videos} videos`);
    }
  });

  test("the landmark never reaches the text above it, and the stack is only smaller when it has to be", () => {
    for (const room of [350, 500, 700]) {
      for (let videos = 100; videos < 500_000; videos = Math.ceil(videos * 1.01)) {
        const { share_of_stack } = get_landmark(videos);
        const height = fit_stack(share_of_stack, 1000, room);
        assert.ok(height * share_of_stack < room, `${videos} videos, ${room} px`);
        if (share_of_stack * 1000 < room * 0.9) assert.equal(height, 1000, `${videos} videos, ${room} px`);
      }
    }
    assert.ok(fit_stack(0.8, 1000, -50) > 0);
  });

  test("a drawing never has more pieces than fit", () => {
    for (let count = 1; count < 400_000; count = Math.ceil(count * 1.07)) {
      assert.ok(count / get_block_unit(count) <= 42, `${count} videos in blocks`);
      assert.ok(count / get_tile_unit(count) <= 1200, `${count} videos in tiles`);
      assert.ok(count / get_pile_unit(count) <= 36, `${count} things in a pile`);
    }
    assert.deepEqual([36, 37, 73, 181, 622].map(get_pile_unit), [1, 2, 5, 10, 20]);
  });
});

describe("share_out", () => {
  test("always adds up, and the earlier of two equal remainders gets the rest", () => {
    assert.deepEqual(share_out([1, 1, 1], 100), [34, 33, 33]);
    assert.deepEqual(share_out([1, 0, 1, 0], 5), [3, 0, 2, 0]);
    assert.deepEqual(share_out([0, 0], 100), [0, 0]);
    for (let seed = 1; seed < 97; seed += 1) {
      const values = times(6, (index) => (seed * 7919 * (index + 1)) % 97);
      const shares = share_out(values, 100);
      assert.equal(
        shares.reduce((a, b) => a + b, 0),
        100,
        String(values),
      );
      values.forEach((value, index) => assert.ok(value > 0 || shares[index] === 0, String(values)));
    }
  });
});

describe("get_like_options", () => {
  const get_labels = (ratio: number, count: number) =>
    (get_like_options({ count, ratio } as Like_Facts) ?? []).map((option) => format_ratio(option));

  test("has the real ratio among three different ones, all said in the same way", () => {
    assert.deepEqual(get_labels(11.2, 0), ["1 in 11", "1 in 22", "1 in 44"]);
    assert.deepEqual(get_labels(11.2, 1), ["1 in 6", "1 in 11", "1 in 22"]);
    assert.deepEqual(get_labels(1.6, 0), ["3 in 10", "6 in 10", "9 in 10"]);

    for (let ratio = 1; ratio <= 9000; ratio *= 1.03) {
      for (const count of [20, 21, 22]) {
        const labels = get_labels(ratio, count);
        const message = `${ratio}: ${labels}`;
        assert.equal(new Set(labels).size, 3, message);
        assert.ok(labels.includes(format_ratio(ratio)), message);
        assert.equal(new Set(labels.map((label) => label.startsWith("1 in "))).size, 1, message);
      }
    }
  });

  test("gives none without a watch history to compare with", () => {
    assert.equal(get_like_options({ count: 400, ratio: null } as Like_Facts), null);
  });
});

describe("get_time_options", () => {
  const get_options = (minutes_per_day: number, count: number) =>
    get_time_options({ count, minutes_per_day } as Watch_Facts);

  test("has the real value among three different ones, at a place that depends on the file", () => {
    assert.deepEqual(get_options(24, 0), [25, 50, 105]);
    assert.deepEqual(get_options(24, 1), [15, 25, 50]);
    assert.deepEqual(get_options(24, 2), [5, 15, 25]);

    for (let minutes = 3; minutes <= 600; minutes += 1) {
      for (const count of [0, 1, 2]) {
        const options = get_options(minutes, count);
        const label = `${minutes} minutes, ${count} videos: ${options}`;
        assert.ok(options, label);
        assert.ok(options.includes(round_minutes(minutes)), label);
        assert.ok(options[0]! >= 5 && options[0]! < options[1]! && options[1]! < options[2]!, label);
        assert.ok(options[2]! <= 600, label);
      }
    }
  });

  test("gives none when the value is too small or too large", () => {
    assert.equal(get_options(2, 0), null);
    assert.equal(get_options(16 * 60, 0), null);
  });
});
