// Run with node --experimental-strip-types --test portfolio.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { inventory, balance, shift } from "./lib/portfolio.ts";

const lease = {
  status: "active", unit_number: "A", monthly_rent: 999.99,
  lease_start: new Date("2026-01-15"), lease_end: new Date("2026-11-30")
};

test("rent begins on the lease date and ends after the final month", () => {
  assert.equal(balance(lease, "2026-01", "2026-01-14", 0).status, "Upcoming");
  assert.equal(balance(lease, "2026-01", "2026-01-15", 0).status, "Due today");
  assert.equal(balance(lease, "2026-11", "2026-11-02", 0).status, "Overdue");
  assert.equal(balance(lease, "2026-12", "2026-12-02", 0).expected, 0);
  assert.equal(shift("2026-01", -1), "2025-12");
});

test("partial, settled and excess payments stay separate", () => {
  const calculate = paid => balance(lease, "2026-02", "2026-02-15", paid);
  assert.equal(calculate(50000).remaining, 49999);
  assert.equal(calculate(50000).late, true);
  assert.equal(calculate(99999).status, "Paid");
  assert.equal(calculate(100000).status, "Excess");
  assert.equal(calculate(100000).remaining, 0);
});

test("roommates count once and named units persist after move-out", () => {
  const property = { units: [{ number: "A" }, { number: "B" }],
    tenants: [lease, { ...lease, unit_number: " a " }, { ...lease, status: "pending", unit_number: "B" }] };
  assert.deepEqual(inventory(property, "2026-11-30").used, ["A"]);
  assert.deepEqual(inventory(property, "2026-12-01"), { numbers: ["A", "B"], used: [] });
});
