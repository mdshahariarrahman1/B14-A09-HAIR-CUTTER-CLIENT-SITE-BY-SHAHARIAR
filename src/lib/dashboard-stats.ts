import { db } from "@/lib/auth";
import { docId, type AppointmentDoc } from "@/lib/appointments";

export type Stat = { label: string; value: string; hint?: string };

export type AdminTransactionRow = {
  id: string;
  customer: string;
  date: string;
  service: string;
  amount: number;
  status: string;
};

export type CustomerRecentRow = {
  id: string;
  service: string;
  date: string;
  time: string;
  status: string;
};

type DbUser = { _id: unknown; role?: string };
type DbService = { _id: unknown; status?: string; isActive?: boolean };

const isActiveService = (doc: DbService) =>
  doc.status === "Active" ||
  (doc.status == null && doc.isActive !== false);

async function fetchBackendList(
  path: string
): Promise<Record<string, unknown>[] | null> {
  const base = process.env.BACKEND_URL;
  if (!base) return null;
  try {
    const res = await fetch(`${base}${path}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? (data as Record<string, unknown>[]) : null;
  } catch {
    return null;
  }
}

async function getAppointments(filter: Record<string, unknown>) {
  try {
    return await db
      .collection<AppointmentDoc>("appointments")
      .find(filter)
      .sort({ requestedAt: -1 })
      .toArray();
  } catch {
    return [];
  }
}

export async function getAdminOverviewData(): Promise<{
  stats: Stat[];
  transactions: AdminTransactionRow[];
}> {
  const [backendUsers, backendServices, appointments] = await Promise.all([
    fetchBackendList("/users"),
    fetchBackendList("/services"),
    getAppointments({}),
  ]);

  let totalUsers = 0;
  let admins = 0;
  if (backendUsers) {
    totalUsers = backendUsers.length;
    admins = backendUsers.filter((u) => u.role === "admin").length;
  } else {
    try {
      const users = db.collection<DbUser>("user");
      totalUsers = await users.countDocuments({});
      admins = await users.countDocuments({ role: "admin" });
    } catch {
      totalUsers = 0;
      admins = 0;
    }
  }
  const customers = Math.max(0, totalUsers - admins);

  let totalServices = 0;
  let activeServices = 0;
  if (backendServices) {
    totalServices = backendServices.length;
    activeServices = backendServices.filter((s) =>
      isActiveService(s as DbService)
    ).length;
  } else {
    try {
      const services = db.collection<DbService>("services");
      totalServices = await services.countDocuments({});
      activeServices = (await services.find({}).toArray()).filter(
        isActiveService
      ).length;
    } catch {
      totalServices = 0;
      activeServices = 0;
    }
  }

  const pending = appointments.filter((a) => a.status === "Pending").length;
  const confirmed = appointments.filter((a) => a.status === "Confirmed").length;
  const cancelled = appointments.filter((a) => a.status === "Cancelled").length;
  const paid = appointments.filter((a) => a.paymentStatus === "Paid").length;

  const stats: Stat[] = [
    {
      label: "Total Registered Customers",
      value: String(customers),
      hint: "All time",
    },
    {
      label: "Total Active Services",
      value: String(activeServices),
      hint: `${Math.max(0, totalServices - activeServices)} inactive`,
    },
    {
      label: "Total Appointment Requests",
      value: String(appointments.length),
      hint: "All time",
    },
    { label: "Pending Appointments", value: String(pending), hint: "Awaiting review" },
    {
      label: "Confirmed Appointments",
      value: String(confirmed),
      hint: "Ready for visits",
    },
    {
      label: "Total Successful Payments",
      value: String(paid),
      hint: "Verified payments",
    },
    { label: "Total Users", value: String(totalUsers), hint: "All accounts" },
    { label: "Total Admins", value: String(admins), hint: "With admin access" },
    {
      label: "Cancelled Appointments",
      value: String(cancelled),
      hint: "All time",
    },
  ];

  const transactions: AdminTransactionRow[] = appointments.slice(0, 4).map((a) => ({
    id: docId(a),
    customer: a.customerName,
    date: a.requestedAt,
    service: a.serviceName,
    amount: Number(a.price) || 0,
    status: a.paymentStatus ?? "Unpaid",
  }));

  return { stats, transactions };
}

function toAppointmentDateTime(date: string, time: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  let normalized = time.trim();
  const meridiem = normalized.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (meridiem) {
    let hour = Number(meridiem[1]) % 12;
    if (meridiem[3].toUpperCase() === "PM") hour += 12;
    normalized = `${String(hour).padStart(2, "0")}:${meridiem[2]}`;
  }
  if (!/^\d{2}:\d{2}$/.test(normalized)) return null;
  const parsed = new Date(`${date}T${normalized}`).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

export async function getCustomerOverviewData(customerId: string): Promise<{
  stats: Stat[];
  appointments: CustomerRecentRow[];
}> {
  const docs = await getAppointments({ customerId });
  const now = Date.now();

  const pending = docs.filter((a) => a.status === "Pending").length;
  const confirmed = docs.filter((a) => a.status === "Confirmed").length;
  const cancelled = docs.filter((a) => a.status === "Cancelled").length;
  const completed = docs.filter((a) => {
    if (a.status !== "Confirmed") return false;
    const at = toAppointmentDateTime(a.date, a.time);
    return at !== null && at < now;
  }).length;

  const stats: Stat[] = [
    {
      label: "Total Appointment Requests",
      value: String(docs.length),
      hint: "All time",
    },
    {
      label: "Pending Appointments",
      value: String(pending),
      hint: "Awaiting confirmation",
    },
    {
      label: "Confirmed Appointments",
      value: String(confirmed),
      hint: "Ready for your visit",
    },
    {
      label: "Cancelled Appointments",
      value: String(cancelled),
      hint: "Past requests",
    },
    {
      label: "Completed Appointments",
      value: String(completed),
      hint: "Visits completed",
    },
  ];

  const appointments: CustomerRecentRow[] = docs.slice(0, 3).map((a) => ({
    id: docId(a),
    service: a.serviceName,
    date: a.date,
    time: a.time,
    status: a.status,
  }));

  return { stats, appointments };
}
