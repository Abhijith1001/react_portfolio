# SERVER ROOM OS (DEV OS)

An immersive developer portfolio. Visitors arrive in a cinematic 3D server room, walk the aisle to a workstation, log in, and land in **DEV OS** — a macOS-inspired desktop with windowed apps for projects, architecture case studies, a simulated terminal, resume, and contact.

Built with Next.js (App Router), JavaScript/JSX only, Tailwind CSS v4, Three.js + React Three Fiber + Drei, GSAP, Framer Motion, Zustand and Lucide icons.

---

## Quick start

Requires **Node.js 20.9+**.

```bash
npm install
cp .env.example .env.local   # optional — see "Environment variables"
npm run dev                  # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

## Environment variables

All are optional for local development. See `.env.example`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public URL of the deployed site. Used for canonical URLs, Open Graph, sitemap and robots. Defaults to `http://localhost:3000`. |
| `RESEND_API_KEY` | API key from [Resend](https://resend.com). Needed for the contact form to deliver messages. |
| `CONTACT_TO_EMAIL` | Inbox that receives contact messages (comma-separate multiple addresses). |
| `CONTACT_FROM_EMAIL` | Verified sender, e.g. `DEV OS Portfolio <portfolio@your-domain.com>`. Defaults to Resend's `onboarding@resend.dev` test sender, which only delivers to your own Resend account address. |
| `NEXT_PUBLIC_SKAPI_PROJECT_ID` | Project ID from [Skapi](https://www.skapi.com/). Turns on the admin panel and live content (see "Admin panel"). Empty: the site runs purely from `src/data/`. `local` (development only): a browser-only preview backend. |
| `NEXT_PUBLIC_SKAPI_ADMIN_IDS` | Optional, recommended. Comma-separated Skapi user IDs. The site ignores any record not written by one of these accounts. |
| `NEXT_PUBLIC_SKAPI_OWNER_ID` | Only for older Skapi projects that still have a separate service + owner ID. |

Without `RESEND_API_KEY` and `CONTACT_TO_EMAIL`, `POST /api/contact` answers `503 NOT_CONFIGURED` and the Contact app tells the visitor plainly that the message was **not** sent, offering the other contact options instead. It never shows a fake success.

## Admin panel

`/admin` is a content admin backed by [Skapi](https://www.skapi.com/). From it you can:

- **Blog posts:** write in Markdown with a live preview, add a cover image and tags, save drafts, publish or schedule. A **Blog** app appears on the desktop once the first post is published.
- **Projects:** edit any built-in case study, hide it, or add new projects (case-study sections, features, architecture layers, challenges, screenshots with alt text and captions). Sections left empty are hidden on the site.
- **Experience:** edit or add roles, responsibilities, outcomes and dates.
- **Profile:** name, headline, about text, availability, public contact links and a profile photo.
- **Resume:** upload the PDF the Resume app offers for download, or replace and remove it.

The files in `src/data/` stay the base. Saved records are layered on top: a project or role with the same slug/ID replaces the built-in one, and **Revert to built-in** deletes the record. If Skapi is unreachable, visitors still see the built-in content.

### Setting up Skapi

1. Create an account and a project at [skapi.com](https://www.skapi.com/). Copy the **Project ID** (Settings → Information).
2. In the project settings:
   - **Freeze Database: on.** Only admin accounts (access group 90+) can write. This is what protects your content.
   - **Allow Signup: off**, **Anonymous Login: off** and **Prevent Anonymous: on**. Nobody else needs an account or should be able to post.
   - Visitors read content without an account. skapi-js 2.8 blocks signed-out reads on its own when the project's `require_login` option is on (on by default, and not in the dashboard's Advanced settings). The Skapi server serves public tables regardless, so `src/lib/cms/client.js` turns that SDK-side check off. Nothing to change in the dashboard.
   - **CORS:** Skapi allows every origin by default. If you restrict it, include your site's domain and `http://localhost:3000`.
3. Under **Users**, create your account and set its **access group to 99 (admin)**. Sign in at `/admin` with it. The Overview page checks the settings above.
4. Set the environment variables, locally in `.env.local` and on your host:
   ```
   NEXT_PUBLIC_SKAPI_PROJECT_ID=<project id>
   NEXT_PUBLIC_SKAPI_ADMIN_IDS=<your user id, shown on the admin Overview page>
   ```
   Restart the dev server, or redeploy, after changing them.

To try the panel before creating a project, run the dev server with `NEXT_PUBLIC_SKAPI_PROJECT_ID=local`. Everything is then stored in that browser's localStorage only, and production builds ignore the `local` value.

### Good to know

- Everything you upload (resume, images) is public. Drafts are hidden on the site, but they sit in a public table, so anyone with the project ID could read them through the Skapi API. Keep secrets out of drafts.
- Post bodies are rendered by a small built-in Markdown renderer that never injects HTML. Links and images must be `https://` (or same-site paths).
- Search engines, link previews and the server-rendered fallback read `src/data/`. Live edits appear once the page has loaded in the browser. Keep `src/data/` reasonably current for SEO.
- The 3D intro's project racks and the Tech Stack "used in" links come from `src/data/`.

## Editing your content

Everything visitors read starts from plain JavaScript files under `src/data/`, and the admin panel can override most of it. No component needs to change when you update content.

| File | What it holds |
| --- | --- |
| `src/data/profile.js` | Name, role, headline, intro, strengths, philosophy, GitHub, and optional email / LinkedIn / location / avatar / resume PDF. Set a field to `null` to hide it everywhere. |
| `src/data/projects.js` | The six featured projects and their 10-section case studies, links, tech and status. |
| `src/data/experience.js` | Career timeline. `pending: true` shows an entry as "details coming soon" and keeps it off the resume. |
| `src/data/skills.js` | Tech Stack categories and the projects/roles each technology is used in. No proficiency percentages. |
| `src/data/architecture.js` | Storelix architecture graph: nodes, edges, request flows, and which parts are illustrative vs. verified. |
| `src/data/terminalCommands.js` | Terminal command set. Each command reads from the data files above. |
| `src/data/apps.js` | The DEV OS app registry (names, icons, default window sizes). |
| `src/data/site.js` | Site title, description, keywords and version for SEO. |

Content rules the UI relies on:

- Only add links you have verified; `null` hides the button.
- Only list technologies confirmed from the real implementation. If a project's stack is unknown, leave `tech` empty and keep `techNote`.
- `screenshots` must be real captures. While a project has none, its case study shows an **illustrative mockup** that is labelled as such.
- Reported outcomes (e.g. the Buzcatch percentages) are shown with "~" and an "approximate, self-reported" note.

## Assets you can supply

None are required to run the site. Add them when you have them:

| Asset | Where | Then |
| --- | --- | --- |
| Resume PDF | `public/resume/resume.pdf` | Set `profile.resume.pdf = '/resume/resume.pdf'`. Until then, "Download PDF" opens the browser's print dialog for the built-in resume (choose "Save as PDF"). |
| Profile photo | `public/images/profile.webp` | Set `profile.avatar`. Until then, an initials avatar is shown. |
| Project screenshots | `public/images/projects/<slug>/` | Add entries to that project's `screenshots` array. |
| 3D models (optional) | `public/models/` | The server room is procedural (no GLB downloads). Swap in GLB models only if you want a specific look. |
| Sound | — | Sound effects and the data-hall ambience are synthesised with the Web Audio API, so no audio files are needed. Sound is on by default (visitors can switch it off, and the choice is remembered). Browsers keep audio locked until the first click, tap or key press, so the intro shows a "Click for sound" cue and the "hold to power up" gesture starts the audio. |

Favicon, Apple touch icon, Open Graph and Twitter images are built in code (`src/app/icon.svg`, `apple-icon.jsx`, `opengraph-image.jsx`, `twitter-image.jsx`); the social images read your name, role and tagline from `profile.js`.

## Project structure

```
src/
  app/                    App Router: layout, page, contact API, SEO routes and generated images
  components/
    intro/                Cinematic intro: boot sequence, 3D data hall, walk/inspect camera, HUD, monitor UI, login
    desktop/              DEV OS shell: menu bar, wallpaper, desktop icons, dock, window manager, mobile launcher
    applications/         The apps (Blog included), plus projects/, architecture/ and resume/ sub-components
    admin/                The /admin content panel (sign-in, editors, form kit)
    shared/               Buttons, icons, logo, loading screen, error boundary, sound, cursor
  data/                   Editable content (see above)
  hooks/                  Window manager, terminal, device detection, shortcuts, sound
  store/                  Zustand stores for windows, system state and live content
  lib/                    Utilities, Web Audio sound engine, 2D fallback renderer
    cms/                  Skapi client, local preview backend, record validation and merging
  context/                Desktop context
```

## How the experience adapts

- **Desktop with WebGL:** the full 3D intro. Quality starts from the detected graphics card and steps down automatically if the frame rate falls:
  - **High** (dedicated or Apple-silicon GPUs): every ceiling fixture casts light, bloom, up to 1.5× resolution.
  - **Standard** (integrated GPUs such as Intel UHD): one light that travels with the visitor plus the desk lamp, no bloom, and a pixel budget so large screens don't render more than about 1.5 million pixels.
  - **Low** (software rendering, or after a downgrade): 0.75× resolution, no floor reflection or dust.
- **Tablets:** the same 3D intro, capped at the standard level.
- **Phones and browsers without WebGL:** a compact 2D server-aisle intro that deals the same "about me" panels as a card deck (auto-advancing; tap, swipe or → to go faster). Phones then get a full-screen app launcher with back navigation instead of floating windows.
- **`prefers-reduced-motion`:** a short, static intro and no decorative motion in the apps.
- The intro plays once per browser session. **Skip Intro** is available throughout, and the menu bar can replay it.
- If the 3D room hasn't loaded after 9 seconds of visible time, the 2D intro takes over. Time while the tab is in the background doesn't count.

## The 3D intro

A short boot log, then the visitor stands at the entrance of a dark data hall on standby power.

1. **Power up:** click and hold (or hold Space) to throw the breaker. If nobody does, it powers up on its own after a moment. Fixtures flicker on front to back, the racks' LEDs come alive, and the containment doors slide open.
2. **Walk the cold aisle:** the camera walks forward on its own at a reading pace. Seven holographic "about me" panels fold out of the racks as the visitor approaches and fold away once they pass: who you are, mission, strengths, experience, tech stack, principles and contact. Their text comes from `src/data/profile.js`, `experience.js` and `skills.js` (assembled in `src/components/intro/aboutCards.js`; rack positions in `ABOUT_SLOTS` in `sceneConfig.js`). Scroll, use ↑/↓ or W/S, or swipe to walk faster or back up, and move the pointer to look around. The bar at the bottom shows progress, with a coloured marker per project and a thin tick per panel (click one to walk to it).
3. **Inspect a project rack:** racks with a coloured accent bar hold the featured projects. Hover shows the rack label; clicking one (or its marker) walks over, turns to face it, and slides the server out of the rack. A panel then shows the project with **Open case study** (opens it in the Projects app) and **Live site** where one exists. Esc or scrolling returns to the aisle.
4. **Workstation:** at the end of the aisle the monitor wakes up with the greeting and the DEV OS login. **Enter workspace** zooms into the screen and hands over to the desktop.

The hall is procedural: 96 racks with generated door faces, patch panels and cable trays, built from instanced and merged meshes so it draws in about 60–100 draw calls. Rack LEDs blink in a GPU shader, the floor reflection is a mirrored copy of the scene rather than a render-to-texture reflector, and there are no real-time shadows. Scene code lives in `src/components/intro/`: `layout.js` places the racks and the camera path, `sceneConfig.js` holds dimensions and quality levels, and `IntroController.jsx` runs the sequence.

## Deploying to Netlify

The live site (https://abhijithb-portfolio.netlify.app) deploys from the `master` branch of `github.com/Abhijith1001/react_portfolio`.

- `netlify.toml` sets the build (`npm run build`, Node 22). Netlify detects Next.js and serves it with its Next.js runtime; `/api/contact` runs as a Netlify Function.
- `.env.production` holds the public settings (site URL, Skapi project ID, admin user ID), so no variables are needed in the Netlify UI for the site and admin panel to work.
- For the contact form, add `RESEND_API_KEY`, `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL` under **Site configuration → Environment variables**, then redeploy. Never put these in a committed file.
- In **Site configuration → Build & deploy**, leave **Base directory** empty: the project is at the repository root.

## Deploying to Vercel

1. Push the project to a Git repository and import it in Vercel (framework preset: Next.js, no build settings to change).
2. Add the environment variables above in **Project Settings → Environment Variables**. Set `NEXT_PUBLIC_SITE_URL` to your production domain. For the admin panel, add the Skapi variables.
3. In Resend, verify your sending domain and use an address on it for `CONTACT_FROM_EMAIL`.
4. Deploy. The contact route runs on the Node.js runtime; everything else is static or edge-cacheable.

Any host that runs `next build && next start` on Node.js 20.9+ works the same way.

## Notes and limitations

- The terminal is a **simulated** shell. Commands only read portfolio data in the browser and never touch a real server.
- The contact API's rate limit (5 messages per 10 minutes per IP) is in memory, so it is per server instance. Use a shared store (e.g. Upstash Redis) if you need a strict global limit.
- The GitHub app fetches live repositories only when the visitor presses **Load live repositories** (one unauthenticated request to `api.github.com`, cached for the session).
- Parts of the Storelix architecture diagram are marked **illustrative**; the rest reflect the real system. Update `src/data/architecture.js` as the system changes.
