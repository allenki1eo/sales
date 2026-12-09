import "fake-indexeddb/auto";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { enqueueRequest, syncQueue } from "./offline-queue";
import { queueAll, queueDelete, type QueuedRequestPayload } from "./offline-store";

const realFetch = globalThis.fetch;
const payload = (ref: string): QueuedRequestPayload => ({
  client_ref: ref,
  customer_id: 1,
  request_date: "2026-12-09",
  truck_number: "T1",
  driver_name: "D",
  route: "R",
  items: [{ product_id: 1, quantity: 2, unit_price: 1000 }],
});
const summary = { customer_name: "ACME", cartons: 2, total: 2000 };

function mockFetch(handler: (body: QueuedRequestPayload) => Response | Promise<Response>) {
  const calls: string[] = [];
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    calls.push(body.client_ref);
    return handler(body);
  }) as typeof fetch;
  return calls;
}

beforeEach(async () => {
  globalThis.fetch = realFetch;
  for (const i of await queueAll()) await queueDelete(i.client_ref);
});

test("successful sync sends oldest first and empties the queue", async () => {
  await enqueueRequest("7", payload("ref-aaaaaaaa"), summary);
  await new Promise((r) => setTimeout(r, 5));
  await enqueueRequest("7", payload("ref-bbbbbbbb"), summary);
  const calls = mockFetch(() => new Response(JSON.stringify({ id: 1 }), { status: 201 }));
  const r = await syncQueue("7");
  assert.deepEqual(calls, ["ref-aaaaaaaa", "ref-bbbbbbbb"]);
  assert.equal(r.sent, 2);
  assert.equal((await queueAll()).length, 0);
});

test("only the signed-in user's items are sent", async () => {
  await enqueueRequest("7", payload("ref-mine0001"), summary);
  await enqueueRequest("8", payload("ref-other001"), summary);
  const calls = mockFetch(() => new Response("{}", { status: 201 }));
  await syncQueue("7");
  assert.deepEqual(calls, ["ref-mine0001"]);
  assert.equal((await queueAll()).length, 1);
});

test("network failure keeps the request queued", async () => {
  await enqueueRequest("7", payload("ref-net00001"), summary);
  globalThis.fetch = (async () => {
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
  const r = await syncQueue("7");
  assert.equal(r.sent, 0);
  assert.equal(r.remaining, 1);
  const [item] = await queueAll();
  assert.equal(item.status, "pending");
});

test("a 400 marks the item failed (kept, with the reason) and continues", async () => {
  await enqueueRequest("7", payload("ref-bad00001"), summary);
  await new Promise((r) => setTimeout(r, 5));
  await enqueueRequest("7", payload("ref-good0001"), summary);
  mockFetch((b) =>
    b.client_ref === "ref-bad00001"
      ? new Response(JSON.stringify({ error: "Customer not found" }), { status: 400 })
      : new Response("{}", { status: 201 })
  );
  const r = await syncQueue("7");
  assert.equal(r.sent, 1);
  assert.equal(r.failed, 1);
  const left = await queueAll();
  assert.equal(left.length, 1);
  assert.equal(left[0].status, "failed");
  assert.equal(left[0].error, "Customer not found");
});

test("a 401 stops and asks the user to sign in", async () => {
  await enqueueRequest("7", payload("ref-auth0001"), summary);
  mockFetch(() => new Response("{}", { status: 401 }));
  const r = await syncQueue("7");
  assert.equal(r.needsLogin, true);
  assert.equal((await queueAll()).length, 1);
});

test("a 500 keeps the item pending for retry", async () => {
  await enqueueRequest("7", payload("ref-5xx00001"), summary);
  mockFetch(() => new Response("{}", { status: 500 }));
  const r = await syncQueue("7");
  assert.equal(r.remaining, 1);
  assert.equal((await queueAll())[0].status, "pending");
});
