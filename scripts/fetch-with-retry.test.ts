import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { fetchWithRetry } from "../src/utils/fetch-with-retry.ts";

const DATA_URL = "https://example.com/data.json";

test("a passing 503 is retried until the service answers", async context => {
  const { calls, delays } = stubFetch(context, [503, 503, 200]);

  const response = await fetchWithRetry(DATA_URL);

  assert.equal(response.status, 200);
  assert.equal(calls.length, 3);
  assert.deepEqual(delays, [2000, 4000]);
});

test("a network failure is retried", async context => {
  const { calls } = stubFetch(context, [new TypeError("fetch failed"), 200]);

  const response = await fetchWithRetry(DATA_URL);

  assert.equal(response.status, 200);
  assert.equal(calls.length, 2);
});

for (const status of [408, 429]) {
  test(`a ${status} is retried`, async context => {
    const { calls } = stubFetch(context, [status, 200]);

    assert.equal((await fetchWithRetry(DATA_URL)).status, 200);
    assert.equal(calls.length, 2);
  });
}

test("a 404 is final and is not retried", async context => {
  const { calls, delays } = stubFetch(context, [404]);

  assert.equal((await fetchWithRetry(DATA_URL)).status, 404);
  assert.equal(calls.length, 1);
  assert.deepEqual(delays, []);
});

test("an outage still reaches the caller", async context => {
  const { calls } = stubFetch(context, [503, 503, 503, 503]);

  assert.equal((await fetchWithRetry(DATA_URL)).status, 503);
  assert.equal(calls.length, 4);
});

test("a lasting network failure is thrown", async context => {
  const failure = new TypeError("fetch failed");
  const { calls } = stubFetch(context, [failure, failure, failure, failure]);

  await assert.rejects(fetchWithRetry(DATA_URL), error => error === failure);
  assert.equal(calls.length, 4);
});

test("every attempt sends the same request options", async context => {
  const { calls } = stubFetch(context, [503, 200]);
  const init = { headers: { Accept: "application/json" } };

  await fetchWithRetry(DATA_URL, init);

  assert.deepEqual(calls, [
    [DATA_URL, init],
    [DATA_URL, init],
  ]);
});

interface FetchStub {
  calls: unknown[][];
  delays: (number | undefined)[];
}

// Answers each fetch with the next outcome, and runs every wait at once.
function stubFetch(
  context: TestContext,
  outcomes: (Error | number)[]
): FetchStub {
  const calls: unknown[][] = [];
  const delays: (number | undefined)[] = [];
  const remaining = [...outcomes];
  context.mock.method(process, "emitWarning", () => undefined);
  context.mock.method(globalThis, "fetch", async (...args: unknown[]) => {
    calls.push(args);
    const outcome = remaining.shift();
    if (outcome === undefined) {
      throw new Error("Unexpected extra fetch");
    }
    if (outcome instanceof Error) {
      throw outcome;
    }
    return new Response("{}", { status: outcome });
  });
  context.mock.method(
    globalThis,
    "setTimeout",
    (callback: () => void, delay?: number) => {
      delays.push(delay);
      queueMicrotask(callback);
    }
  );
  return { calls, delays };
}
