<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project & checks

- Single-package Next.js 16.4.6 App Router app; all code under `src/`. No monorepo, CI, hooks, tests, formatter, or `typecheck` script. npm only (`package-lock.json`).
- Checks: `npm run lint` (`eslint.config.mjs` flat config; no `next lint`) and `npx tsc --noEmit`.
- `README.md` is stock create-next-app boilerplate (wrong paths, other package managers) — trust source/config.

## Setup & auth

- `.env*` is gitignored and required (no code-level fallbacks, `process.env.X!`): `MONGODB_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_IMGBB_API_KEY`, `BACKEND_URL`, `NEXT_PUBLIC_BACKEND_URL`. Local `.env`: both backend URLs `http://localhost:5000`, `BETTER_AUTH_URL=http://localhost:3000`, MongoDB points at remote Atlas (no local mongod needed).
- **Two backend URLs:** server code uses `BACKEND_URL`; client code uses `NEXT_PUBLIC_BACKEND_URL`. Don't swap them.
- Auth: `src/lib/auth.ts` (better-auth + mongo adapter, DB hardcoded `HairCutterDB`), `src/app/api/auth/[...all]/route.ts`, `src/lib/auth-client.ts`. Email/password only; Google button is UI-only. `user.additionalFields.role` has `input: false` and default `"customer"` — never send `role` from sign-up.
- Sign-up, `dashboard/ProfileForm.tsx`, and `dashboard/ServiceForm.tsx` upload the image to imgbb client-side first, then send the returned URL to the backend.
- `src/lib/utils.ts` re-exports `cn` from the `cn` npm package (not clsx/tailwind-merge).

## Backend data flow

- Server fetches use `BACKEND_URL` with `cache: "no-store"`:
  - `GET /services_six` → homepage featured (`HomePage_components/ServicesSix.tsx`).
  - `GET /services` → public listing (`app/services/page.tsx`; search/category/sort/pagination are client-side in `ServicesBrowser.tsx`), `HomePage_components/CategoriesSection.tsx`, admin services list, and `dashboard/admin/services/[id]/edit` (finds by id in the list; no `/services/:id` call).
  - `app/services/[id]/page.tsx` tries `GET /services/:id`, falls back to `/services`; ids must match `/^[a-f\d]{24}$/i` or it shows "Invalid service".
  - `GET /users` → admin users page **throws** on non-OK; other fetches swallow errors into empty/"not found" UI, so blank data means the backend is missing/unreachable.
- Client mutations use `NEXT_PUBLIC_BACKEND_URL`: `siteComponents/DeleteComponents.tsx` DELETE `/services/:id`; `ProfileForm.tsx` GET/PATCH `/users/:id`; `ServiceForm.tsx` POST (new) / PATCH (edit) `/services`.
- Backend docs: `_id` (string or `{$oid}`), `isActive`, `price`, `duration`/`durationMinutes`; `isActive === false` is filtered out of lists.

## Unfinished wiring (not bugs to chase)

- `app/services/[id]/BookingForm.tsx` POSTs to `/api/appointments` — no such route (404). `/services/[id]/book` is a static form using `mock-data` whose `onSubmit` only calls `preventDefault()`.
- `/payment/success` and `/payment/cancel` are static confirmations; no payment provider.
- Detail page expects login protection in a future `proxy.ts` and hardcodes `isAdmin = false`; `dashboard/RoleGuard.tsx` redirects client-side after hydration only — no server-side role enforcement.
- Navbar "Salon Details" links to `/salons`, which doesn't exist.

## Next.js 16 / config

- Version-matched docs in `node_modules/next/dist/docs/`; `params`/`searchParams` are Promises (`await` them); `middleware.ts` is deprecated → `proxy.ts` (neither exists yet).
- `next.config.ts`: `reactCompiler`, `experimental.agentFeedback`, permissive image `remotePatterns`, Tailwind 4 via the Turbopack CSS rule; `cacheComponents`/`partialPrefetching` are off.
- `cache: "no-store"` routes are dynamic; `next build` logs benign "Dynamic server usage ... couldn't be rendered statically" from `catch` blocks but succeeds.

## UI / dashboards

- Tailwind 4 CSS-first: no `tailwind.config` or PostCSS config; theme in `src/app/globals.css`. shadcn `base-nova` on `@base-ui/react` (not Radix), `lucide` icons, alias `@/*` → `./src/*`.
- Google fonts via `next/font/google` (Teko, Rajdhani, Oxanium, Roboto) need network at dev/build time; in dashboards use `font-heading`/`font-body` CSS vars instead of new font imports.
- Root layout renders `SiteNavbar` + `FooterSection` on every route; `SiteNavbar` returns `null` on `/` so the homepage renders its own transparent `Navbar`. `src/app/page.tsx` composes Navbar, HeroSection, ServiceUiCards, AboutVideoSection, CategoriesSection, ServicesSix, PriceTable; `(auth)` route group provides `/sign-in`, `/sign-up`.
- Dashboards (`src/app/dashboard/{customer,admin}`, shared `src/components/dashboard/`) are mostly UI-only from `mock-data.ts`/`service-data.ts`; `ProfileForm` and `ServiceForm` are the real imgbb + backend exceptions.
- Dashboard tokens are scoped via `.dashboard-scope` in `globals.css`; portaled content (dropdown, select, collapsed sidebar tooltips) needs `dashboard-scope` on its own class. Sidebar uses `collapsible="icon"` with `sidebar_state` cookie (Cmd/Ctrl+B).
