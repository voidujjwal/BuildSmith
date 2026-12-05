import type { Stage, StageStatus } from '../../lib/types';

/**
 * Sample content for the public demo (`/demo`). Everything here is an illustration of a run —
 * nothing is fetched, nothing is saved, and no request ever leaves the browser.
 */

export type Accent = 'brand' | 'accent' | 'success' | 'info';
export type Screen = 'home' | 'detail' | 'settings';

export interface DesignChoice {
  accent: Accent;
  dark: boolean;
  round: boolean;
  screen: Screen;
}

export interface Requirement {
  id: string;
  text: string;
  on: boolean;
}

export interface DemoMessage {
  id: string;
  role: 'agent' | 'user';
  text: string;
  at: number;
  stage?: Stage;
}

export interface Sim {
  phase: string;
  step: number;
  round: number;
}

export interface DemoProject {
  id: string;
  name: string;
  blurb: string;
  /** Singular model name the generated code uses (`Todo`, `Recipe`). */
  model: string;
  /** What the app lists on its home screen. */
  items: string[];
  statuses: Record<Stage, StageStatus>;
  /** The status a stage held before it was skipped, so un-skip restores it. */
  beforeSkip: Partial<Record<Stage, StageStatus>>;
  active: Stage;
  spend: number;
  budget: number;
  requirements: Requirement[];
  design: DesignChoice;
  messages: DemoMessage[];
  sim: Partial<Record<Stage, Sim>>;
  updatedAt: number;
  liveUrl?: string;
}

export const DEMO_BUDGET = 5;

let seq = 0;
export const uid = (prefix: string): string => `${prefix}-${Date.now().toString(36)}-${seq++}`;

export const slugify = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'my-app';

const ALL = (status: StageStatus): Record<Stage, StageStatus> => ({
  requirements: status,
  design: status,
  build: status,
  test: status,
  deploy: status,
  validate: status,
});

const req = (items: Array<[string, boolean?]>): Requirement[] =>
  items.map(([text, on = true]) => ({ id: uid('req'), text, on }));

const DEFAULT_DESIGN: DesignChoice = { accent: 'brand', dark: false, round: false, screen: 'home' };

const msg = (role: DemoMessage['role'], text: string, minsAgo: number, stage?: Stage) => ({
  id: uid('m'),
  role,
  text,
  stage,
  at: Date.now() - minsAgo * 60_000,
});

export function genericRequirements(name: string): Requirement[] {
  return req([
    ['A visitor can sign up, sign in and sign out'],
    [`A user can create, edit and delete entries in ${name}`],
    ['Entries persist across reloads'],
    ['A user can search and filter their entries'],
    ['The layout works on phones and desktops'],
    ['An admin can export everything as CSV', false],
  ]);
}

export function newProject(name: string): DemoProject {
  const clean = name.trim() || 'My app';
  return {
    id: `${slugify(clean)}-${Math.random().toString(36).slice(2, 6)}`,
    name: clean,
    blurb: 'Started a minute ago in the demo',
    model: 'Item',
    items: ['First entry', 'Second entry', 'Third entry'],
    statuses: { ...ALL('empty'), requirements: 'in_progress' },
    beforeSkip: {},
    active: 'requirements',
    spend: 0,
    budget: DEMO_BUDGET,
    requirements: genericRequirements(clean),
    design: { ...DEFAULT_DESIGN },
    messages: [
      msg(
        'agent',
        `New project “${clean}”. I'm drafting requirements from the name — edit or reject any line before you approve.`,
        0,
        'requirements',
      ),
    ],
    sim: {},
    updatedAt: Date.now(),
  };
}

export function seedProjects(): DemoProject[] {
  const now = Date.now();
  return [
    {
      id: 'recipe-finder',
      name: 'Recipe finder',
      blurb: 'Search recipes by what is already in your fridge',
      model: 'Recipe',
      items: ['Lemon garlic pasta', 'Chickpea curry', 'Miso glazed salmon'],
      statuses: {
        requirements: 'complete',
        design: 'complete',
        build: 'complete',
        test: 'in_progress',
        deploy: 'empty',
        validate: 'empty',
      },
      beforeSkip: {},
      active: 'test',
      spend: 0.63,
      budget: DEMO_BUDGET,
      requirements: req([
        ['A user can search recipes by ingredient'],
        ['A user can save a recipe to favourites'],
        ['Each recipe shows time, servings and steps'],
        ['Favourites persist across reloads'],
        ['A user can filter by diet (vegan, gluten-free)'],
        ['Recipes can be shared by link', false],
      ]),
      design: { accent: 'success', dark: false, round: true, screen: 'home' },
      messages: [
        msg(
          'agent',
          'Build finished: 9 files written, the app compiles in the sandbox.',
          9,
          'build',
        ),
        msg('user', 'Looks good, run the tests.', 6),
        msg('agent', 'Running the unit, API and end-to-end suites now.', 5, 'test'),
      ],
      sim: {},
      updatedAt: now - 4 * 60_000,
    },
    {
      id: 'booking-portal',
      name: 'Booking portal',
      blurb: 'Clients pick a slot and book a session',
      model: 'Booking',
      items: ['Intro call · Tue 10:00', 'Strategy session · Wed 14:30', 'Review · Fri 09:00'],
      statuses: {
        requirements: 'complete',
        design: 'awaiting_user',
        build: 'empty',
        test: 'empty',
        deploy: 'empty',
        validate: 'empty',
      },
      beforeSkip: {},
      active: 'design',
      spend: 0.15,
      budget: DEMO_BUDGET,
      requirements: req([
        ['A client can see open slots for the next two weeks'],
        ['A client can book and cancel a slot'],
        ['The owner gets a list of upcoming bookings'],
        ['A slot cannot be booked twice'],
        ['Bookings persist across reloads'],
      ]),
      design: { accent: 'info', dark: false, round: false, screen: 'home' },
      messages: [
        msg('agent', 'Requirements approved: 5 of 5.', 32, 'requirements'),
        msg(
          'agent',
          'The design is ready from your two screenshots. Look through the three screens, then approve or ask for changes.',
          25,
          'design',
        ),
      ],
      sim: {},
      updatedAt: now - 25 * 60_000,
    },
    {
      id: 'todo-app',
      name: 'Todo app',
      blurb: 'Lists, filters and sharing by link',
      model: 'Todo',
      items: ['Buy oat milk', 'Book the dentist', 'Renew passport'],
      statuses: ALL('complete'),
      beforeSkip: {},
      active: 'validate',
      spend: 0.91,
      budget: DEMO_BUDGET,
      requirements: req([
        ['A user can add a todo with a title'],
        ['Todos persist across reloads'],
        ['Completed todos can be filtered out'],
        ['A user can share a list by link', false],
      ]),
      design: { ...DEFAULT_DESIGN },
      messages: [
        msg(
          'agent',
          'Frontend live on Vercel, API on Render, data on MongoDB Atlas.',
          130,
          'deploy',
        ),
        msg('agent', 'All 6 live checks passed on https://todo-app.example.', 122, 'validate'),
      ],
      sim: {},
      updatedAt: now - 2 * 3600_000,
      liveUrl: 'https://todo-app.example',
    },
    {
      id: 'habit-journal',
      name: 'Habit journal',
      blurb: 'Daily check-ins with streaks',
      model: 'Habit',
      items: ['Read 20 pages', 'Walk 8k steps', 'No phone after 22:00'],
      statuses: { ...ALL('empty'), requirements: 'awaiting_user' },
      beforeSkip: {},
      active: 'requirements',
      spend: 0.03,
      budget: DEMO_BUDGET,
      requirements: req([
        ['A user can add a habit with a daily target'],
        ['A user can check in once per day per habit'],
        ['Each habit shows its current streak'],
        ['Check-ins persist across reloads'],
        ['A weekly summary shows hits and misses'],
        ['Reminders by email at a chosen time', false],
      ]),
      design: { accent: 'accent', dark: true, round: true, screen: 'home' },
      messages: [
        msg(
          'agent',
          'I drafted 6 requirements from your notes. Untick anything you do not want, then approve.',
          1440,
          'requirements',
        ),
      ],
      sim: {},
      updatedAt: now - 24 * 3600_000,
    },
  ];
}

// ─── Stage scripts: what each stage produces while it runs ──────────────────────────────────────

export const BUILD_FILES = (
  model: string,
): Array<{ path: string; added: number; code: string }> => {
  const lower = model.toLowerCase();
  const plural = `${lower}s`;
  return [
    {
      path: 'frontend/src/main.tsx',
      added: 12,
      code: `import { createRoot } from 'react-dom/client';\nimport App from './App';\nimport './index.css';\n\ncreateRoot(document.getElementById('root')!).render(<App />);`,
    },
    {
      path: 'frontend/src/App.tsx',
      added: 41,
      code: `import { Home } from './pages/Home';\nimport { Detail } from './pages/Detail';\n\nexport default function App() {\n  // One router, two screens — matches the approved design\n  return <Router routes={{ '/': Home, '/:id': Detail }} />;\n}`,
    },
    {
      path: 'frontend/src/pages/Home.tsx',
      added: 88,
      code: `export function Home() {\n  const { data } = use${model}s();\n  return (\n    <main className="mx-auto max-w-2xl p-6">\n      <SearchBar />\n      <${model}List items={data} />\n    </main>\n  );\n}`,
    },
    {
      path: `frontend/src/components/${model}List.tsx`,
      added: 96,
      code: `export function ${model}List({ items }: Props) {\n  if (!items.length) return <EmptyState />;\n  return (\n    <ul className="divide-y">\n      {items.map((item) => <${model}Row key={item._id} item={item} />)}\n    </ul>\n  );\n}`,
    },
    {
      path: 'frontend/src/api/client.ts',
      added: 34,
      code: `const base = import.meta.env.VITE_API_URL;\n\nexport async function list${model}s() {\n  const res = await fetch(\`\${base}/${plural}\`);\n  if (!res.ok) throw new Error('Could not load ${plural}');\n  return res.json();\n}`,
    },
    {
      path: 'backend/src/server.ts',
      added: 27,
      code: `import express from 'express';\nimport { ${lower}Router } from './routes/${plural}';\n\nconst app = express();\napp.use(express.json());\napp.use('/${plural}', ${lower}Router);\napp.listen(process.env.PORT ?? 4000);`,
    },
    {
      path: `backend/src/routes/${plural}.ts`,
      added: 72,
      code: `export const ${lower}Router = Router();\n\n${lower}Router.get('/', async (_req, res) => {\n  res.json(await ${model}.find().sort({ createdAt: -1 }));\n});\n\n${lower}Router.patch('/:id', async (req, res) => {\n  const doc = await ${model}.findById(req.params.id);\n  doc.set(req.body);\n  res.json(await doc.save());\n});`,
    },
    {
      path: `backend/src/models/${model}.ts`,
      added: 31,
      code: `import { Schema, model } from 'mongoose';\n\nconst schema = new Schema(\n  { title: { type: String, required: true }, done: Boolean },\n  { timestamps: true },\n);\n\nexport const ${model} = model('${model}', schema);`,
    },
    {
      path: `backend/tests/${plural}.spec.ts`,
      added: 64,
      code: `describe('${plural} API', () => {\n  it('rejects an empty title', async () => {\n    const res = await request(app).post('/${plural}').send({ title: '' });\n    expect(res.status).toBe(400);\n  });\n});`,
    },
  ];
};

export const TESTS = (
  model: string,
): Array<{ kind: 'unit' | 'api' | 'e2e'; name: string; fails?: boolean }> => {
  const lower = model.toLowerCase();
  return [
    { kind: 'unit', name: `creates a ${lower}` },
    { kind: 'unit', name: `lists ${lower}s newest first` },
    { kind: 'unit', name: 'rejects an empty title' },
    { kind: 'api', name: `PATCH /${lower}s/:id updates a ${lower}`, fails: true },
    { kind: 'api', name: 'returns 404 for an unknown id', fails: true },
    { kind: 'e2e', name: `adds a ${lower} from the home page` },
    { kind: 'e2e', name: 'data survives a reload' },
    { kind: 'e2e', name: 'works on a phone-sized screen' },
  ];
};

export type DiffLine = { n: number; kind: ' ' | '-' | '+'; code: string };

export const REPAIR_DIFFS = (model: string): DiffLine[][] => {
  const lower = model.toLowerCase();
  return [
    [
      { n: 9, kind: ' ', code: `${lower}Router.patch('/:id', async (req, res) => {` },
      { n: 10, kind: '-', code: `  const doc = await ${model}.findById(req.params.id);` },
      { n: 10, kind: '+', code: `  const doc = await ${model}.findOne({ _id: req.params.id });` },
      { n: 11, kind: '+', code: '  if (!doc) return res.sendStatus(404);' },
      { n: 12, kind: ' ', code: '  doc.set(req.body);' },
      { n: 13, kind: ' ', code: '  res.json(await doc.save());' },
    ],
    [
      { n: 9, kind: ' ', code: `${lower}Router.patch('/:id', async (req, res) => {` },
      {
        n: 10,
        kind: '+',
        code: '  if (!isValidObjectId(req.params.id)) return res.sendStatus(404);',
      },
      { n: 11, kind: ' ', code: `  const doc = await ${model}.findById(req.params.id);` },
      { n: 12, kind: '+', code: '  if (!doc) return res.sendStatus(404);' },
      { n: 13, kind: ' ', code: '  doc.set(req.body);' },
      { n: 14, kind: ' ', code: '  res.json(await doc.save());' },
    ],
  ];
};

export const DEPLOY_TARGETS: Array<{ icon: string; host: string; role: string; ink: boolean }> = [
  { icon: 'mongodb', host: 'MongoDB Atlas', role: 'Database', ink: false },
  { icon: 'render', host: 'Render', role: 'API', ink: true },
  { icon: 'vercel', host: 'Vercel', role: 'Frontend', ink: true },
];

export const DEPLOY_STATES = ['queued', 'provisioning', 'deploying', 'live'] as const;

export const LIVE_CHECKS = (model: string): Array<{ name: string; result: string; ms: string }> => [
  { name: 'Live URL responds', result: '200', ms: '184 ms' },
  { name: 'Sign up and sign in', result: 'ok', ms: '2.1 s' },
  { name: `Create a ${model.toLowerCase()}`, result: 'ok', ms: '1.4 s' },
  { name: 'Data survives a reload', result: 'ok', ms: '0.9 s' },
  { name: 'Search and filter', result: 'ok', ms: '1.2 s' },
  { name: 'Works at 390px wide', result: 'ok', ms: '1.7 s' },
];

/** What a finished stage costs in the demo — real runs bill model spend against your budget. */
export const STAGE_COST: Record<Stage, number> = {
  requirements: 0.03,
  design: 0.12,
  build: 0.48,
  test: 0.21,
  deploy: 0.02,
  validate: 0.05,
};
