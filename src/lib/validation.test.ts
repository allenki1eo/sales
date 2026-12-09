import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parsePagination,
  parseLineItems,
  roundMoney,
  isIsoDate,
  cleanText,
  canManageStatus,
  canManagePricing,
} from "./validation";

test("parsePagination clamps and never returns NaN", () => {
  assert.deepEqual(parsePagination(new URLSearchParams("page=abc&limit=xyz")), { page: 1, limit: 10, offset: 0 });
  assert.deepEqual(parsePagination(new URLSearchParams("page=-4&limit=-1")), { page: 1, limit: 10, offset: 0 });
  assert.equal(parsePagination(new URLSearchParams("limit=999999")).limit, 100);
  assert.deepEqual(parsePagination(new URLSearchParams("page=3&limit=20")), { page: 3, limit: 20, offset: 40 });
});

test("parseLineItems accepts good lines and computes totals server-side", () => {
  const r = parseLineItems([{ product_id: "5", quantity: 3, unit_price: 42372.88, total_price: 1 }]);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.items[0].product_id, 5);
    assert.equal(r.items[0].total_price, 127118.64);
  }
});

test("parseLineItems rejects bad input", () => {
  for (const bad of [
    null,
    [],
    [{ product_id: 0, quantity: 1, unit_price: 1 }],
    [{ product_id: 1, quantity: 0, unit_price: 1 }],
    [{ product_id: 1, quantity: -2, unit_price: 1 }],
    [{ product_id: 1, quantity: 1.5, unit_price: 1 }],
    [{ product_id: 1, quantity: 1, unit_price: -1 }],
    [{ product_id: 1, quantity: 1, unit_price: "abc" }],
    [{ product_id: 1, quantity: 1, unit_price: Infinity }],
    [{ product_id: 1, quantity: 10_000_000, unit_price: 1 }],
  ]) {
    assert.equal(parseLineItems(bad as unknown).ok, false, JSON.stringify(bad));
  }
});

test("roundMoney removes float noise", () => {
  assert.equal(roundMoney(0.1 + 0.2), 0.3);
  assert.equal(roundMoney(1.005), 1.01);
});

test("isIsoDate / cleanText", () => {
  assert.ok(isIsoDate("2026-12-09"));
  assert.ok(!isIsoDate("2026-13-45"));
  assert.ok(!isIsoDate("09/12/2026"));
  assert.equal(cleanText("  hi  ", 5), "hi");
  assert.equal(cleanText(42 as unknown), "");
  assert.equal(cleanText("abcdef", 3), "abc");
});

test("role helpers", () => {
  assert.ok(canManageStatus("admin") && canManageStatus("accountant"));
  assert.ok(!canManageStatus("sales_officer") && !canManageStatus(undefined));
  assert.ok(canManagePricing("accountant") && !canManagePricing("sales_officer"));
});
