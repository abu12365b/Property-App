import { apiGuard } from "@/lib/access";
import { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../../lib/prisma";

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
  const { id } = req.query;

  if (req.method === "PATCH") {
    const tenantId = Number(id);

    // Validate the `id`
    if (isNaN(tenantId)) {
      return res.status(400).json({ error: "Invalid tenant ID" });
    }

    const { status } = req.body;

    // Validate status
    const allowedStatuses = Object.keys(TENANT_STATUSES);
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ 
        error: `Invalid status. Must be one of: ${allowedStatuses.join(", ")}` 
      });
    }

    try {
      const updatedTenant = await prisma.tenant.update({
        where: { id: tenantId },
        data: { status },
        select: {
          id: true,
          name: true,
          status: true,
        },
      });

      res.status(200).json(updatedTenant);
    } catch (error: unknown) {
      // Type guard for Prisma errors
      function isPrismaError(err: unknown): err is { code: string } {
        return (
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          typeof (err as { code?: unknown }).code === "string"
        );
      }

      if (error instanceof Error) {
        if (isPrismaError(error) && error.code === "P2025") {
          res.status(404).json({ error: "Tenant not found" });
        } else {
          res.status(500).json({ error: "Failed to update tenant status" });
        }
      } else {
        res.status(500).json({ error: "An unknown error occurred" });
      }
    }
  } else {
    res.setHeader("Allow", ["PATCH"]);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}