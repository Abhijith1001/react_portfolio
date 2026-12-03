/**
 * Featured projects and their case studies.
 *
 * Content rules (keep these when editing):
 *  - Only list technologies confirmed from the real implementation. If unsure, leave
 *    `tech` empty and keep `techNote` — the UI then says the stack is pending.
 *  - Never add a link you have not verified. `null` hides the button.
 *  - `screenshots` must be real captures (put them in /public/images/projects/<slug>/).
 *    While it is empty the case study shows a clearly labelled illustrative mockup.
 *  - Mark features that are not built yet with `planned: true`.
 *  - Narrative sections (problem, solution, contributions, challenges) were drafted from
 *    the project brief and repository READMEs — review the wording before publishing.
 */
export const projects = [
  {
    slug: 'storelix',
    order: 1,
    title: 'Storelix',
    subtitle: 'Storelix SaaS — storelix.net',
    category: 'Multi-tenant e-commerce SaaS',
    group: 'SaaS',
    stage: 'Live product',
    accent: '#3B82F6',
    mockup: 'commerce',
    summary:
      'A SaaS e-commerce platform enabling businesses to create and manage their own online stores.',
    links: {
      live: 'https://storelix.net',
      github: null,
    },
    tech: [
      'Next.js',
      'React',
      'Node.js',
      'Express.js',
      'MongoDB',
      'Kafka',
      'Redis',
      'AWS',
      'Razorpay',
      'Stripe',
      'Claude',
      'Gemini',
    ],
    techNote: null,
    overview:
      'Storelix is a multi-tenant SaaS platform that lets businesses launch and run their own online stores — storefront, seller dashboard, payments, custom domains and subscriptions — on shared infrastructure.',
    problem:
      'Independent businesses want their own branded online store, but stitching together hosting, a catalogue, checkout, payment gateways, domains and customer messaging is slow and expensive. Building a custom store for every business does not scale.',
    solution:
      'One platform serves many stores. Each business (tenant) gets its own storefront, seller dashboard, domain and payment setup, while a super-admin panel manages tenants, plans and subscriptions. An AI-powered builder helps sellers generate their storefront, and a WhatsApp assistant brings store interactions into a channel customers already use.',
    contributions: [
      'Full stack development across the customer storefront, seller dashboard and super-admin panel.',
      'Payment integrations with Razorpay and Stripe, alongside subscription management.',
      'AI features built on Claude and Gemini, including the AI-powered website builder.',
      'Backend services with Node.js and Express, using Kafka for messaging and Redis for caching.',
    ],
    features: [
      { title: 'Multi-tenant architecture', detail: 'Many independent stores served from one platform with tenant-scoped data.' },
      { title: 'Seller dashboard', detail: 'Store owners manage catalogue, orders, payments and settings.' },
      { title: 'Customer storefront', detail: 'A branded shopping experience for each tenant.' },
      { title: 'Super-admin panel', detail: 'Platform-level control over tenants, plans and subscriptions.' },
      { title: 'AI-powered website builder', detail: 'Helps sellers generate their storefront content and layout.' },
      { title: 'WhatsApp assistant', detail: 'Store interactions through WhatsApp.' },
      { title: 'Product management', detail: 'Catalogue, variants and inventory for every store.' },
      { title: 'Order management', detail: 'Order lifecycle from checkout to fulfilment.' },
      { title: 'Payment integrations', detail: 'Razorpay and Stripe checkout.' },
      { title: 'Custom domain workflows', detail: 'Sellers connect their own domains to their store.' },
      { title: 'Subscription management', detail: 'Plans and billing for businesses using the platform.' },
    ],
    architecture: {
      summary:
        'Next.js front ends talk to Node.js/Express services behind an API gateway. Services communicate through Kafka events, cache hot data in Redis and persist to MongoDB, running on AWS with Razorpay, Stripe, Claude, Gemini and WhatsApp as external integrations.',
      layers: [
        { name: 'Frontend', items: ['Customer storefront', 'Seller dashboard', 'Super-admin panel'] },
        { name: 'Edge', items: ['API gateway', 'Authentication'] },
        { name: 'Services', items: ['Tenant', 'Product', 'Order', 'Payment', 'Notification', 'AI builder', 'WhatsApp'] },
        { name: 'Messaging & cache', items: ['Kafka', 'Redis'] },
        { name: 'Data', items: ['MongoDB'] },
        { name: 'Cloud & integrations', items: ['AWS', 'Razorpay', 'Stripe', 'Claude', 'Gemini'] },
      ],
      note: 'The layer list reflects the confirmed stack. The service-by-service breakdown in Architecture Lab is an illustrative model.',
      lab: true,
    },
    challenges: [
      {
        challenge: 'Tenant isolation',
        detail: 'Every request has to resolve to exactly one store, and no query may ever return another tenant’s data.',
        approach: 'Resolve the tenant at the edge from the domain, then carry that tenant context through every service call and database query.',
      },
      {
        challenge: 'Custom domains',
        detail: 'Sellers bring their own domains, which need ownership checks and routing without manual work.',
        approach: 'A domain workflow that verifies DNS ownership, maps the host to its tenant and only then activates it.',
      },
      {
        challenge: 'Two payment gateways',
        detail: 'Razorpay and Stripe differ in checkout flows, webhooks and settlement behaviour.',
        approach: 'Keep provider differences inside one payment service and treat webhook events as idempotent, so a retried event is never applied twice.',
      },
      {
        challenge: 'Side effects at checkout',
        detail: 'Orders trigger stock updates, notifications and messages; doing all of that synchronously makes checkout slow and fragile.',
        approach: 'Publish order events to Kafka and let consumers handle notifications and follow-up work asynchronously, with Redis for hot reads.',
      },
    ],
    screenshots: [],
  },
  {
    slug: 'hoardlinks',
    order: 2,
    title: 'Hoardlinks Phase 2',
    subtitle: 'Outdoor advertising operations platform',
    category: 'Enterprise business management platform',
    group: 'Enterprise',
    stage: 'Phase 2',
    accent: '#22D3EE',
    mockup: 'enterprise',
    summary:
      'An enterprise platform that runs outdoor advertising operations — boards, campaigns, clients, quotations, agreements, billing and payments.',
    links: { live: null, github: null },
    // Add the confirmed stack here, e.g. ['React', 'Node.js', 'MongoDB'].
    tech: [],
    techNote: 'The technology stack for this project will be listed once confirmed from the implementation.',
    overview:
      'Hoardlinks Phase 2 extends a business management platform for outdoor advertising, covering board inventory, campaigns, clients and the full commercial cycle from quotation to payment.',
    problem:
      'Advertising operators juggle board inventory, campaign schedules, client agreements and billing across disconnected tools. It becomes hard to see which boards are free, what each client has booked and what is still owed.',
    solution:
      'A single platform of interconnected modules — board management and vacancy tracking, campaigns, clients, quotations, agreements, billing, payments and reports — with admin workflows and OTP verification for sensitive actions.',
    contributions: [
      'Development of interconnected business modules for Phase 2 of the platform.',
      'Admin workflows and OTP-based security flows for sensitive operations.',
    ],
    features: [
      { title: 'Advertising board management', detail: 'Inventory of boards with location and details.' },
      { title: 'Campaign management', detail: 'Campaigns scheduled across boards and date ranges.' },
      { title: 'Vacant board tracking', detail: 'Which boards are free for a given period.' },
      { title: 'Client management', detail: 'Client records and their bookings.' },
      { title: 'Quotations', detail: 'Pricing proposals for clients.' },
      { title: 'Agreements', detail: 'Confirmed bookings captured as agreements.' },
      { title: 'Billing', detail: 'Invoices generated from agreements.' },
      { title: 'Payment management', detail: 'Tracking payments against bills.' },
      { title: 'Reports', detail: 'Operational and financial reporting across modules.' },
      { title: 'Admin workflows', detail: 'Approvals and administration tools.' },
      { title: 'OTP-based security workflows', detail: 'One-time passwords guard sensitive actions.' },
    ],
    architecture: {
      summary:
        'The difficulty is in the connections: each module depends on the state of others, so the data model and workflows matter more than any single screen.',
      layers: [
        { name: 'Inventory', items: ['Boards', 'Vacancy tracking'] },
        { name: 'Sales', items: ['Clients', 'Quotations', 'Agreements'] },
        { name: 'Operations', items: ['Campaigns', 'Admin workflows'] },
        { name: 'Finance', items: ['Billing', 'Payments', 'Reports'] },
        { name: 'Security', items: ['OTP verification'] },
      ],
      note: 'Module groups describe the product structure. Implementation details are listed once confirmed.',
      lab: false,
    },
    challenges: [
      {
        challenge: 'Interconnected module state',
        detail: 'A quotation becomes an agreement, which drives billing and payment status, while the booked boards stop being vacant. Every step has to stay consistent with the others.',
        approach: 'Model the commercial cycle as explicit state transitions so each module reads and updates shared records instead of keeping its own copy.',
      },
      {
        challenge: 'Vacancy over date ranges',
        detail: 'Board availability depends on overlapping campaign periods, not a single status flag.',
        approach: 'Derive vacancy from booked date ranges so availability is always computed from the source of truth.',
      },
      {
        challenge: 'Sensitive operations',
        detail: 'Financial and administrative actions need stronger checks than a normal session.',
        approach: 'OTP verification on sensitive workflows, combined with admin-level permissions.',
      },
      {
        challenge: 'Reporting across modules',
        detail: 'Reports must reconcile boards, campaigns, bills and payments without contradicting each other.',
        approach: 'Build reports on the same records the workflows use, so figures match what users see in each module.',
      },
    ],
    screenshots: [],
  },
  {
    slug: 'eatro',
    order: 3,
    title: 'Eatro',
    subtitle: 'Chef and food ordering apps',
    category: 'Food-tech application ecosystem',
    group: 'Food-tech',
    stage: null,
    accent: '#F59E0B',
    mockup: 'mobile',
    summary:
      'A food-tech ecosystem with a chef application and a food ordering experience, built as API-driven React interfaces.',
    links: { live: null, github: null },
    tech: [
      'React',
      'Vite',
      'JavaScript',
      'Tailwind CSS',
      'TanStack Query',
      'Zustand',
      'Axios',
      'OneSignal',
      'Google Maps',
    ],
    techNote: null,
    overview:
      'Eatro is a food-tech application ecosystem that includes a chef application and a customer food ordering experience, sharing the same API-driven foundations.',
    problem:
      'Chefs need simple tools to manage what they offer and the orders they receive, while customers need a fast, location-aware way to discover and order food.',
    solution:
      'Purpose-built React + Vite applications for chefs and customers. TanStack Query manages server state, Zustand handles client state, Google Maps provides location features and OneSignal delivers notifications.',
    contributions: [
      'Frontend development of the chef application and food ordering interfaces.',
      'API integration with Axios and server-state management with TanStack Query.',
      'Google Maps and OneSignal notification integrations.',
    ],
    features: [
      { title: 'Chef application', detail: 'Tools for chefs to manage their offering and orders.' },
      { title: 'Food ordering experience', detail: 'Browsing and ordering flow for customers.' },
      { title: 'API-driven interfaces', detail: 'Screens built on REST APIs through Axios.' },
      { title: 'State management', detail: 'TanStack Query for server state, Zustand for client state.' },
      { title: 'Google Maps integration', detail: 'Location features for discovery and delivery.' },
      { title: 'Notifications', detail: 'Push notifications through OneSignal.' },
      { title: 'Responsive UI', detail: 'Tailwind CSS layouts that work across screen sizes.' },
    ],
    architecture: {
      summary:
        'Two React applications share an API layer. Server data is cached and synchronised by TanStack Query; local UI state lives in Zustand stores.',
      layers: [
        { name: 'Apps', items: ['Chef app', 'Food ordering app'] },
        { name: 'State', items: ['TanStack Query', 'Zustand'] },
        { name: 'Data access', items: ['Axios API client'] },
        { name: 'Services', items: ['Google Maps', 'OneSignal'] },
      ],
      note: null,
      lab: false,
    },
    challenges: [
      {
        challenge: 'Server state that stays fresh',
        detail: 'Orders and menus change often; stale screens cause real mistakes.',
        approach: 'TanStack Query caching with targeted invalidation after mutations, so screens refresh only what changed.',
      },
      {
        challenge: 'Separating server and client state',
        detail: 'Mixing API data with UI state makes components hard to reason about.',
        approach: 'Keep API data in TanStack Query and only UI and session state in small Zustand stores.',
      },
      {
        challenge: 'Location and notifications',
        detail: 'Maps and push notifications behave differently across devices and permissions.',
        approach: 'Integrate Google Maps and OneSignal behind small wrappers with explicit permission and fallback states.',
      },
    ],
    screenshots: [],
  },
  {
    slug: 'al-quran',
    order: 4,
    title: 'Al Quran',
    subtitle: 'Read & Listen',
    category: 'Multilingual Quran application',
    group: 'Web app',
    stage: 'Live',
    accent: '#10B981',
    mockup: 'reader',
    summary:
      'A Quran reader with Arabic text, translations in five languages and verse-by-verse audio recitation from 14 reciters.',
    links: {
      live: 'https://abhijith1001.github.io/Quran/',
      github: 'https://github.com/Abhijith1001/Quran',
    },
    // Verified from the repository's package.json, README and deploy workflow.
    tech: [
      'React',
      'Vite',
      'JavaScript',
      'Tailwind CSS',
      'Lucide',
      'AlQuran Cloud API',
      'EveryAyah audio',
      'Cache Storage API',
      'GitHub Actions',
      'GitHub Pages',
    ],
    techNote: null,
    overview:
      'A single-page Quran reader for reading and listening: Arabic text in Uthmani or Simple script, translations in English, Malayalam, Hindi, Tamil and Urdu, and verse-by-verse recitation.',
    problem:
      'Readers want to move between Arabic text, a translation in their own language and audio recitation in one place — with the recitation tracking exactly which verse is being read.',
    solution:
      'A React + Vite app on the AlQuran Cloud API with EveryAyah recitations. Each verse is its own audio file, so the highlighted verse always matches the audio. API responses are cached with the Cache Storage API because the text never changes.',
    contributions: [
      'Designed and built the full application: reader, audio player, search and settings.',
      'Audio pipeline with per-verse files and a fallback CDN for 11 of the 14 reciters.',
      'Automated build and deployment to GitHub Pages with GitHub Actions.',
    ],
    features: [
      { title: 'Surah and Juz navigation', detail: 'Browse by surah or jump to a Juz start point.' },
      { title: 'Arabic text and translations', detail: 'Uthmani or Simple script with English, Malayalam, Hindi, Tamil and Urdu translations, switchable without a reload.' },
      { title: 'Three reading modes', detail: 'Arabic only, Arabic with translation, or translation only.' },
      { title: 'Audio recitation', detail: 'Verse-by-verse playback from 14 reciters with speed, repeat and continuous playback.' },
      { title: 'Recitation tracking', detail: 'The verse being recited is highlighted and scrolled into view.' },
      { title: 'Reading progress', detail: 'The last-read position is remembered between visits.' },
      { title: 'Favourites', detail: 'Bookmark verses, plus copy and share actions on every verse.' },
      { title: 'Search', detail: 'By surah name or number, verse reference such as 2:255, Juz, or words in the text.' },
      { title: 'Reading settings', detail: 'Light, sepia and dark themes, Arabic fonts, font sizes and line spacing.' },
      { title: 'Prayer-related features', detail: 'Prayer-related tools for daily use.', planned: true },
    ],
    architecture: {
      summary:
        'A static single-page app. Text, translations and metadata come from the AlQuran Cloud API and are cached in the browser; recitation audio streams per verse from EveryAyah with a CDN fallback.',
      layers: [
        { name: 'UI', items: ['Reader', 'Surah sidebar', 'Persistent player', 'Search'] },
        { name: 'State', items: ['React hooks', 'localStorage settings'] },
        { name: 'Data', items: ['AlQuran Cloud API', 'Cache Storage'] },
        { name: 'Audio', items: ['EveryAyah', 'cdn.islamic.network fallback'] },
        { name: 'Delivery', items: ['GitHub Actions', 'GitHub Pages'] },
      ],
      note: null,
      lab: false,
    },
    challenges: [
      {
        challenge: 'Keeping audio and text in sync',
        detail: 'Highlighting the wrong verse during recitation breaks trust immediately.',
        approach: 'Play one audio file per verse, so the active verse is always known exactly rather than estimated from timestamps.',
      },
      {
        challenge: 'Unreliable audio sources',
        detail: 'A reciter’s audio host can be unreachable.',
        approach: 'Fall back to the AlQuran Cloud audio CDN, which serves identical files for 11 of the 14 reciters.',
      },
      {
        challenge: 'Fast repeat visits',
        detail: 'Fetching the same text on every visit wastes time and data.',
        approach: 'Cache API responses with the Cache Storage API, since the text never changes.',
      },
      {
        challenge: 'Multilingual typography',
        detail: 'Arabic script and five translation languages need different fonts, sizes and spacing.',
        approach: 'Reader settings for Arabic font, script, font sizes and line spacing, saved per user.',
      },
    ],
    screenshots: [],
  },
  {
    slug: 'desktop-buddy',
    order: 5,
    title: 'Desktop Buddy',
    subtitle: 'An animated companion for Windows',
    category: 'Windows desktop companion',
    group: 'Desktop',
    stage: 'Experimental',
    accent: '#A78BFA',
    mockup: 'desktop',
    summary:
      'An animated desktop companion that walks along the taskbar, keeps your task list and runs to the middle of the screen when something is due.',
    links: {
      live: 'https://desktop-buddy.onrender.com',
      github: 'https://github.com/Abhijith1001/Desktop_companion',
    },
    // Verified from the repository's package.json and README.
    tech: [
      'Electron',
      'React',
      'Vite',
      'Tailwind CSS',
      'Zustand',
      'SQLite',
      'Node.js',
      'Express.js',
      'MongoDB',
      'Zod',
      'Claude',
      'Vitest',
      'Playwright',
    ],
    techNote: null,
    overview:
      'Desktop Buddy is an experimental Windows companion: an animated character that lives above the taskbar, manages tasks and reminders, and saves text from other apps as searchable bookmarks.',
    problem:
      'Reminders are easy to dismiss and to-do apps are easy to ignore. The experiment: make reminders hard to miss but pleasant, with a character that lives on the desktop.',
    solution:
      'An Electron app where the main process owns all state — a local SQLite database, a persistent reminder engine and an offline-first sync client — while the buddy and the React task manager are only views. Hiding the buddy or closing a window never stops reminders.',
    contributions: [
      'Designed and built the app: characters and animation, task manager, reminder engine and sync.',
      'Offline-first sync API with Express and MongoDB, including idempotent retries.',
      'Text capture and bookmark features with an optional Claude-powered chat.',
      'Unit, integration and end-to-end tests with Vitest and Playwright.',
    ],
    features: [
      { title: 'Animated desktop companion', detail: 'Characters walk along the taskbar and run to the screen centre when a task is due.' },
      { title: 'Character interactions', detail: 'Five characters with their own animations and dialogue for each event.' },
      { title: 'Reminders', detail: 'Lead times, snooze, quiet hours, a pause option and a policy for reminders missed while away.' },
      { title: 'Notifications', detail: 'Buddy speech bubble, Windows notifications, or both — with optional read-aloud.' },
      { title: 'Screen bookmarks', detail: 'Capture selected text with a shortcut or drag-and-drop, with optional on-device OCR.' },
      { title: 'Local desktop experience', detail: 'Runs on Windows with a tray menu and global shortcuts; works fully offline.' },
      { title: 'Persistent data', detail: 'Tasks, reminders and bookmarks stored locally in SQLite, with optional cloud sync.' },
    ],
    architecture: {
      summary:
        'The Electron main process owns the database, scheduler and sync client. Windows are views over that state, connected through validated IPC handlers.',
      layers: [
        { name: 'Views', items: ['Buddy window', 'React task manager', 'Tray menu'] },
        { name: 'Main process', items: ['Reminder engine', 'Notifications presenter', 'IPC handlers'] },
        { name: 'Storage', items: ['SQLite (WAL)', 'Migrations'] },
        { name: 'Sync', items: ['Outbox client', 'Express + MongoDB API'] },
        { name: 'Optional AI', items: ['Claude chat over bookmarks'] },
      ],
      note: null,
      lab: false,
    },
    challenges: [
      {
        challenge: 'Reminders that never depend on the UI',
        detail: 'A crashed or hidden window must not silence a reminder.',
        approach: 'Run the reminder engine, database and sync in the main process; windows only render state.',
      },
      {
        challenge: 'Delivering each reminder once',
        detail: 'Crashes and sleep can cause reminders to be lost or repeated.',
        approach: 'Track every delivery as CLAIMED → DELIVERED or FAILED, retry unconfirmed claims and suppress duplicates.',
      },
      {
        challenge: 'Recurring tasks across time zones',
        detail: 'Daylight-saving changes can silently shift recurring reminders.',
        approach: 'Store recurrence with the task’s IANA time zone and only ever keep the next occurrence.',
      },
      {
        challenge: 'Offline-first sync',
        detail: 'Several computers edit the same tasks while sometimes offline.',
        approach: 'An outbox with idempotent operation IDs, last-writer-wins conflict resolution and tombstones for deletes.',
      },
    ],
    screenshots: [],
  },
  {
    slug: 'ysconf-ny-2026',
    order: 6,
    title: 'YS Conf NY 2026',
    subtitle: 'ysconfny2026.org',
    category: 'Event website and booking',
    group: 'Web',
    stage: 'Live',
    accent: '#F472B6',
    mockup: 'event',
    summary: 'An event website with a booking workflow and Stripe payment integration.',
    links: {
      live: 'https://ysconfny2026.org',
      github: null,
    },
    tech: ['Stripe'],
    techNote: 'Additional stack details will be listed once confirmed.',
    overview:
      'The website for YS Conf NY 2026, combining event information with an online booking workflow and Stripe-powered payments.',
    problem:
      'Attendees need one clear place to learn about the event, book and pay securely — and organisers need bookings to be confirmed only when payment succeeds.',
    solution:
      'An event website with a guided booking flow that hands payment to Stripe and confirms the booking from the payment result.',
    contributions: [
      'Event website and booking workflow.',
      'Stripe payment integration.',
    ],
    features: [
      { title: 'Event website', detail: 'Event information in one place.' },
      { title: 'Booking workflow', detail: 'A guided flow for attendees to book.' },
      { title: 'Stripe payment integration', detail: 'Secure online payments through Stripe.' },
    ],
    architecture: {
      summary: 'A public event site with a booking flow that hands payment to Stripe.',
      layers: [
        { name: 'Site', items: ['Event pages', 'Booking flow'] },
        { name: 'Payments', items: ['Stripe'] },
      ],
      note: null,
      lab: false,
    },
    challenges: [
      {
        challenge: 'Bookings that match payments',
        detail: 'A booking should only be confirmed once its payment has actually succeeded.',
        approach: 'Confirm bookings from Stripe’s payment result instead of trusting the browser redirect alone.',
      },
    ],
    screenshots: [],
  },
];

export const projectGroups = ['All', ...Array.from(new Set(projects.map((p) => p.group)))];

export const getProject = (slug) => projects.find((p) => p.slug === slug) || null;

export const projectAvailability = (p) => (p.links.live ? 'Live' : 'No public link');
