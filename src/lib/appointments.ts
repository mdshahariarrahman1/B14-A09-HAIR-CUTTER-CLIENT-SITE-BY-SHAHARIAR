import { ObjectId, type Filter } from "mongodb";

import type { Appointment } from "@/components/dashboard/mock-data";

export const VALID_ID = /^[a-f\d]{24}$/i;
export const APPOINTMENT_IMAGE_FALLBACK = "/images/img-34.webp";

export type AppointmentStatus = "Pending" | "Confirmed" | "Cancelled";
export type PaymentStatus = "Unpaid" | "Paid";

export type AppointmentDoc = {
  _id: ObjectId | string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  serviceId: string;
  serviceName: string;
  serviceCategory?: string;
  serviceImage?: string;
  date: string;
  time: string;
  sessions?: number;
  durationMinutes?: number;
  duration?: string;
  price: number;
  notes?: string;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  requestedAt: string;
  updatedAt?: string;
};

export const docId = (doc: { _id: ObjectId | string }) =>
  typeof doc._id === "string" ? doc._id : doc._id.toHexString();

export const idFilter = (id: string): Filter<AppointmentDoc> => ({
  $or: [{ _id: id }, { _id: new ObjectId(id) }],
});

export function toDashboardAppointment(doc: AppointmentDoc): Appointment {
  return {
    id: docId(doc),
    date: doc.date,
    time: doc.time,
    service: doc.serviceName,
    category: doc.serviceCategory ?? "Service",
    image: doc.serviceImage || APPOINTMENT_IMAGE_FALLBACK,
    customer: doc.customerName,
    customerEmail: doc.customerEmail,
    duration:
      doc.duration ??
      (doc.durationMinutes ? `${doc.durationMinutes} min` : "—"),
    price: Number(doc.price) || 0,
    status: doc.status,
    paymentStatus: doc.paymentStatus ?? "Unpaid",
    message: doc.notes,
    requestedAt: doc.requestedAt,
  };
}

export function formatRequestedAt(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export type CanonicalService = {
  name: string;
  category?: string;
  image?: string;
  price: number;
  duration?: string | number;
};

function docIdForService(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "$oid" in value) {
    const oid = (value as { $oid?: unknown }).$oid;
    return typeof oid === "string" ? oid : null;
  }
  return null;
}

// The Express backend exposes GET /services (there is no /services/:id route).
export async function fetchBackendService(
  id: string
): Promise<CanonicalService | null> {
  const base = process.env.BACKEND_URL;
  if (!base) return null;

  try {
    const res = await fetch(`${base}/services`, { cache: "no-store" });
    if (!res.ok) return null;
    const list = (await res.json()) as Record<string, unknown>[];
    const match = list.find(
      (doc) =>
        docIdForService(doc._id) === id &&
        doc.isActive !== false &&
        doc.status !== "Inactive"
    );
    if (!match) return null;
    return {
      name: String(match.name),
      category: match.category ? String(match.category) : undefined,
      image: match.image ? String(match.image) : undefined,
      price: Number(match.price) || 0,
      duration: match.duration as string | number | undefined,
    };
  } catch {
    return null;
  }
}
