import { headers } from "next/headers";
import { ObjectId, type Filter } from "mongodb";

import { auth, db } from "@/lib/auth";

const VALID_ID = /^[a-f\d]{24}$/i;
type Role = "admin" | "customer";

const isRole = (value: unknown): value is Role =>
  value === "admin" || value === "customer";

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
    return Response.json({ error: "Invalid user ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
  const targetRole = (body as { role?: unknown } | null)?.role;
  if (!isRole(targetRole)) {
    return Response.json({ error: "Invalid role" }, { status: 400 });
  }

  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) {
    return Response.json({ error: "Backend URL not configured" }, { status: 500 });
  }

  // better-auth stores _id as a 24-char hex string; the backend may use ObjectId.
  type UserDoc = { _id: ObjectId | string; role?: string };
  const idFilter: Filter<UserDoc> = {
    $or: [{ _id: id }, { _id: new ObjectId(id) }],
  };
  const updateBackend = (role: Role) =>
    fetch(`${backendUrl}/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
      cache: "no-store",
    });

  try {
    const users = db.collection<UserDoc>("user");
    const target = await users.findOne(idFilter, { projection: { role: 1 } });
    if (!target) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const currentRole: Role = target.role === "admin" ? "admin" : "customer";
    if (currentRole === targetRole) {
      return Response.json(
        { error: "User already has this role" },
        { status: 409 }
      );
    }

    const backendRes = await updateBackend(targetRole);
    if (!backendRes.ok) {
      return Response.json(
        { error: "Backend role update failed" },
        { status: 502 }
      );
    }

    const mongoRes = await users.updateOne(idFilter, {
      $set: { role: targetRole },
    });
    if (!mongoRes.matchedCount) {
      await updateBackend(currentRole).catch(() => {});
      return Response.json(
        { error: "MongoDB role update failed" },
        { status: 502 }
      );
    }

    return Response.json({ ok: true, role: targetRole });
  } catch {
    return Response.json({ error: "Role update failed" }, { status: 502 });
  }
}
