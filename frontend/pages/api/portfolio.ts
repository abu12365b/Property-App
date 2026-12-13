import { validCurrency, whole } from "@/lib/currency";
﻿import type { NextApiRequest, NextApiResponse } from "next";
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
    const { currency, entity, description, category, notes, recurring } = req.body;
    if (!validCurrency(currency)) return invalid();
    if (kind === "currency") {
      const args = { where: { id }, data: { currency }, select: { id: true } };
      switch (entity) {
        case "tenant": await prisma.tenant.update(args); break;
        case "property": await prisma.property.update(args); break;
        case "expense": await prisma.expense.update(args); break;
        case "payment": await prisma.payment.update(args); break;
        case "financial": await prisma.financial.update(args); break;
        default: return invalid();
      }
      return res.status(204).end();
    }
    if ((whole(currency) && !Number.isInteger(Number(amount))) || typeof amount !== "string" || !/^\d{1,10}(\.\d{1,2})?$/.test(amount) ||
        Number(amount) <= 0 || typeof date !== "string" || !/^20\d\d-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || day(new Date(date)) !== date || date > day(new Date()) ||
        typeof requestId !== "string" || !/^[a-f0-9-]{36}$/.test(requestId)) return invalid();
    if (kind === "expense") {
      if (typeof description !== "string" || !description.trim() || description.length > 250 ||
          typeof category !== "string" || !category.trim() || category.length > 64 ||
          typeof notes !== "string" || notes.length > 2000 || typeof recurring !== "boolean") return invalid();
      const expense = await prisma.expense.create({
        data: { property_id: id, currency, amount: Number(amount), date: new Date(date),
          description: description.trim(), category: category.trim(), notes: notes.trim() || null, recurring, request_id: requestId },
        select: { id: true }
      });
      return res.status(201).json(expense);
    }
    if (kind !== "payment" || typeof period !== "string" || !/^20\d\d-(0[1-9]|1[0-2])$/.test(period) ||
        !["Transfer","Cash","Cheque","Card","Other"].includes(method)) return invalid();
    const tenant = await prisma.tenant.findUnique({ where: { id }, select: { currency: true } });
    if (tenant?.currency !== currency) return invalid();
    const result = await prisma.payment.create({
      data: { currency, tenant_id: id, amount: Number(amount), method, date: new Date(date),
        allocation: { create: { period, request_id: requestId } } },
      select: { id: true }
    });
    return res.status(201).json(result);
  } catch {
    return res.status(409).json({ error: "Could not save. Check for an existing entry before retrying." });
  }
}
