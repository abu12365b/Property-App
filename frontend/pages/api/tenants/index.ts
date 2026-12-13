import { validCurrency, whole } from "@/lib/currency";
import { unitKey, day, inventory, occupied } from "@/lib/portfolio";
import { apiGuard } from "@/lib/access";
import { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";

// Valid tenant status options
const TENANT_STATUSES = {
  active: "Active",
  moved_out: "Moved Out",
  inactive: "Inactive", 
  evicted: "Evicted",
  pending: "Pending"
} as const;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!(await apiGuard(req, res))) return;
  if (req.method === "POST") {
    const data = req.body;

    // Validate required fields
    const requiredFields = ["property_id", "unit_number", "name", "monthly_rent", "lease_start", "status"];
    for (const field of requiredFields) {
      if (!data[field] && data[field] !== 0) {
        return res.status(400).json({ error: `Missing required field: ${field}` });
      }
    }

    // Validate status is valid
    const validStatuses = Object.keys(TENANT_STATUSES);
    if (!validStatuses.includes(data.status)) {
      return res.status(400).json({ 
        error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` 
      });
    }

    // Validate monthly rent
    const monthlyRent = parseFloat(data.monthly_rent);
    if (!validCurrency(data.currency) || (whole(data.currency) && !Number.isInteger(monthlyRent)) || isNaN(monthlyRent) || monthlyRent < 0 || monthlyRent > 9999999999) {
      return res.status(400).json({ 
        error: "Check the currency and rent amount"
      });
    }

    // Validate property_id
    const propertyId = Number(data.property_id);
    if (isNaN(propertyId) || propertyId <= 0) {
      return res.status(400).json({ 
        error: "Property ID must be a valid positive number" 
      });
    }

    try {

      const number = typeof data.unit_number === "string" ? unitKey(data.unit_number) : "";
      const lease = { status: data.status, lease_start: new Date(data.lease_start),
        lease_end: data.lease_end ? new Date(data.lease_end) : null, unit_number: number };
      if (!number || number.length > 64 || !Number.isFinite(+lease.lease_start) ||
          (lease.lease_end && (!Number.isFinite(+lease.lease_end) || lease.lease_end < lease.lease_start))) {
        return res.status(400).json({ error: "Check the unit number and lease dates." });
      }
      const newTenant = await prisma.$transaction(async tx => {
        const property = await tx.property.findUnique({ where: { id: propertyId },
          select: { total_units: true, units: true, tenants: { select: {
            unit_number: true, lease_start: true, lease_end: true, status: true
          } } }
        });
        if (!property) return null;
        const today = day(new Date());
        const units = inventory(property, today);
        if (!units.numbers.includes(number) && units.numbers.length >= property.total_units) return null;
        if (occupied(lease, today) || !units.numbers.includes(number)) {
          await tx.rentalUnit.upsert({
            where: { property_id_number: { property_id: propertyId, number } },
            create: { property_id: propertyId, number }, update: {}
          });
        }
        return tx.tenant.create({
        data: {
          property_id: Number(data.property_id), // Ensure property_id is a number
          currency: data.currency, unit_number: number,
          name: data.name,
          email: data.email || null,
          phone: data.phone || null,
          monthly_rent: parseFloat(data.monthly_rent), // Ensure monthly_rent is a number
          lease_start: new Date(data.lease_start),
          lease_end: data.lease_end ? new Date(data.lease_end) : null,
          status: data.status,
        },
        });
      }, { isolationLevel: "Serializable" });
      if (!newTenant) return res.status(409).json({ error: "Check the property and available units." });
      res.status(201).json({ id: newTenant.id });
    } catch {
      res.status(500).json({ error: "Failed to create tenant" });
    }
  } else {
    res.setHeader("Allow", ["POST"]);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}
