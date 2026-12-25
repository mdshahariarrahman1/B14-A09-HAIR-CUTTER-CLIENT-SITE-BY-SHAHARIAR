import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock,
  Mail,
  MapPin,
  Phone,
  Scissors,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Roboto, Teko } from "next/font/google";

import { cn } from "@/lib/utils";

const heading = Teko({ subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Roboto({ subsets: ["latin"], weight: ["300", "400", "500"] });

// TODO: replace these sample values with your real salon information
const salon = {
  name: "Your Salon Name",
  tagline: "Sharp cuts, calm chairs and careful hands.",
  about:
    "Write a few lines about your salon here: when it started, what you are best at, and what a customer can expect on a visit.",
  address: "House 00, Road 00, Your Area, Your City",
  phone: "+880 1XXX-XXXXXX",
  email: "hello@yoursalon.com",
  hours: [
    { day: "Saturday – Thursday", time: "9:00 AM – 8:00 PM" },
    { day: "Friday", time: "2:00 PM – 8:00 PM" },
  ],
};

const features = [
  { icon: Users, title: "Skilled stylists", text: "Describe your team and their experience." },
  { icon: ShieldCheck, title: "Clean tools", text: "Describe how you keep tools and chairs clean." },
  { icon: Sparkles, title: "Quality products", text: "Mention the products you use." },
];

const card =
  "rounded-2xl border border-[#f0e9e2] bg-[#fdfbf9] p-7 shadow-[0_12px_30px_-18px_rgba(60,30,40,0.35)]";

const cardTitle = cn(heading.className, "text-3xl font-semibold uppercase tracking-wide text-[#333]");

export default function SalonDetailsPage() {
  return (
    <section className={cn(body.className, "min-h-screen bg-white px-6 pb-24 pt-20 text-[#333]")}>
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-[#888] transition hover:text-[#d98a2b]"
        >
          <ArrowLeft className="size-4" /> Back to Home
        </Link>

        {/* Heading */}
        <div className="mt-8 flex flex-col items-center text-center">
          <h1
            className={cn(
              heading.className,
              "text-[56px] font-bold uppercase leading-none tracking-wide",
            )}
          >
            Salon Details
          </h1>
          <p className="mt-5 text-[13px] font-medium uppercase tracking-[0.3em] text-[#d98a2b]">
            Get to know us
          </p>
          <div className="mt-2.5 flex w-52 items-center gap-2">
            <span className="h-px flex-1 bg-[#e5e5e5]" />
            <Scissors className="size-4 -rotate-90" />
            <span className="h-px flex-1 bg-[#e5e5e5]" />
          </div>
        </div>

        {/* Banner */}
        <div className="mt-10 rounded-3xl bg-[#2b1d21] px-8 py-14 text-center text-white">
          <h2 className={cn(heading.className, "text-5xl font-semibold uppercase tracking-wide")}>
            {salon.name}
          </h2>
          <p className="mt-2 text-sm text-white/70">{salon.tagline}</p>
          <Link
            href="/services"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#d98a2b] px-7 py-3 text-sm font-medium transition hover:bg-[#c07a22]"
          >
            Book a service <ArrowUpRight className="size-4" />
          </Link>
        </div>

        {/* About + hours */}
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className={card}>
            <h2 className={cardTitle}>About the salon</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#6f6266]">{salon.about}</p>
          </div>

          <div className={card}>
            <h2 className={cn(cardTitle, "flex items-center gap-2")}>
              <Clock className="size-5 text-[#d98a2b]" /> Opening hours
            </h2>
            <ul className="mt-4 divide-y divide-[#eee6df] text-sm">
              {salon.hours.map((h) => (
                <li key={h.day} className="flex justify-between gap-4 py-3">
                  <span className="text-[#6f6266]">{h.day}</span>
                  <span className="font-medium">{h.time}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Features */}
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className={cn(card, "text-center")}>
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#d98a2b]/10">
                <Icon className="size-5 text-[#d98a2b]" />
              </span>
              <h3 className={cn(cardTitle, "mt-4 text-2xl")}>{title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-[#6f6266]">{text}</p>
            </div>
          ))}
        </div>

        {/* Contact */}
        <div className={cn(card, "mt-6")}>
          <h2 className={cardTitle}>Visit or contact us</h2>
          <div className="mt-5 grid gap-5 text-sm md:grid-cols-3">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(salon.address)}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-start gap-3 hover:text-[#d98a2b]"
            >
              <MapPin className="size-5 shrink-0 text-[#d98a2b]" /> {salon.address}
            </a>
            <a href={`tel:${salon.phone}`} className="flex items-start gap-3 hover:text-[#d98a2b]">
              <Phone className="size-5 shrink-0 text-[#d98a2b]" /> {salon.phone}
            </a>
            <a href={`mailto:${salon.email}`} className="flex items-start gap-3 hover:text-[#d98a2b]">
              <Mail className="size-5 shrink-0 text-[#d98a2b]" /> {salon.email}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
