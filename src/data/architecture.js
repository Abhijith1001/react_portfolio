/**
 * Architecture Lab — a model of the Storelix platform.
 *
 * `basis` separates what is confirmed from what is modelled:
 *   'feature'      → a product surface confirmed in the Storelix brief
 *   'stack'        → a technology confirmed in the Storelix stack
 *   'illustrative' → a service boundary or connection drawn to explain the design
 *
 * Coordinates are on a 1700 × 980 virtual canvas (node centre points).
 */
export const CANVAS = { width: 1700, height: 980 };

export const BASIS = {
  feature: { label: 'Confirmed product feature', short: 'Feature', color: '#60A5FA' },
  stack: { label: 'Confirmed technology', short: 'Stack', color: '#22D3EE' },
  illustrative: { label: 'Illustrative design', short: 'Illustrative', color: '#94A3B8' },
};

export const GROUPS = {
  client: { label: 'Client apps', color: '#60A5FA' },
  edge: { label: 'Edge', color: '#818CF8' },
  service: { label: 'Domain services', color: '#3B82F6' },
  messaging: { label: 'Messaging', color: '#22D3EE' },
  data: { label: 'Data', color: '#34D399' },
  external: { label: 'External integrations', color: '#F59E0B' },
};

export const EDGE_KINDS = {
  request: { label: 'Request / response', color: '#60A5FA', dashed: false },
  event: { label: 'Kafka event', color: '#22D3EE', dashed: true },
  data: { label: 'Data access', color: '#34D399', dashed: false },
  external: { label: 'Third-party API', color: '#F59E0B', dashed: false },
};

export const AWS_BOUNDARY = { x: 110, y: 168, width: 1450, height: 618, label: 'AWS — deployment boundary (illustrative)' };

export const nodes = [
  // Client apps
  {
    id: 'storefront', label: 'Customer Storefront', sub: 'Next.js · React', group: 'client', basis: 'feature', icon: 'Store',
    x: 520, y: 84, w: 220, h: 64,
    description: 'The branded shop each tenant’s customers use to browse products, check out and track orders.',
    responsibilities: ['Resolve the store from its domain', 'Product listing and search', 'Cart and checkout', 'Order tracking'],
    tech: ['Next.js', 'React'],
  },
  {
    id: 'seller', label: 'Seller Dashboard', sub: 'Next.js · React', group: 'client', basis: 'feature', icon: 'LayoutDashboard',
    x: 820, y: 84, w: 220, h: 64,
    description: 'Where store owners manage their catalogue, orders, payments, domain and AI-generated storefront.',
    responsibilities: ['Product and inventory management', 'Order management', 'Payment and domain settings', 'AI website builder'],
    tech: ['Next.js', 'React'],
  },
  {
    id: 'superadmin', label: 'Super-Admin Dashboard', sub: 'Next.js · React', group: 'client', basis: 'feature', icon: 'ShieldCheck',
    x: 1120, y: 84, w: 220, h: 64,
    description: 'Platform-level control: tenants, plans, subscriptions and operational oversight.',
    responsibilities: ['Tenant administration', 'Plans and subscriptions', 'Platform monitoring'],
    tech: ['Next.js', 'React'],
  },

  // Edge
  {
    id: 'gateway', label: 'API Gateway', sub: 'Routing · rate limits', group: 'edge', basis: 'illustrative', icon: 'Waypoints',
    x: 820, y: 238, w: 240, h: 64,
    description: 'A single entry point that resolves the tenant, checks authentication and routes requests to the right service.',
    responsibilities: ['Tenant resolution from host', 'Request routing', 'Rate limiting', 'Auth checks via the auth service'],
    tech: ['Node.js', 'Express.js'],
  },
  {
    id: 'auth', label: 'Authentication', sub: 'Sessions · roles', group: 'edge', basis: 'illustrative', icon: 'KeyRound',
    x: 1170, y: 238, w: 200, h: 64,
    description: 'Issues and verifies sessions for customers, sellers and admins, with role-based access per tenant.',
    responsibilities: ['Login and session tokens', 'Role and tenant checks', 'Session cache in Redis'],
    tech: ['Node.js', 'Redis'],
  },

  // Domain services
  {
    id: 'tenant', label: 'Tenant Service', sub: 'Stores · domains · plans', group: 'service', basis: 'illustrative', icon: 'Building2',
    x: 220, y: 408, w: 180, h: 64,
    description: 'Owns each store’s identity: settings, custom domains and subscription plan.',
    responsibilities: ['Tenant onboarding', 'Custom domain workflow', 'Subscription state'],
    tech: ['Node.js', 'MongoDB', 'Redis'],
    events: { publishes: ['tenant.created', 'domain.verified'], consumes: [] },
  },
  {
    id: 'product', label: 'Product Service', sub: 'Catalogue · stock', group: 'service', basis: 'illustrative', icon: 'Package',
    x: 420, y: 408, w: 180, h: 64,
    description: 'Catalogue, variants and inventory for every store, with hot reads served from cache.',
    responsibilities: ['Product CRUD per tenant', 'Inventory and stock reservation', 'Cached catalogue reads'],
    tech: ['Node.js', 'MongoDB', 'Redis'],
    events: { publishes: ['stock.updated'], consumes: ['order.created'] },
  },
  {
    id: 'order', label: 'Order Service', sub: 'Checkout · lifecycle', group: 'service', basis: 'illustrative', icon: 'ShoppingCart',
    x: 620, y: 408, w: 180, h: 64,
    description: 'Turns carts into orders and moves them through their lifecycle, from pending to fulfilled.',
    responsibilities: ['Cart validation', 'Order creation', 'Status transitions'],
    tech: ['Node.js', 'MongoDB', 'Kafka'],
    events: { publishes: ['order.created', 'order.updated'], consumes: ['payment.captured'] },
  },
  {
    id: 'payment', label: 'Payment Service', sub: 'Razorpay · Stripe', group: 'service', basis: 'illustrative', icon: 'CreditCard',
    x: 820, y: 408, w: 180, h: 64,
    description: 'Keeps provider differences in one place: payment sessions, webhook verification and idempotent capture.',
    responsibilities: ['Create payment sessions', 'Verify webhooks', 'Idempotent capture', 'Subscription billing'],
    tech: ['Node.js', 'Razorpay', 'Stripe'],
    events: { publishes: ['payment.captured', 'payment.failed'], consumes: [] },
  },
  {
    id: 'notification', label: 'Notification Service', sub: 'Email · push', group: 'service', basis: 'illustrative', icon: 'Bell',
    x: 1020, y: 408, w: 190, h: 64,
    description: 'Listens to platform events and tells sellers and customers what happened.',
    responsibilities: ['Order and payment notifications', 'Seller alerts', 'Retry on delivery failure'],
    tech: ['Node.js', 'Kafka'],
    events: { publishes: [], consumes: ['order.*', 'payment.*', 'tenant.created', 'site.generated'] },
  },
  {
    id: 'aibuilder', label: 'AI Builder Service', sub: 'Claude · Gemini', group: 'service', basis: 'feature', icon: 'Sparkles',
    x: 1225, y: 408, w: 190, h: 64,
    description: 'Powers the AI website builder: turns a seller’s details into storefront content and layout.',
    responsibilities: ['Prompt construction from store data', 'Structured output validation', 'Draft storefront generation'],
    tech: ['Node.js', 'Claude', 'Gemini'],
    events: { publishes: ['site.generated'], consumes: [] },
    note: 'The AI builder is a confirmed feature; running it as a separate service is illustrative.',
  },
  {
    id: 'whatsapp', label: 'WhatsApp Service', sub: 'Assistant', group: 'service', basis: 'feature', icon: 'MessageCircle',
    x: 1430, y: 408, w: 180, h: 64,
    description: 'Runs the WhatsApp assistant: answers store questions and sends order updates in WhatsApp.',
    responsibilities: ['Inbound message handling', 'Order update messages', 'Store-specific replies'],
    tech: ['Node.js', 'WhatsApp APIs'],
    events: { publishes: [], consumes: ['order.updated'] },
    note: 'The WhatsApp assistant is a confirmed feature; running it as a separate service is illustrative.',
  },

  // Messaging
  {
    id: 'kafka', label: 'Kafka Event Bus', sub: 'order.* · payment.* · tenant.* · site.*', group: 'messaging', basis: 'stack', icon: 'Workflow',
    x: 825, y: 572, w: 1330, h: 56, bar: true,
    description: 'Services publish domain events instead of calling each other directly, so slow work happens asynchronously and new consumers can be added without touching producers.',
    responsibilities: ['Decouple producers and consumers', 'Asynchronous side effects', 'Replayable event history'],
    tech: ['Kafka'],
    note: 'Kafka is in the confirmed stack; the topic names shown are illustrative.',
  },

  // Data
  {
    id: 'redis', label: 'Redis', sub: 'Cache · sessions', group: 'data', basis: 'stack', icon: 'Zap',
    x: 420, y: 724, w: 190, h: 64,
    description: 'In-memory cache for hot reads such as tenant configuration, catalogue pages and sessions.',
    responsibilities: ['Tenant config cache', 'Catalogue cache', 'Session store'],
    tech: ['Redis'],
  },
  {
    id: 'mongodb', label: 'MongoDB', sub: 'Tenant-scoped documents', group: 'data', basis: 'stack', icon: 'Database',
    x: 720, y: 724, w: 210, h: 64,
    description: 'Primary data store. Every document carries its tenant, and every query is scoped by it.',
    responsibilities: ['Tenants, products, orders, payments', 'Tenant-scoped queries', 'Generated storefront drafts'],
    tech: ['MongoDB'],
  },

  // External integrations
  {
    id: 'razorpay', label: 'Razorpay', sub: 'Payments', group: 'external', basis: 'stack', icon: 'IndianRupee',
    x: 760, y: 892, w: 150, h: 56,
    description: 'Payment gateway for checkout and subscriptions.', responsibilities: ['Checkout', 'Webhooks'], tech: ['Razorpay'],
  },
  {
    id: 'stripe', label: 'Stripe', sub: 'Payments', group: 'external', basis: 'stack', icon: 'Wallet',
    x: 930, y: 892, w: 150, h: 56,
    description: 'Payment gateway for card payments and subscriptions.', responsibilities: ['Checkout', 'Webhooks'], tech: ['Stripe'],
  },
  {
    id: 'claude', label: 'Claude', sub: 'Anthropic', group: 'external', basis: 'stack', icon: 'Bot',
    x: 1130, y: 892, w: 150, h: 56,
    description: 'Large language model used for AI features.', responsibilities: ['Content and layout generation'], tech: ['Claude'],
  },
  {
    id: 'gemini', label: 'Gemini', sub: 'Google', group: 'external', basis: 'stack', icon: 'Bot',
    x: 1300, y: 892, w: 150, h: 56,
    description: 'Large language model used for AI features.', responsibilities: ['Content generation'], tech: ['Gemini'],
  },
  {
    id: 'whatsappapi', label: 'WhatsApp API', sub: 'Messaging channel', group: 'external', basis: 'feature', icon: 'MessagesSquare',
    x: 1490, y: 892, w: 170, h: 56,
    description: 'The WhatsApp channel the assistant talks through.', responsibilities: ['Inbound webhooks', 'Outbound messages'], tech: ['WhatsApp APIs'],
  },
];

export const edges = [
  { id: 'e1', from: 'storefront', to: 'gateway', kind: 'request', label: 'HTTPS' },
  { id: 'e2', from: 'seller', to: 'gateway', kind: 'request', label: 'HTTPS' },
  { id: 'e3', from: 'superadmin', to: 'gateway', kind: 'request', label: 'HTTPS' },
  { id: 'e4', from: 'gateway', to: 'auth', kind: 'request', label: 'verify session' },
  { id: 'e5', from: 'gateway', to: 'tenant', kind: 'request' },
  { id: 'e6', from: 'gateway', to: 'product', kind: 'request' },
  { id: 'e7', from: 'gateway', to: 'order', kind: 'request' },
  { id: 'e8', from: 'gateway', to: 'payment', kind: 'request' },
  { id: 'e9', from: 'gateway', to: 'aibuilder', kind: 'request' },

  { id: 'k1', from: 'tenant', to: 'kafka', kind: 'event', label: 'tenant.created' },
  { id: 'k2', from: 'kafka', to: 'product', kind: 'event', label: 'order.created', offset: 12 },
  { id: 'k3', from: 'product', to: 'kafka', kind: 'event', label: 'stock.updated', offset: -12 },
  { id: 'k4', from: 'order', to: 'kafka', kind: 'event', label: 'order.created', offset: -12 },
  { id: 'k5', from: 'kafka', to: 'order', kind: 'event', label: 'payment.captured', offset: 12 },
  { id: 'k6', from: 'payment', to: 'kafka', kind: 'event', label: 'payment.captured' },
  { id: 'k7', from: 'kafka', to: 'notification', kind: 'event', label: 'order.* payment.*' },
  { id: 'k8', from: 'aibuilder', to: 'kafka', kind: 'event', label: 'site.generated' },
  { id: 'k9', from: 'kafka', to: 'whatsapp', kind: 'event', label: 'order.updated' },

  { id: 'd1', from: 'tenant', to: 'mongodb', kind: 'data' },
  { id: 'd2', from: 'product', to: 'mongodb', kind: 'data' },
  { id: 'd3', from: 'order', to: 'mongodb', kind: 'data' },
  { id: 'd4', from: 'payment', to: 'mongodb', kind: 'data' },
  { id: 'd5', from: 'aibuilder', to: 'mongodb', kind: 'data' },
  { id: 'd6', from: 'tenant', to: 'redis', kind: 'data', label: 'config cache' },
  { id: 'd7', from: 'product', to: 'redis', kind: 'data', label: 'catalogue cache' },
  { id: 'd8', from: 'auth', to: 'redis', kind: 'data', label: 'sessions', route: 'side' },

  { id: 'x1', from: 'payment', to: 'razorpay', kind: 'external' },
  { id: 'x2', from: 'payment', to: 'stripe', kind: 'external' },
  { id: 'x3', from: 'aibuilder', to: 'claude', kind: 'external' },
  { id: 'x4', from: 'aibuilder', to: 'gemini', kind: 'external' },
  { id: 'x5', from: 'whatsapp', to: 'whatsappapi', kind: 'external' },
];

/** Step-by-step request traces. Every step references an edge above. */
export const flows = [
  {
    id: 'checkout',
    title: 'Customer places an order',
    steps: [
      { edge: 'e1', text: 'The storefront sends the checkout request. The gateway resolves the tenant from the store’s domain.' },
      { edge: 'e4', text: 'The customer’s session is verified.' },
      { edge: 'e7', text: 'The order service validates the cart and creates a pending order.' },
      { edge: 'd3', text: 'The order is saved, scoped to its tenant.' },
      { edge: 'k4', text: 'order.created is published to Kafka.' },
      { edge: 'k2', text: 'The product service consumes it and reserves stock.' },
      { edge: 'e8', text: 'The payment service opens a payment session.' },
      { edge: 'x1', text: 'The customer pays through Razorpay (or Stripe).' },
      { edge: 'k6', text: 'After the provider webhook is verified, payment.captured is published.' },
      { edge: 'k5', text: 'The order service marks the order as paid.' },
      { edge: 'k7', text: 'Seller and customer are notified.' },
      { edge: 'k9', text: 'The WhatsApp service picks up the order update…' },
      { edge: 'x5', text: '…and sends it to the customer on WhatsApp.' },
    ],
  },
  {
    id: 'ai-builder',
    title: 'Seller builds a store with AI',
    steps: [
      { edge: 'e2', text: 'The seller describes the store in the dashboard.' },
      { edge: 'e4', text: 'The seller’s session and tenant role are verified.' },
      { edge: 'e9', text: 'The request reaches the AI builder.' },
      { edge: 'x3', text: 'Store details are turned into a prompt; the model returns structured sections.' },
      { edge: 'x4', text: 'A second model provider is available for generation.' },
      { edge: 'd5', text: 'The validated layout is saved as a draft storefront.' },
      { edge: 'k8', text: 'site.generated is published.' },
      { edge: 'k7', text: 'The seller is notified that the draft is ready.' },
    ],
  },
  {
    id: 'onboarding',
    title: 'A new business joins',
    steps: [
      { edge: 'e3', text: 'A new tenant is created from the platform.' },
      { edge: 'e5', text: 'The tenant service registers the store, plan and domain.' },
      { edge: 'd1', text: 'Tenant records are stored.' },
      { edge: 'd6', text: 'Tenant configuration is cached for fast domain resolution.' },
      { edge: 'k1', text: 'tenant.created is published.' },
      { edge: 'k7', text: 'Welcome and setup notifications go out.' },
    ],
  },
];

/** Simplified view: groups of the detailed model. */
export const overview = {
  nodes: [
    { id: 'ov-clients', label: 'Client Apps', sub: 'Storefront · Seller · Super-admin', group: 'client', basis: 'feature', icon: 'MonitorSmartphone', x: 820, y: 96, w: 360, h: 76, members: ['storefront', 'seller', 'superadmin'] },
    { id: 'ov-edge', label: 'API Gateway + Auth', sub: 'Tenant resolution · sessions', group: 'edge', basis: 'illustrative', icon: 'Waypoints', x: 820, y: 256, w: 340, h: 76, members: ['gateway', 'auth'] },
    { id: 'ov-services', label: 'Domain Services', sub: 'Tenant · Product · Order · Payment · Notification · AI · WhatsApp', group: 'service', basis: 'illustrative', icon: 'Boxes', x: 820, y: 420, w: 640, h: 76, members: ['tenant', 'product', 'order', 'payment', 'notification', 'aibuilder', 'whatsapp'] },
    { id: 'ov-bus', label: 'Kafka Event Bus', sub: 'Asynchronous domain events', group: 'messaging', basis: 'stack', icon: 'Workflow', x: 820, y: 584, w: 640, h: 64, members: ['kafka'] },
    { id: 'ov-data', label: 'Data Layer', sub: 'MongoDB · Redis', group: 'data', basis: 'stack', icon: 'Database', x: 560, y: 760, w: 300, h: 76, members: ['mongodb', 'redis'] },
    { id: 'ov-external', label: 'External Integrations', sub: 'Razorpay · Stripe · Claude · Gemini · WhatsApp', group: 'external', basis: 'stack', icon: 'Plug', x: 1120, y: 760, w: 420, h: 76, members: ['razorpay', 'stripe', 'claude', 'gemini', 'whatsappapi'] },
  ],
  edges: [
    { id: 'o1', from: 'ov-clients', to: 'ov-edge', kind: 'request', label: 'HTTPS' },
    { id: 'o2', from: 'ov-edge', to: 'ov-services', kind: 'request', label: 'routed requests' },
    { id: 'o3', from: 'ov-services', to: 'ov-bus', kind: 'event', label: 'publish / consume' },
    { id: 'o4', from: 'ov-services', to: 'ov-data', kind: 'data', label: 'tenant-scoped reads & writes' },
    { id: 'o5', from: 'ov-services', to: 'ov-external', kind: 'external', label: 'payments · AI · messaging' },
  ],
};

export const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
export const overviewNodeMap = Object.fromEntries(overview.nodes.map((n) => [n.id, n]));
