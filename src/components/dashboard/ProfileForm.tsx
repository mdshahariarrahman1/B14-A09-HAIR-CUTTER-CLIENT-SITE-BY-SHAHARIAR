"use client";

import { useEffect, useState } from "react";
import { Camera, Lock } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/lib/auth-client";

const field =
  "h-10 border-border bg-background focus-visible:border-primary focus-visible:ring-primary/40";

const lockedField =
  "h-10 cursor-not-allowed border-dashed border-border bg-muted pr-10 text-muted-foreground focus-visible:ring-0";

function LockIcon() {
  return (
    <Lock
      aria-hidden="true"
      className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
    />
  );
}

export default function ProfileForm() {
  const { data: session, refetch } = useSession();
  const user = session?.user;
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [image, setImage] = useState("");
  const [uploading, setUploading] = useState(false);
  const name = user?.name ?? "";
  const userRole = (user as { role?: string } | undefined)?.role;

  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const userId = user?.id;

  // Load the saved phone number
  useEffect(() => {
    if (!userId) return;

    fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/users/${userId}`)
      .then((res) => res.json())
      .then((data) => setPhone(data.phone ?? ""))
      .catch(() => toast.error("Could not load your profile"));
  }, [userId]);

  // Upload the selected photo to imgbb
  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      return toast.error("Image size must be less than 5MB");
    }

    setUploading(true);
    const toastId = toast.loading("Uploading image...");

    try {
      const imageData = new FormData();
      imageData.append("image", file);

      const res = await fetch(
        `https://api.imgbb.com/1/upload?key=${process.env.NEXT_PUBLIC_IMGBB_API_KEY}`,
        { method: "POST", body: imageData }
      );
      const result = await res.json();

      if (!result.success) throw new Error("Upload failed");

      setImage(result.data.url);
      toast.success("Image uploaded. Now click Save changes", { id: toastId });
    } catch {
      toast.error("Could not upload the image", { id: toastId });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const newName = String(formData.get("name") ?? "").trim();

    if (!userId) return toast.error("Please sign in first");
    if (!newName) return toast.error("Name is required");

    setSaving(true);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/users/${userId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          // Email is not sent, so it cannot change
          body: JSON.stringify({
            name: newName,
            phone: phone.trim(),
            ...(image && { image }),
          }),
        }
      );
      const data = await res.json();

      if (!res.ok || !data.matchedCount) {
        throw new Error("Update failed");
      }

      toast.success("Profile updated successfully");
      await refetch(); // show the new name
    } catch {
      toast.error("Could not update your profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <Card className="h-fit border-primary/20">
        <CardHeader>
          <CardTitle>Profile photo</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 text-center">
          <Avatar className="size-24 ring-2 ring-primary/30">
            <AvatarImage src={image || (user?.image ?? undefined)} alt={name || "Profile"} />
            <AvatarFallback className="bg-primary/15 font-heading text-2xl font-bold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <p className="text-sm text-muted-foreground">
            This preview comes from your signed-in account.
          </p>
          <label
            htmlFor="profile-photo"
            className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 text-xs font-medium transition hover:border-primary"
          >
            <Camera className="size-4" />
            Change photo
          </label>
          <Input
            id="profile-photo"
            type="file"
            accept="image/*"
            className="hidden"
            disabled={uploading}
            onChange={handleImageChange}
          />
        </CardContent>
      </Card>

      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle>Personal details</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            key={user?.id ?? "anonymous"}
            className="grid gap-5 sm:grid-cols-2"
            onSubmit={handleSubmit}
          >
            <div className="space-y-2">
              <Label htmlFor="profile-name">Full name</Label>
              <Input
                id="profile-name"
                name="name"
                className={field}
                defaultValue={name}
                placeholder="Your name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email">Email address</Label>
              <div className="relative">
                <Input
                  id="profile-email"
                  type="email"
                  className={lockedField}
                  defaultValue={user?.email ?? ""}
                  readOnly
                  aria-describedby="profile-email-hint"
                  placeholder="you@example.com"
                />
                <LockIcon />
              </div>
              <p id="profile-email-hint" className="text-xs text-muted-foreground">
                Protected: your email cannot be changed.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-phone">Phone number</Label>
              <Input
                id="profile-phone"
                type="tel"
                className={field}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+880 1XX XXX XXXX"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-role">Account type</Label>
              <div className="relative">
                <Input
                  id="profile-role"
                  className={lockedField}
                  value={userRole === "admin" ? "Admin" : "Customer"}
                  readOnly
                  aria-describedby="profile-role-hint"
                />
                <LockIcon />
              </div>
              <p id="profile-role-hint" className="text-xs text-muted-foreground">
                Protected: your account type cannot be changed.
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-2 sm:col-span-2">
              <Button type="button" variant="outline">
                Cancel
              </Button>
              <Button type="submit" disabled={saving || uploading}>
                Save changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}