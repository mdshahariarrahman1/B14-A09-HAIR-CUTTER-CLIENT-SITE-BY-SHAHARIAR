<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project & checks

- Single-package Next.js 16.4.6 App Router app, all code under `src/`. No monorepo, CI, pre-commit hooks, tests, or formatter.
- Only checks: `npm run lint` (ESLint flat config `eslint.config.mjs`, no `next lint`) and `npx tsc --noEmit` (no `typecheck` script). npm only (`package-lock.json`).
- `README.md` is stock create-next-app boilerplate (wrong paths, other package managers) — trust source/config.

## Setup & auth

- `.env*` is gitignored; required vars: `MONGODB_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_IMGBB_API_KEY`, `BACKEND_URL`, `NEXT_PUBLIC_BACKEND_URL`. The local `.env` sets both backend URLs to `http://localhost:5000`; there is no code-level fallback, so a fresh checkout must define them.
- **Two backend URLs:** server components use `BACKEND_URL`; client code uses `NEXT_PUBLIC_BACKEND_URL` — browser code can't read the unprefixed var. Don't swap them.
- Wiring: `src/lib/auth.ts` (better-auth + mongo adapter, DB name hardcoded `HairCutterDB`), `src/app/api/auth/[...all]/route.ts` (handler), `src/lib/auth-client.ts` (client). Email/password only; the Google button is UI-only. No local mongod needed (`.env` points at a remote Atlas cluster).
- `user.additionalFields.role` is `input: false` with server-side default `"customer"` — never send `role` from sign-up. Sign-up and the dashboard profile/service forms upload the image to imgbb client-side first, then send the returned URL.
- `src/lib/utils.ts` re-exports `cn` from the `cn` npm package, not clsx/tailwind-merge. `src/type.ts` is empty.

## Backend data flow

- Server fetches use `BACKEND_URL`, all with `cache: "no-store"`:
  - `GET /services_six` → homepage featured services (`HomePage_components/ServicesSix.tsx`).
  - `GET /services` → listing (`app/services/page.tsx`); search/category/sort/pagination are client-side in `ServicesBrowser.tsx`. Admin services list and edit pages also fetch this list — `admin/services/[id]/edit` finds by id rather than calling `/services/:id`.
  - `app/services/[id]/page.tsx` tries `GET /services/:id`, falls back to the `/services` list; ids must match `/^[a-f\d]{24}$/i` or it shows "Invalid service".
  - `GET /users` → admin users page; it **throws** on a non-OK response. The other fetches swallow errors into empty/"not found" UI — blank data means the backend is missing/unreachable, not a UI bug.
- Client fetches/mutations use `NEXT_PUBLIC_BACKEND_URL`: `siteComponents/DeleteComponents.tsx` DELETE `/services/:id`; `dashboard/ProfileForm.tsx` GET/PATCH `/users/:id`; `dashboard/ServiceForm.tsx` POST (new) / PATCH (edit) `/services` (plus the imgbb upload).
- Backend docs: `_id` (string or `{$oid}`), `isActive`, `price`, `duration`; `isActive === false` is filtered out of lists.

## Unfinished wiring (not bugs to chase)

- `BookingForm.tsx` (the real form on the service detail page) POSTs to `/api/appointments` — no such route exists; requests 404. The separate `/services/[id]/book` page is a static form using `mock-data` whose `onSubmit` only calls `preventDefault()`.
- `/payment/success` and `/payment/cancel` are static confirmation pages — no payment provider integration.
- The detail page expects login protection in a future `proxy.ts` and hardcodes `isAdmin = false`; role gating isn't wired.
- Logged-in Navbar has a "Salon Details" link to `/salons`, but there is no such route — 404.

## Next.js 16 / config

- Version-matched docs: `node_modules/next/dist/docs/` — read before writing Next code.
- `next.config.ts`: `reactCompiler` + `experimental.agentFeedback` + permissive image `remotePatterns`; Tailwind 4 via the Turbopack CSS rule. `cacheComponents` / `partialPrefetching` are off — partial prefetching is a Cache Components feature, so don't enable it alone.
- `cache: "no-store"` routes are dynamic; `next build` logs benign "Dynamic server usage ... couldn't be rendered statically" messages from their `catch` blocks, but the build succeeds.
- `params` / `searchParams` are Promises — `await` them. `middleware.ts` is deprecated → `proxy.ts` (neither file exists yet).

## UI / dashboards

- Tailwind CSS 4, CSS-first: no `tailwind.config` or PostCSS config; theme in `src/app/globals.css`. shadcn `base-nova` on `@base-ui/react` (not Radix), `lucide` icons, alias `@/*` → `./src/*`.
- Google fonts via `next/font/google` (Teko, Roboto, Rajdhani, Oxanium) — dev/build need network. In dashboards use `font-heading` / `font-body` CSS vars, not new font imports.
- Root layout renders `SiteNavbar` and `FooterSection` on every route; `SiteNavbar` returns `null` on `/` so the homepage can render its own transparent `Navbar`. `src/app/page.tsx` composes Navbar, HeroSection, ServiceUiCards, AboutVideoSection, ServicesSix, PriceTable. The `(auth)` route group gives `/sign-in` and `/sign-up`.
- Dashboards (`src/app/dashboard/{customer,admin}/...`, shared in `src/components/dashboard/`) are largely UI-only: lists/stats come from `mock-data.ts` / `service-data.ts`; `ProfileForm` and `ServiceForm` are the exceptions that do real imgbb + backend calls.
- `RoleGuard.tsx` redirects client-side after hydration only — not authorization; typing another role's URL isn't blocked.
- Dashboard tokens are scoped via `.dashboard-scope` in `globals.css`; portaled content (dropdown, select, collapsed sidebar tooltips) needs `dashboard-scope` on its own class. Sidebar uses `collapsible="icon"` and cookie state (Cmd/Ctrl+B); `use-mobile.ts` uses `useSyncExternalStore`.
