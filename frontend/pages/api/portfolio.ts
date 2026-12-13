import type { NextApiRequest, NextApiResponse } from "next";
import { apiGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { day, inventory, unitKey } from "@/lib/portfolio";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!(await apiGuard(req, res))) return;
  if (req.method !== "POST") return res.status(405).end();
  const { kind, id, number, amount, date, period, method, requestId } = req.body;
  const invalid = () => res.status(400).json({ error: "Check the record and try again." });
  if (!Number.isSafeInteger(id) || id <= 0) return invalid();
  try {
    if (kind === "unit") {
      if (typeof number !== "string" || !unitKey(number) || unitKey(number).length > 64) return invalid();
      const ok = await prisma.$transaction(async tx => {
        const p = await tx.property.findUnique({ where: { id }, select: {
          total_units: true, units: true, tenants: { select: {
            unit_number: true, status: true, lease_start: true, lease_end: true
          } }
        } });
        if (!p) return false;
        const units = inventory(p, day(new Date()));
        if (units.numbers.includes(unitKey(number)) || units.numbers.length >= p.total_units) return false;
        await tx.rentalUnit.create({ data: { property_id: id, number: unitKey(number) } });
        return true;
      }, { isolationLevel: "Serializable" });
      return ok ? res.status(201).end() : res.status(409).json({ error: "Unit already exists or property is full." });
    }
    if (kind !== "payment" || typeof amount !== "string" || !/^\d{1,7}(\.\d{1,2})?$/.test(amount) ||
        Number(amount) <= 0 || typeof date !== "string" || !/^20\d\d-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || day(new Date(date)) !== date || date > day(new Date()) ||
        typeof period !== "string" || !/^20\d\d-(0[1-9]|1[0-2])$/.test(period) ||
        !["Transfer","Cash","Cheque","Card","Other"].includes(method) ||
        typeof requestId !== "string" || !/^[a-f0-9-]{36}$/.test(requestId)) return invalid();
    const result = await prisma.payment.create({
      data: { tenant_id: id, amount: Number(amount), method, date: new Date(date),
        allocation: { create: { period, request_id: requestId } } },
      select: { id: true }
    });
    return res.status(201).json(result);
  } catch {
    return res.status(409).json({ error: "Could not save. Check for an existing entry before retrying." });
  }
}
