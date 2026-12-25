import { headers } from "next/headers";

import { auth, db } from "@/lib/auth";
import {
  formatRequestedAt,
  idFilter,
  toDashboardAppointment,
  VALID_ID,
  type AppointmentDoc,
} from "@/lib/appointments";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  }

  const { id } = await params;
  if (!VALID_ID.test(id)) {
    return Response.json({ error: "Invalid appointment ID" }, { status: 400 });
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const appointments = db.collection<AppointmentDoc>("appointments");
    const current = await appointments.findOne(idFilter(id));
    if (!current) {
      return Response.json({ error: "Appointment not found" }, { status: 404 });
    }
    if (current.customerId !== session.user.id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    if (current.status !== "Pending") {
      return Response.json(
        { error: "Only pending appointments can be cancelled" },
        { status: 409 }
      );
    }

    const updatedAt = formatRequestedAt();
    const res = await appointments.updateOne(idFilter(id), {
      $set: { status: "Cancelled", updatedAt },
    });
    if (!res.matchedCount) {
      return Response.json({ error: "Appointment not found" }, { status: 404 });
    }

    return Response.json({
      ok: true,
      appointment: toDashboardAppointment({
        ...current,
        status: "Cancelled",
        updatedAt,
      }),
    });
  } catch {
    return Response.json(
      { error: "Could not cancel appointment" },
      { status: 502 }
    );
  }
}
