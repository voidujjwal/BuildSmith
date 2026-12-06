/**
 * Everything the docs page says, in one place.
 *
 * Every number here is a default from `backend/app/core/config.py` (and the rate limiter in
 * `backend/app/core/limits.py`). They are the values a fresh instance runs with; an admin can
 * change them, which the page says. If a default changes in the backend, change it here too.
 */

export type DocSectionId = 'access' | 'stack' | 'inputs' | 'limits' | 'repair' | 'practice' | 'faq';

export const DOC_SECTIONS: Array<{ id: DocSectionId; label: string }> = [
  { id: 'access', label: 'Invite only' },
  { id: 'stack', label: 'What it builds' },
  { id: 'inputs', label: 'Screenshots and specs' },
  { id: 'limits', label: 'Limits' },
  { id: 'repair', label: 'Repair loop' },
  { id: 'practice', label: 'Good habits' },
  { id: 'faq', label: 'Questions' },
];

export type Limit = {
  /** The number that counts up. */
  value: number;
  /** Shown right after the number: "MB", "min", "/ min". */
  unit?: string;
  label: string;
  note?: string;
};

export type LimitGroup = { id: string; title: string; blurb: string; limits: Limit[] };

export const LIMIT_GROUPS: LimitGroup[] = [
  {
    id: 'uploads',
    title: 'Uploads',
    blurb: 'Checked before anything is read, so an oversized file is refused, not half-processed.',
    limits: [
      { value: 8, label: 'Screenshots per design' },
      { value: 5, unit: 'MB', label: 'Per screenshot', note: 'PNG, JPG or any image' },
      { value: 64, unit: 'MB', label: 'Any single request' },
      { value: 1, unit: 'MB', label: 'Per file in the editor' },
    ],
  },
  {
    id: 'usage',
    title: 'Your account',
    blurb:
      'Costly actions are counted per person, so one busy project cannot slow everyone else down.',
    limits: [
      {
        value: 20,
        unit: '/ min',
        label: 'Costly actions',
        note: 'Model calls, sandbox commands, test runs, deploys',
      },
      { value: 30, unit: '/ min', label: 'Sign-in attempts', note: 'Per network address' },
      { value: 24, unit: 'h', label: 'Before you sign in again' },
    ],
  },
  {
    id: 'sandbox',
    title: 'Each project’s sandbox',
    blurb:
      'Generated code runs in its own container with a fixed size. It never runs on your machine.',
    limits: [
      { value: 1, unit: 'CPU', label: 'Processor' },
      { value: 1, unit: 'GB', label: 'Memory' },
      { value: 256, label: 'Processes' },
      { value: 3, label: 'Commands at once' },
      { value: 10, unit: 'min', label: 'Per command' },
      { value: 30, unit: 'min', label: 'For a dependency install' },
      {
        value: 15,
        unit: 'min',
        label: 'Idle before it sleeps',
        note: 'It wakes on your next action',
      },
    ],
  },
  {
    id: 'run',
    title: 'A run',
    blurb: 'Every stage has a deadline, so a run always ends: shipped, or handed back to you.',
    limits: [
      { value: 60, unit: 'min', label: 'To build the app' },
      { value: 3, label: 'Repair rounds during the build' },
      { value: 15, unit: 'min', label: 'For the test suites' },
      { value: 10, unit: 'min', label: 'For live checks on the URL' },
      { value: 2, label: 'Fix-and-redeploy cycles after a live failure' },
      {
        value: 350,
        unit: '/ month',
        label: 'Generated designs',
        note: 'Shared by the whole instance',
      },
    ],
  },
];

/** The four guards the test repair loop checks every round (`repair_*` settings). */
export const REPAIR_GUARDS: Array<{ value: string; title: string; body: string }> = [
  {
    value: '5',
    title: 'Rounds at most',
    body: 'Five patch attempts, then the run comes back to you.',
  },
  {
    value: '2',
    title: 'Rounds without progress',
    body: 'If two rounds in a row fix nothing, it stops instead of trying the same thing again.',
  },
  {
    value: '2',
    title: 'Regressions',
    body: 'If a patch breaks a test that used to pass, that counts. The second time, it stops.',
  },
  {
    value: '0',
    title: 'Test files edited',
    body: 'The agent fixes the code under test. It is never allowed to rewrite a test to pass.',
  },
];

export const STACK: Array<{
  layer: string;
  items: string;
  icons: Array<[string, string, boolean?]>;
}> = [
  {
    layer: 'Frontend',
    items: 'React 18, Vite, TypeScript (strict), Tailwind, React Router',
    icons: [
      ['react', 'React'],
      ['typescript-icon', 'TypeScript'],
      ['tailwindcss-icon', 'Tailwind CSS'],
    ],
  },
  {
    layer: 'API',
    items: 'Node, Express, TypeScript, Mongoose, Zod',
    icons: [
      ['nodejs-icon', 'Node.js'],
      ['typescript-icon', 'TypeScript'],
    ],
  },
  {
    layer: 'Tests',
    items: 'Vitest and Testing Library, Jest and supertest, Playwright',
    icons: [
      ['vitest', 'Vitest'],
      ['jest', 'Jest'],
      ['playwright', 'Playwright'],
    ],
  },
  {
    layer: 'Hosting',
    items: 'Frontend on Vercel, API on Render, data on MongoDB Atlas',
    icons: [
      ['vercel', 'Vercel', true],
      ['render', 'Render', true],
      ['mongodb', 'MongoDB Atlas'],
    ],
  },
];

export const GOOD_FIT = [
  'Web apps with sign-up, forms, lists, search and a dashboard',
  'One frontend talking to one API and one database',
  'Flows you can describe as steps a person takes',
];

export const NOT_A_FIT = [
  'Native iPhone or Android apps',
  'Other languages, frameworks or databases',
  'Apps that need hardware, payments or other services set up by hand',
];

export const PRACTICES: Array<{ title: string; body: string }> = [
  {
    title: 'Start with one flow',
    body: 'Get the core path working first, such as sign up, add a recipe, find it again. Add features in a later run.',
  },
  {
    title: 'Write requirements a test can check',
    body: '“A user can add a habit with a daily target” becomes a test. “It should feel nice” does not.',
  },
  {
    title: 'One screen per screenshot',
    body: 'Crop to the app itself, skip browser chrome, and keep each image under 5 MB.',
  },
  {
    title: 'Read before you approve',
    body: 'Each stage waits for you. A wrong requirement is cheap to fix now and expensive after the build.',
  },
  {
    title: 'Keep secrets out',
    body: 'No passwords, keys or real customer data in screenshots or specs. Use sample data.',
  },
  {
    title: 'Watch the spend meter',
    body: 'If your instance sets a budget cap, you get a warning at 80% of it, before anything stops.',
  },
];

export const FAQ: Array<{ q: string; a: string }> = [
  {
    q: 'Why is BuildSmith invite only?',
    a: 'It runs on a single instance. Every project gets its own sandbox container with a full CPU and 1 GB of memory, and the rate limits are counted on that one server. To keep runs fast and reliable for the people already building, we cap how many accounts there are.',
  },
  {
    q: 'How do I get an invite?',
    a: 'Ask the person who runs your BuildSmith instance. Until then, the live demo walks through every stage with sample projects, and it needs no account.',
  },
  {
    q: 'What happens when I hit a limit?',
    a: 'A rate limit returns “Too many requests; slow down and retry shortly”. Wait a minute and try again. An upload that is too large is refused straight away with a message saying so. Nothing you already have is lost.',
  },
  {
    q: 'What happens when the repair loop gives up?',
    a: 'It stops and hands the run back to you with what it tried and why it stopped. You can edit the code, change a requirement or re-run the stage.',
  },
  {
    q: 'Can I pick a different stack?',
    a: 'Not today. Every app starts from the same tested template. Keeping it fixed is a big part of why first builds pass.',
  },
  {
    q: 'Does generated code run on my computer?',
    a: 'No. It runs in its own sandbox, ships to hosting, and is checked on the live URL.',
  },
  {
    q: 'Can these limits change?',
    a: 'Yes. These are the defaults a new instance runs with, and an admin can raise or lower them.',
  },
];
