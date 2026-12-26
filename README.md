# Ajjoria

Website for Ajjoria, a complete home interiors business in Dehradun. Visitors design each service in live 3D, collect the designs in one project, and send it by WhatsApp or email.

## How the 3D studio works

Everything is in `client/src/features/studio`:

| Folder | Job |
| --- | --- |
| `data/services.ts` | Every service, its options, ready-made looks and advice. **Add or change options here first.** |
| `materials/` | The finish list, and the code that draws wood, stone and tiles from noise (no photo files) |
| `engine/` | Shared 3D parts: camera, lights, wall panels, furniture |
| `scenes/` | One file per service that turns the chosen options into a room |
| `routes/studio-page.tsx` | The page: preview, options, save, share, quote |

The chosen options live in the web address, for example `/services/wall-panelling?profile=fluted&finish=oak`. That is why refresh, back and shared links work with no database.

After changing a scene or a look, retake its sample pictures (needs Playwright): start `npm run dev:client`, then `npm run looks --workspace client`.

Woods and stones are drawn ahead of time, because drawing them in the browser froze the page for seconds. After changing one in `materials/draw.ts` or `materials/finishes.ts`, start `npm run dev:client`, then run `npm run textures --workspace client`.

The gifting products use the same studio for their pictures. Each box is described in `client/src/content/catalogue/gift-designs.ts`; redo them with `npm run looks --workspace client -- gift-`. They are illustrations, so swap in real product photos when you have them.

## How "Use your photo" works

`client/src/features/photo-studio/` puts live 3D wall panels or a false ceiling on the customer's own photo. The photo stays in the browser; nothing is uploaded. `surfaces.ts` holds what differs between a wall and a ceiling.

1. **Mark it.** The visitor drags four dots. From them the code works out where the camera stood, and gives the 3D camera the same position and lens. A wall uses its four corners (`lib/perspective.ts`). A ceiling's near corners are never in the photo, so it uses the far edge and the two side lines instead (`lib/ceiling-view.ts`). If the photo's hidden notes name the lens, `lib/photo-lens.ts` reads it.
2. **Find what is in front.** `lib/wall-mask.ts` fills the surface colour outwards until it meets an outline. What it can't reach is furniture or a fan, and stays in front. The Touch up step fixes mistakes by hand.
3. **Stack the layers.** Photo, then 3D design, then the room's real light and shadow, then the cut-out objects (`lib/layers.ts`). Ceilings also have an evening view, which darkens the photo.

It struggles with busy wallpaper, objects the same colour as the surface (a white fan on a white ceiling), and surfaces that are mostly hidden. Ceiling photos need both far corners, taken facing the wall. The sample rooms are renders from our own studio, not customers' homes.

## Adding contractors' work and reviews

Edit `client/src/content/work.ts` and put the photos and videos in `client/public/work/`. The file explains each step. The section appears on the home page and on the matching service page as soon as there is one entry, and stays hidden until then. Every entry names the contractor and needs `permission: true`, which means you have a written yes.

## Putting changes live

Push to GitHub. `.github/workflows/deploy.yml` checks and builds the site, then saves the finished files to the `live` branch, which Hostinger copies to ajjoria.com. Never edit `live` by hand. If a check fails, the old site stays up.

## Where inquiries go

Inquiries open WhatsApp on the owner's number, set in `client/src/shared/config/env.ts`. To change it, set `VITE_WHATSAPP_NUMBER` in `client/.env` (digits only, country code first) and rebuild. If it is empty, inquiries open as an email to ajjoria.shoppe@gmail.com. The code is `client/src/features/contact/contact-channel.ts`.

The website does not need the server yet.

The `overrides` in the root `package.json` force patched versions of two packages that Prisma pulls in. Remove them once `npm audit` stays clean without them.

## Stack

- Frontend: React, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, React Router, TanStack Query, Zustand, Axios
- Backend: Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, JWT auth foundation, Zod
- Tooling: ESLint, Prettier, strict TypeScript, `.env.example` files

## Project Structure

```text
client/   React + Vite frontend
server/   Express + Prisma backend
```

## Getting Started

1. Install dependencies from the repo root:

   ```bash
   npm install
   ```

2. Copy environment files:

   ```bash
   copy client\\.env.example client\\.env
   copy server\\.env.example server\\.env
   ```

3. Update `server/.env` with your PostgreSQL credentials and a secure `JWT_SECRET`.

4. Generate Prisma client and run migrations:

   ```bash
   npm run prisma:generate --workspace server
   npm run prisma:migrate --workspace server
   ```

5. Start the apps in separate terminals:

   ```bash
   npm run dev --workspace server
   npm run dev --workspace client
   ```

Frontend runs on `http://localhost:5173` and backend runs on `http://localhost:4000`.

## Useful Scripts

```bash
npm run dev:client
npm run dev:server
npm run build          # the website, into client/dist
npm run build:server   # the backend, needs server/.env. The website doesn't use it yet
npm run lint
npm run typecheck
```

## Going live

The website is plain files: build it, then serve `client/dist`. It needs no database and no environment variables.

| Setting | Value |
| --- | --- |
| Root directory | the repo root (`./`), not `client`, because the lock file lives at the root |
| Install | `npm install` |
| Build command | `npm run build` |
| Output folder | `client/dist` |
| Node version | 22 |

`client/public/.htaccess` makes addresses like `/services/gifting` work when opened directly, and sets caching.

## Architecture Notes

- `client/src/app` contains app-wide providers, layouts, and routing.
- `client/src/features` is ready for feature-based UI growth.
- `client/src/shared` contains reusable UI, config, utilities, API setup, and store modules.
- `server/src/modules` groups routes, controllers, and services by domain.
- `server/src/middleware` contains request lifecycle concerns like auth, validation, and error handling.
- `server/src/config` centralizes environment, Prisma, and logger setup.

## API Baseline

- `GET /api/v1/health`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`

## Production Readiness

- Strict TypeScript on both apps
- Environment validation with Zod on the server
- Centralized API error handling
- Prisma-based PostgreSQL access
- JWT signing and auth middleware foundation
- Dark mode-ready frontend shell with scalable UI structure
