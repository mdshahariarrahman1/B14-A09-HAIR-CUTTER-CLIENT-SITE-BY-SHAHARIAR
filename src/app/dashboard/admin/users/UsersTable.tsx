"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";

import StatusBadge from "@/components/dashboard/StatusBadge";
import type { users as mockUsers } from "@/components/dashboard/mock-data";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type User = (typeof mockUsers)[number] & { image?: string };

function RoleBadge({ role }: { role: string }) {
  const isAdmin = role.toLowerCase() === "admin";
  const Icon = isAdmin ? ShieldCheck : UserRound;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        isAdmin
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-border bg-muted text-muted-foreground"
      )}
    >
      <Icon className="size-3.5" />
      {isAdmin ? "Admin" : "Customer"}
    </span>
  );
}

export default function UsersTable({ users }: { users: User[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [changingRoleId, setChangingRoleId] = useState<string | null>(null);
  const rows = users.filter((item) =>
    `${item.name} ${item.email}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  const handleRoleChange = async (
    userId: string,
    role: "admin" | "customer"
  ) => {
    setChangingRoleId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) throw new Error("Role update failed");
      toast.success(
        role === "admin"
          ? "User promoted to Admin"
          : "User demoted to Customer"
      );
      router.refresh();
    } catch {
      toast.error("Could not update user role");
    } finally {
      setChangingRoleId(null);
    }
  };

  return (
    <Card className="border-primary/20">
      <CardContent className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search users…"
            className="pl-9"
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-12 text-center text-muted-foreground"
                >
                  No users match your search.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={40}
                          height={40}
                          className="size-10 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold uppercase text-primary">
                          {item.name.charAt(0)}
                        </span>
                      )}
                      <span className="font-medium">{item.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{item.email}</TableCell>
                  <TableCell>{item.phone}</TableCell>
                  <TableCell>
                    <RoleBadge role={item.role} />
                  </TableCell>
                  <TableCell>{item.joined}</TableCell>
                  <TableCell>
                    <StatusBadge status={item.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      <details className="relative">
                        <summary
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "cursor-pointer list-none [&::-webkit-details-marker]:hidden"
                          )}
                        >
                          Details
                        </summary>
                        <div className="absolute right-0 top-full z-20 mt-2 w-72 rounded-xl border border-border bg-card p-4 text-sm shadow-xl">
                          <p className="font-heading font-semibold">{item.name}</p>
                          <dl className="mt-3 space-y-2 text-xs">
                            <div>
                              <dt className="text-muted-foreground">User ID</dt>
                              <dd>{item.id}</dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Email</dt>
                              <dd>{item.email}</dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Phone</dt>
                              <dd>{item.phone}</dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Joined</dt>
                              <dd>{item.joined}</dd>
                            </div>
                          </dl>
                          {item.role.toLowerCase() === "admin" ? (
                            <button
                              type="button"
                              disabled={changingRoleId === item.id}
                              onClick={() => handleRoleChange(item.id, "customer")}
                              className={cn(
                                buttonVariants({ variant: "outline", size: "sm" }),
                                "mt-3"
                              )}
                            >
                              {changingRoleId === item.id
                                ? "Updating…"
                                : "Demote to Customer"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={changingRoleId === item.id}
                              onClick={() => handleRoleChange(item.id, "admin")}
                              className={cn(
                                buttonVariants({ variant: "outline", size: "sm" }),
                                "mt-3"
                              )}
                            >
                              {changingRoleId === item.id
                                ? "Updating…"
                                : "Promote to Admin"}
                            </button>
                          )}
                        </div>
                      </details>
                      <button
                        type="button"
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        {item.status === "Blocked" ? "Unblock" : "Block"}
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}