/**
 * Developer profile — the single source of truth for personal details.
 *
 * Every field is editable. Set a field to `null` to hide it everywhere in the UI
 * (no empty buttons or dead links are rendered for missing values).
 */
export const profile = {
  // Taken from the git author name on your own repositories. Confirm before publishing.
  name: 'Abhijith B',
  initials: 'AB',
  role: 'Full Stack Software Developer',
  tagline: 'Full Stack Developer | SaaS Engineer | AI Integrator',
  headline: 'I BUILD DIGITAL PRODUCTS THAT SOLVE REAL PROBLEMS.',
  subheading:
    'Full Stack Developer focused on scalable applications, SaaS platforms, backend systems and AI-powered experiences.',

  // Optional details — fill these in to show them in About, Resume and Contact.
  location: 'Kochi, Kerala, India',
  // Structured form of `location` for search engines (Person.homeLocation). Keep the two in step.
  address: { locality: 'Kochi', region: 'Kerala', country: 'IN' },
  availability: null, // e.g. 'Open to full-time roles'
  email: null, // public contact email, e.g. 'hello@your-domain.com'
  linkedin: 'https://www.linkedin.com/in/abhijith-b-39b156225/',
  avatar: null, // e.g. '/images/profile.webp'

  // Verified from the git remotes of the Quran and Desktop_companion repositories.
  github: {
    username: 'Abhijith1001',
    url: 'https://github.com/Abhijith1001',
  },

  // Place your real resume in /public/resume/ and set `pdf` to its public path,
  // e.g. '/resume/resume.pdf'. While `pdf` is null the Resume app renders the
  // native resume below and "Download PDF" uses the browser's Save-as-PDF dialog.
  resume: {
    pdf: null,
    fileName: 'resume.pdf',
  },

  intro: [
    'Welcome to the Full Stack Developer Portfolio of Abhijith B (SERVER ROOM OS / DEV OS). I build real-world software end to end as a React.js, Next.js, Node.js, and MERN Stack Developer — from multi-tenant SaaS platforms and enterprise business systems to AI-powered products and desktop software.',
    'My work spans the whole product lifecycle: React and Next.js interfaces, Node.js and Express.js APIs, data models in MongoDB and Redis, event-driven workflows with Kafka, payment flows with Razorpay and Stripe, and AI integrations built on Claude and Gemini.',
  ],

  philosophy: [
    {
      title: 'Start from the workflow',
      text: 'Software should mirror how a business actually runs — quotations, orders, payments, reminders — before it mirrors a framework.',
    },
    {
      title: 'Build for change',
      text: 'Clear API contracts, modular services and honest data models keep a product easy to extend when the next requirement arrives.',
    },
    {
      title: 'Make it dependable',
      text: 'Payments, notifications and sync have to work every time, so I design for retries, idempotency and clear failure states.',
    },
  ],

  careerSummary:
    'From leading a five-developer frontend team at Buzcatch to building multi-tenant SaaS, enterprise business platforms and desktop software, my work covers the full lifecycle: architecture, implementation, integrations and deployment.',

  strengths: [
    {
      id: 'react',
      title: 'React & JavaScript',
      text: 'Component-driven interfaces in React and Next.js with predictable state and fast, responsive UI.',
      icon: 'Atom',
    },
    {
      id: 'api',
      title: 'Node.js & API development',
      text: 'REST APIs and services in Node.js and Express, designed around clear contracts and validation.',
      icon: 'Server',
    },
    {
      id: 'saas',
      title: 'SaaS architecture',
      text: 'Multi-tenant platforms with tenant isolation, subscriptions, custom domains and admin tooling.',
      icon: 'Building2',
    },
    {
      id: 'db',
      title: 'Database integration',
      text: 'Data modelling in MongoDB, caching with Redis and local-first storage where it fits the product.',
      icon: 'Database',
    },
    {
      id: 'payments',
      title: 'Payment integrations',
      text: 'Checkout and subscription flows with Razorpay and Stripe, including webhook-driven confirmation.',
      icon: 'CreditCard',
    },
    {
      id: 'ai',
      title: 'AI application integration',
      text: 'Product features built on Claude and Gemini — from AI website builders to assistants over user data.',
      icon: 'Sparkles',
    },
  ],
};

export const hasValue = (v) => v !== null && v !== undefined && v !== '';
