import PageHeader from "@/components/dashboard/PageHeader";
import UsersTable, { type User } from "./UsersTable";

type DbUser = {
  _id: string;
  name?: string;
  email?: string;
  image?: string;
  phone?: string;
  role?: string;
  status?: string;
  createdAt?: string;
};

export default async function AdminUsersPage() {
  const res = await fetch(`${process.env.BACKEND_URL}/users`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to load users");
  }

  const data: DbUser[] = await res.json();

  // Match the database fields with the table fields
  const users: User[] = data.map((user) => ({
    id: user._id,
    name: user.name ?? "—",
    email: user.email ?? "—",
    phone: user.phone ?? "—",
    image: user.image,
    role: (user.role ?? "user") as User["role"],
    joined: user.createdAt?.slice(0, 10) ?? "—",
    status: (user.status ?? "Active") as User["status"],
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Users"
        description="See who uses HairCutter and their account status."
      />

      <UsersTable users={users} />
    </div>
  );
}