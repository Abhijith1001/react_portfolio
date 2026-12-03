import { APP_MAP } from './apps';
import { allSkills, skillCategories } from './skills';
import { formatMonth } from './experience';
import { findProject, getContent } from '@/store/useContentStore';
import { currentApps } from '@/hooks/useVisibleApps';
import { flows } from './architecture';
import { siteConfig } from './site';
import { levenshtein, formatUptime } from '@/lib/utils';

/*
 * DEV OS terminal commands. This is a simulated shell: every command reads the
 * portfolio data files or opens a DEV OS application. Nothing is executed on a
 * real machine.
 *
 * A command returns an array of lines. A line is an array of segments:
 *   'plain text'
 *   { t: 'text', c: 'tailwind classes' }
 *   { t: 'label', run: 'command' }            → clickable, runs a command
 *   { t: 'label', open: 'appId', payload }     → clickable, opens an app
 *   { t: 'label', href: 'https://…' }          → external link
 */

const C = {
  dim: 'text-muted',
  accent: 'text-electric',
  cyan: 'text-cyan',
  ok: 'text-emerald-400',
  warn: 'text-amber-300',
  err: 'text-rose-400',
  head: 'text-ink font-semibold',
};

const t = (text, c) => ({ t: text, c });
const pad = (s, n) => (s.length >= n ? `${s} ` : s + ' '.repeat(n - s.length));
const blank = () => [''];

function browserName() {
  if (typeof navigator === 'undefined') return 'Browser';
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return 'Microsoft Edge';
  if (/OPR\//.test(ua)) return 'Opera';
  if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Chrome\//.test(ua)) return 'Chrome';
  if (/Safari\//.test(ua)) return 'Safari';
  return 'Browser';
}

const LOGO = [
  '  ┌──────────────┐ ',
  '  │ ▪ ▪▪▪▪▪▪▪  ● │ ',
  '  ├──────────────┤ ',
  '  │ ▪ ▪▪▪▪▪▪▪  ● │ ',
  '  ├──────────────┤ ',
  '  │ ▪ ▪▪▪▪▪▪▪  ● │ ',
  '  └──────────────┘ ',
  '      D E V  O S   ',
];

export function createCommands(ctx) {
  const commands = {
    help: {
      desc: 'List available commands',
      run: () => {
        const rows = Object.entries(commands)
          .filter(([, c]) => !c.hidden)
          .map(([name, c]) => [t(pad(name, 15), C.accent), ' ', t(c.desc, C.dim)].map((s, i) => (i === 0 ? { ...s, run: name } : s)));
        return [
          [t('Available commands', C.head), t('  (click a command to run it)', C.dim)],
          ...rows,
          blank(),
          [t('Tips: ', C.dim), 'Tab completes · ↑/↓ browse history · ', t('clear', C.accent), ' resets the screen'],
        ];
      },
    },

    whoami: {
      desc: 'Who is using this terminal',
      run: () => [
        ['visitor'],
        [t(`Guest session on DEV OS. The developer behind it: ${getContent().profile.name ? `${getContent().profile.name}, ` : ''}${getContent().profile.role}.`, C.dim)],
        [t('Run ', C.dim), { t: 'about', c: C.accent, run: 'about' }, t(' for more.', C.dim)],
      ],
    },

    about: {
      desc: 'About the developer',
      run: () => [
        [t(getContent().profile.name || 'Developer', C.head), t(`  ${getContent().profile.role}`, C.dim)],
        [t(getContent().profile.tagline, C.cyan)],
        blank(),
        [getContent().profile.headline],
        [t(getContent().profile.subheading, C.dim)],
        blank(),
        ...getContent().profile.intro.map((p) => [p]),
        blank(),
        [{ t: '→ open About Me', c: C.accent, open: 'about' }],
      ],
    },

    projects: {
      desc: 'List projects · projects <name> opens one',
      args: () => getContent().projects.map((p) => p.slug),
      run: (args) => {
        if (args[0]) {
          const q = args.join(' ').toLowerCase();
          const p = findProject(getContent().projects, q) || getContent().projects.find((x) => x.title.toLowerCase().startsWith(q) || x.slug.startsWith(q));
          if (!p) return [[t(`projects: no project matches “${args.join(' ')}”.`, C.err)], [t('Run ', C.dim), { t: 'projects', c: C.accent, run: 'projects' }, t(' to list them.', C.dim)]];
          ctx.open('projects', { slug: p.slug });
          return [
            [t(p.title, C.head), t(`  ${p.category}`, C.dim)],
            [p.summary],
            p.tech.length ? [t(p.tech.join(' · '), C.cyan)] : [t('Stack: to be confirmed', C.dim)],
            [t(`Opening the case study in Projects…`, C.ok)],
          ];
        }
        return [
          [t(`${getContent().projects.length} projects`, C.head), t('  (click to open a case study)', C.dim)],
          ...getContent().projects.map((p) => [
            t(`${String(p.order).padStart(2, '0')}  `, C.dim),
            { t: pad(p.slug, 17), c: C.accent, open: 'projects', payload: { slug: p.slug } },
            t(pad(p.category, 40), 'text-ink/80'),
            p.links.live ? t('● live', C.ok) : t('○ private', C.dim),
          ]),
        ];
      },
    },

    skills: {
      desc: 'Technologies by category · skills <category>',
      args: () => skillCategories.map((c) => c.id),
      run: (args) => {
        const cats = args[0] ? skillCategories.filter((c) => c.id === args[0].toLowerCase() || c.label.toLowerCase() === args[0].toLowerCase()) : skillCategories;
        if (!cats.length) return [[t(`skills: unknown category “${args[0]}”. Try: ${skillCategories.map((c) => c.id).join(', ')}`, C.err)]];
        return [
          ...cats.map((c) => [t(pad(c.label, 16), C.cyan), c.items.map((s) => s.name).join(', ')]),
          blank(),
          [{ t: '→ open Tech Stack', c: C.accent, open: 'techstack' }, t(`  (${allSkills.length} technologies, linked to the projects that use them)`, C.dim)],
        ];
      },
    },

    experience: {
      desc: 'Work history',
      run: () => [
        ...getContent().experience.flatMap((e) =>
          e.pending
            ? [[t('● ', C.warn), t(e.company, C.head), t('  — details to be added', C.dim)]]
            : [
                [t('● ', C.ok), t(`${e.role}`, C.head), t(` @ ${e.company}`, C.accent)],
                [t(`  ${[e.location, `${formatMonth(e.start)} – ${formatMonth(e.end) || 'Present'}`].filter(Boolean).join(' · ')}`, C.dim)],
                [`  ${e.summary}`],
              ],
        ),
        blank(),
        [{ t: '→ open Experience', c: C.accent, open: 'experience' }],
      ],
    },

    architecture: {
      desc: 'Open the Storelix Architecture Lab · architecture <flow>',
      args: () => flows.map((f) => f.id),
      run: (args) => {
        const flow = args[0] ? flows.find((f) => f.id === args[0]) : null;
        if (args[0] && !flow) return [[t(`architecture: unknown flow “${args[0]}”. Flows: ${flows.map((f) => f.id).join(', ')}`, C.err)]];
        ctx.open('architecture', flow ? { flow: flow.id } : undefined);
        return [
          [t('Storelix architecture model', C.head), t(' — clients → gateway → services → Kafka → data, with payment and AI integrations.', C.dim)],
          [t('Service boundaries are illustrative; the stack is confirmed.', C.dim)],
          flow ? [t(`Tracing flow: ${flow.title}`, C.ok)] : [t('Flows: ', C.dim), ...flows.flatMap((f, i) => [i ? ', ' : '', { t: f.id, c: C.accent, run: `architecture ${f.id}` }])],
        ];
      },
    },

    resume: {
      desc: 'Open the resume · --download · --print',
      args: () => ['--download', '--print'],
      run: (args) => {
        const action = args.includes('--download') ? 'download' : args.includes('--print') ? 'print' : null;
        ctx.open('resume', action ? { action } : undefined);
        return [[t(action ? `Opening Resume and starting ${action}…` : 'Opening Resume…', C.ok)]];
      },
    },

    contact: {
      desc: 'Ways to get in touch',
      run: () => [
        [t('Contact', C.head)],
        [t('  form    ', C.dim), { t: 'open Contact', c: C.accent, open: 'contact' }],
        getContent().profile.github?.url ? [t('  github  ', C.dim), { t: getContent().profile.github.url.replace('https://', ''), c: C.accent, href: getContent().profile.github.url }] : null,
        getContent().profile.email ? [t('  email   ', C.dim), { t: getContent().profile.email, c: C.accent, href: `mailto:${getContent().profile.email}` }] : null,
        getContent().profile.linkedin ? [t('  linkedin ', C.dim), { t: getContent().profile.linkedin.replace(/^https?:\/\//, ''), c: C.accent, href: getContent().profile.linkedin }] : null,
      ].filter(Boolean),
    },

    github: {
      desc: 'Open the GitHub app',
      run: () => {
        ctx.open('github');
        return [[t('Opening GitHub…', C.ok)]];
      },
    },

    open: {
      desc: 'Open an application · open <app>',
      args: () => currentApps().map((a) => a.id),
      run: (args) => {
        const id = (args[0] || '').toLowerCase();
        const app = APP_MAP[id] || currentApps().find((a) => a.title.toLowerCase().startsWith(id) || a.short.toLowerCase() === id);
        if (!id || !app) return [[t(`usage: open <${currentApps().map((a) => a.id).join('|')}>`, id ? C.err : C.dim)]];
        ctx.open(app.id);
        return [[t(`Opening ${app.title}…`, C.ok)]];
      },
    },

    ls: {
      desc: 'List applications',
      run: () => [currentApps().flatMap((a) => [{ t: `${a.id}.app`, c: C.accent, open: a.id }, '   '])],
    },

    neofetch: {
      desc: 'System information',
      run: () => {
        const { width, height } = ctx.viewport();
        const info = [
          [t('visitor', C.accent), t('@', C.dim), t('devos', C.accent)],
          [t('─────────────', C.dim)],
          [t('OS        ', C.cyan), `DEV OS ${siteConfig.version} (portfolio · simulated)`],
          [t('Host      ', C.cyan), browserName()],
          [t('Kernel    ', C.cyan), 'Next.js · React'],
          [t('Uptime    ', C.cyan), formatUptime(ctx.uptime())],
          [t('Shell     ', C.cyan), 'devsh (simulated)'],
          [t('Display   ', C.cyan), `${width}×${height}`],
          [t('Theme     ', C.cyan), 'Server Room [dark]'],
          [t('Apps      ', C.cyan), `${currentApps().length}`],
          [t('Projects  ', C.cyan), `${getContent().projects.length} · ${allSkills.length} technologies`],
          getContent().profile.name ? [t('Developer ', C.cyan), getContent().profile.name] : [t('Developer ', C.cyan), getContent().profile.role],
        ];
        const rows = Math.max(LOGO.length, info.length);
        return Array.from({ length: rows }, (_, i) => [t(LOGO[i] || ' '.repeat(LOGO[0].length), 'text-electric'), ...(info[i] || [])]);
      },
    },

    date: {
      desc: 'Current date and time',
      run: () => [[new Date().toString()]],
    },

    echo: {
      desc: 'Print text',
      run: (args) => [[args.join(' ')]],
    },

    history: {
      desc: 'Command history',
      run: () => {
        const h = ctx.history();
        if (!h.length) return [[t('No commands yet.', C.dim)]];
        return h.map((cmd, i) => [t(String(i + 1).padStart(4, ' ') + '  ', C.dim), { t: cmd, c: 'text-ink/85', run: cmd }]);
      },
    },

    mode: {
      desc: 'Switch visitor / developer mode',
      args: () => ['visitor', 'developer'],
      run: (args) => {
        const want = args[0];
        const current = ctx.developerMode();
        if (!want) return [[t(`mode: ${current ? 'developer' : 'visitor'}`, C.dim)], [t('usage: mode <visitor|developer>', C.dim)]];
        if (want !== 'visitor' && want !== 'developer') return [[t('usage: mode <visitor|developer>', C.err)]];
        if ((want === 'developer') !== current) ctx.toggleDeveloperMode();
        return [[t(`Switched to ${want} mode.`, C.ok), t(want === 'developer' ? ' Component labels and raw data views are now visible.' : '', C.dim)]];
      },
    },

    matrix: {
      desc: 'Enter the matrix',
      run: () => {
        if (ctx.reducedMotion()) return [[t('Animation skipped because reduced motion is enabled. Wake up, visitor…', C.ok)]];
        ctx.matrix();
        return [[t('Wake up, visitor… (press any key to exit)', C.ok)]];
      },
    },

    sudo: {
      desc: 'Run a command as superuser · try: sudo hire-me',
      args: () => ['hire-me'],
      run: (args) => {
        if (args[0] === 'hire-me') {
          ctx.open('contact', { subject: 'Hiring inquiry' });
          return [
            [t('[sudo] authenticating visitor… ', C.dim), t('granted', C.ok)],
            [t('Preparing a hiring inquiry and opening Contact…', C.ok)],
            [t('(The message is only sent when you submit the form.)', C.dim)],
          ];
        }
        if (!args.length) return [[t('usage: sudo hire-me', C.dim)]];
        return [[t(`visitor is not in the sudoers file. Only “sudo hire-me” is allowed here.`, C.warn)]];
      },
    },

    clear: {
      desc: 'Clear the screen',
      run: () => {
        ctx.clear();
        return [];
      },
    },

    exit: {
      desc: 'Close the terminal',
      run: () => {
        ctx.close();
        return [];
      },
    },
  };

  return commands;
}

/** Parse, run and describe a command line. */
export function executeLine(commands, input) {
  const trimmed = input.trim();
  if (!trimmed) return [];
  const [name, ...args] = trimmed.split(/\s+/);
  const key = name.toLowerCase();
  if (key === 'sudo' && args[0]?.toLowerCase() === 'hire-me') return commands.sudo.run(['hire-me']);
  const cmd = commands[key];
  if (cmd) return cmd.run(args);

  const names = Object.keys(commands);
  const best = names
    .map((n) => ({ n, d: levenshtein(key, n) }))
    .sort((a, b) => a.d - b.d)[0];
  const lines = [[t(`devsh: command not found: ${name}`, C.err)]];
  if (best && best.d <= Math.max(2, Math.floor(key.length / 3))) {
    lines.push([t('Did you mean ', C.dim), { t: best.n, c: C.accent, run: best.n + (args.length ? ` ${args.join(' ')}` : '') }, t('?', C.dim)]);
  } else {
    lines.push([t('Type ', C.dim), { t: 'help', c: C.accent, run: 'help' }, t(' to see what is available.', C.dim)]);
  }
  return lines;
}

/** Tab completion: returns { value, options }. */
export function complete(commands, input) {
  const parts = input.replace(/^\s+/, '').split(/\s+/);
  if (parts.length <= 1) {
    const prefix = (parts[0] || '').toLowerCase();
    const options = Object.keys(commands).filter((n) => n.startsWith(prefix) && !commands[n].hidden);
    if (options.length === 1) return { value: `${options[0]} `, options: [] };
    return { value: commonPrefix(options) || input, options };
  }
  const cmd = commands[parts[0].toLowerCase()];
  if (!cmd?.args) return { value: input, options: [] };
  const prefix = parts[parts.length - 1].toLowerCase();
  const options = cmd.args().filter((a) => a.toLowerCase().startsWith(prefix));
  const head = parts.slice(0, -1).join(' ');
  if (options.length === 1) return { value: `${head} ${options[0]} `, options: [] };
  const cp = commonPrefix(options);
  return { value: cp ? `${head} ${cp}` : input, options };
}

function commonPrefix(list) {
  if (!list.length) return '';
  let p = list[0];
  for (const s of list) while (!s.startsWith(p)) p = p.slice(0, -1);
  return p;
}
