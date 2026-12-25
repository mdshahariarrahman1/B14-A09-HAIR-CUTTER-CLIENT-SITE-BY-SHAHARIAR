import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth, db } from "@/lib/auth";
import { idFilter, VALID_ID, type AppointmentDoc } from "@/lib/appointments";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!VALID_ID.test(id)) {
    return NextResponse.json({ error: "Invalid appointment ID" }, { status: 400 });
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let doc: AppointmentDoc | null = null;
  try {
    doc = await db
      .collection<AppointmentDoc>("appointments")
      .findOne(idFilter(id));
  } catch {
    return NextResponse.json(
      { error: "Could not load appointment" },
      { status: 502 }
    );
  }

  if (!doc || doc.customerId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (doc.status !== "Confirmed") {
    return NextResponse.json(
      { error: "Payment is only available for confirmed appointments" },
      { status: 403 }
    );
  }

  return NextResponse.redirect(new URL("/payment/success", request.url));
}
