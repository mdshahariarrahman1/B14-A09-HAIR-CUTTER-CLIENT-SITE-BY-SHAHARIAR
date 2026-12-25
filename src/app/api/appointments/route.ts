import { headers } from "next/headers";
import { ObjectId } from "mongodb";

import { auth, db } from "@/lib/auth";
import {
  docId,
  fetchBackendService,
  formatRequestedAt,
  toDashboardAppointment,
  VALID_ID,
  type AppointmentDoc,
} from "@/lib/appointments";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return Response.json({ error: "Please sign in first" }, { status: 401 });
  }
  if (!session.user.email) {
    return Response.json({ error: "Account email is missing" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const serviceId = String(body.serviceId ?? "");
  const date = String(body.date ?? "").trim();
  const time = String(body.time ?? "").trim();
  const sessions = Number(body.sessions);
  const durationMinutes = Number(body.durationMinutes);
  const notes = body.notes ? String(body.notes).trim() : undefined;

  if (!VALID_ID.test(serviceId)) {
    return Response.json({ error: "Invalid service" }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !time || time.length > 20) {
    return Response.json(
      { error: "A valid date and time are required" },
      { status: 400 }
    );
  }
  if (
    !Number.isInteger(sessions) ||
    sessions < 1 ||
    sessions > 8 ||
    !Number.isFinite(durationMinutes) ||
    durationMinutes <= 0 ||
    durationMinutes > 8 * 60
  ) {
    return Response.json(
      { error: "Invalid booking duration" },
      { status: 400 }
    );
  }

  // Backend and Next.js share HairCutterDB, so this verifies against the same
  // services collection the Express API serves.
  const service = await fetchBackendService(serviceId);
  if (!service) {
    return Response.json(
      { error: "Service is unavailable" },
      { status: 404 }
    );
  }

  const doc: AppointmentDoc = {
    _id: new ObjectId(),
    customerId: session.user.id,
    customerName: session.user.name ?? "",
    customerEmail: session.user.email,
    serviceId,
    serviceName: service.name,
    serviceCategory: service.category,
    serviceImage: service.image,
    date,
    time,
    sessions,
    durationMinutes,
    duration: durationMinutes % 60
      ? `${Math.floor(durationMinutes / 60) ? `${Math.floor(durationMinutes / 60)} hr ` : ""}${durationMinutes % 60} min`
      : `${durationMinutes / 60} hr`,
    price: service.price * sessions,
    notes: notes || undefined,
    status: "Pending",
    paymentStatus: "Unpaid",
    requestedAt: formatRequestedAt(),
  };

  try {
    await db.collection<AppointmentDoc>("appointments").insertOne(doc);
    return Response.json({ ok: true, id: docId(doc) }, { status: 201 });
  } catch {
    return Response.json({ error: "Could not create appointment" }, { status: 502 });
  }
}

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isAdmin = session.user.role === "admin";
  try {
    const filter = isAdmin ? {} : { customerId: session.user.id };
    const docs = await db
      .collection<AppointmentDoc>("appointments")
      .find(filter)
      .sort({ requestedAt: -1 })
      .toArray();

    return Response.json({ appointments: docs.map(toDashboardAppointment) });
  } catch {
    return Response.json(
      { error: "Could not load appointments" },
      { status: 502 }
    );
  }
}
