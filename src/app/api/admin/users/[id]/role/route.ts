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

  // Express backend and better-auth share HairCutterDB.user, so a direct Mongo
  // update is reflected by GET /users as well as the signed-in session.
  type UserDoc = { _id: ObjectId | string; role?: string };
  const idFilter: Filter<UserDoc> = {
    $or: [{ _id: id }, { _id: new ObjectId(id) }],
  };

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

    const mongoRes = await users.updateOne(idFilter, {
      $set: { role: targetRole },
    });
    if (!mongoRes.matchedCount) {
      return Response.json({ error: "Role update failed" }, { status: 502 });
    }

    return Response.json({ ok: true, role: targetRole });
  } catch {
    return Response.json({ error: "Role update failed" }, { status: 502 });
  }
}
