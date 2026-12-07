import assert from "node:assert/strict";
import { createServer } from "node:http";
import { AddressInfo } from "node:net";
import { after, before, describe, test } from "node:test";
import { open_blob } from "@/lib/habit_counts/server/counts_file";

const SETTINGS = ["VERCEL_BLOB_API_URL", "VERCEL_BLOB_RETRIES", "BLOB_READ_WRITE_TOKEN"] as const;
const settings_before = SETTINGS.map((name) => [name, process.env[name]] as const);

let answer = { status: 200, body: {} };
const store = createServer((request, response) => {
  request.resume().on("end", () => {
    response.writeHead(answer.status, { "Content-Type": "application/json" }).end(JSON.stringify(answer.body));
  });
});

describe("writing to the store", () => {
  before(async () => {
    await new Promise<void>((resolve) => store.listen(0, "127.0.0.1", resolve));
    process.env.VERCEL_BLOB_API_URL = `http://127.0.0.1:${(store.address() as AddressInfo).port}`;
    process.env.VERCEL_BLOB_RETRIES = "0";
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_madeup_madeup";
  });

  after(() => {
    store.close();
    for (const [name, value] of settings_before) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  test("a file somebody else just wrote is read again", async () => {
    refuse(400, "bad_request", "This blob already exists");
    assert.equal(await open_blob("counts.json").write("{}", null), false);
    refuse(412, "precondition_failed");
    assert.equal(await open_blob("counts.json").write("{}", '"1"'), false);
  });

  test("a store that refuses is an error, also for the first person", async () => {
    for (const version of [null, '"1"']) {
      refuse(403, "forbidden");
      await assert.rejects(open_blob("counts.json").write("{}", version), /Access denied/);
      refuse(403, "forbidden", 'OIDC is enabled for this project, but not for the "development" environment.');
      await assert.rejects(open_blob("counts.json").write("{}", version), /environment/);
      refuse(403, "store_suspended");
      await assert.rejects(open_blob("counts.json").write("{}", version), /suspended/);
    }
  });
});

function refuse(status: number, code: string, message?: string) {
  answer = { status, body: { error: { code, message } } };
}
