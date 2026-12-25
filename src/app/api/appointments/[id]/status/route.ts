import { headers } from "next/headers";

import { auth, db } from "@/lib/auth";
import {
  formatRequestedAt,
  idFilter,
  toDashboardAppointment,
  VALID_ID,
  type AppointmentDoc,
  type AppointmentStatus,
} from "@/lib/appointments";

export async function PATCH(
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
  if (session.user.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { status?: unknown };
  try {
    body = (await request.json()) as { status?: unknown };
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
  const status = body.status;
  if (status !== "Confirmed" && status !== "Cancelled") {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  try {
    const appointments = db.collection<AppointmentDoc>("appointments");
    const current = await appointments.findOne(idFilter(id));
    if (!current) {
      return Response.json({ error: "Appointment not found" }, { status: 404 });
    }

    const allowed: AppointmentStatus[] =
      current.status === "Pending" ? ["Confirmed", "Cancelled"] : ["Cancelled"];
    if (!allowed.includes(status)) {
      return Response.json(
        { error: "Status change is not allowed" },
        { status: 409 }
      );
    }

    const updatedAt = formatRequestedAt();
    const res = await appointments.updateOne(idFilter(id), {
      $set: { status, updatedAt },
    });
    if (!res.matchedCount) {
      return Response.json({ error: "Appointment not found" }, { status: 404 });
    }

    return Response.json({
      ok: true,
      appointment: toDashboardAppointment({ ...current, status, updatedAt }),
    });
  } catch {
    return Response.json(
      { error: "Could not update appointment" },
      { status: 502 }
    );
  }
}
