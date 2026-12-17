import Image from "next/image";
import Link from "next/link";
import { Scissors } from "lucide-react";
import { Roboto, Teko } from "next/font/google";

import { cn } from "@/lib/utils";

const heading = Teko({ subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Roboto({ subsets: ["latin"], weight: ["300", "400", "500"] });

const FALLBACK_IMAGE = "/images/img-34.webp";

type Category = {
  name: string;
  count: number;
  image: string;
};

type ServiceDoc = {
  category?: string;
  isActive?: boolean;
  image?: string;
};

// Categories are derived from the same service list the services page uses,
// so a card always leads to a page that actually has matching items.
async function getCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${process.env.BACKEND_URL}/services`, {
      cache: "no-store",
    });
    if (!res.ok) return [];

    const data: ServiceDoc[] = await res.json();

    const grouped = new Map<string, Category>();
    for (const doc of data) {
      if (doc.isActive === false || !doc.category) continue;

      const existing = grouped.get(doc.category);
      if (existing) {
        existing.count += 1;
        if (existing.image === FALLBACK_IMAGE && doc.image) {
          existing.image = doc.image;
        }
      } else {
        grouped.set(doc.category, {
          name: doc.category,
          count: 1,
          image: doc.image || FALLBACK_IMAGE,
        });
      }
    }

    return Array.from(grouped.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  } catch (error) {
    console.error("Failed to load categories:", error);
    return [];
  }
}

const CategoriesSection = async () => {
  const categories = await getCategories();

  if (categories.length === 0) return null;

  return (
    <section
      className={cn(body.className, "bg-white px-6 pb-24 pt-20 text-[#333]")}
    >
      <div className="flex flex-col items-center text-center">
        <h2
          className={cn(
            heading.className,
            "text-[56px] font-bold uppercase leading-none tracking-wide text-[#333]",
          )}
        >
          Browse by Category
        </h2>

        <p className="mt-5 text-[13px] font-medium uppercase tracking-[0.3em] text-[#d98a2b]">
          Find exactly what you need
        </p>

        <div className="mt-2.5 flex w-52.5 items-center gap-2">
          <span className="h-px flex-1 bg-[#e5e5e5]" />
          <Scissors className="size-4 -rotate-90 text-[#333]" />
          <span className="h-px flex-1 bg-[#e5e5e5]" />
        </div>
      </div>

      <div className="mx-auto mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-280">
        {categories.map(({ name, count, image }) => (
          <Link
            key={name}
            href={`/services?category=${encodeURIComponent(name)}`}
            aria-label={`Browse ${name} services`}
            className={cn(
              body.className,
              "group relative flex min-h-60 items-center justify-center overflow-hidden rounded-xl border border-[#d98a2b] bg-[#1a1208] text-center sm:min-h-70 lg:min-h-80",
              "transition-transform duration-500 hover:-translate-y-2 hover:shadow-[0_20px_50px_rgba(0,0,0,0.08)]",
              "focus-visible:ring-2 focus-visible:ring-[#d98a2b] focus-visible:ring-offset-2",
            )}
          >
            <Image
              src={image}
              alt=""
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-110"
            />

            <div className="absolute inset-0 bg-linear-to-t from-[#1a1208]/80 via-[#1a1208]/45 to-[#1a1208]/30 transition-opacity duration-500 group-hover:opacity-90" />

            <div className="relative z-10 px-6">
              <h3
                className={cn(
                  heading.className,
                  "text-[30px] font-semibold uppercase leading-none tracking-wide text-[#fdfbf9] sm:text-[38px]",
                )}
              >
                {name}
              </h3>

              <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.2em] text-[#fdfbf9]/80">
                {count} {count === 1 ? "service" : "services"}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default CategoriesSection;
