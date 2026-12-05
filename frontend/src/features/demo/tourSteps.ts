/** Set once the visitor finishes or skips the tour, so it opens by itself only on the first visit. */
export const TOUR_KEY = 'buildsmith.demo.tour.v1';

export function tourSeen(): boolean {
  try {
    return window.localStorage.getItem(TOUR_KEY) === 'done';
  } catch {
    return true;
  }
}

export function markSeen(): void {
  try {
    window.localStorage.setItem(TOUR_KEY, 'done');
  } catch {
    // Private mode: the tour simply offers itself again next time.
  }
}

export interface Step {
  title: string;
  body: string;
  /** `data-tour` names to spotlight, first visible one wins. None: a centred card. */
  target?: string[];
  /** The page the step lives on; the tour goes there first. */
  route: string;
}

const TOUR_PROJECT = '/demo/todo-app';

export const TOUR_STEPS: Step[] = [
  {
    title: 'Welcome to the BuildSmith demo',
    body: 'This is the real app running four sample projects. Runs are simulated and nothing is saved, so click anything you like. This tour takes about a minute.',
    route: '/demo',
  },
  {
    title: 'You are in demo mode',
    body: 'This strip stays at the top the whole time. Use it to leave the demo, replay this tour, or create a free account when you want to build your own app.',
    target: ['banner'],
    route: '/demo',
  },
  {
    title: 'Your projects',
    body: 'Every project is listed here. The dot shows its state: orange while a stage runs, yellow when it is waiting for you, green once the app is live.',
    target: ['projects'],
    route: '/demo',
  },
  {
    title: 'The numbers at a glance',
    body: 'How many projects you have, how many are live and verified, how many stages are finished across all runs, and what the model has spent.',
    target: ['stats'],
    route: '/demo',
  },
  {
    title: 'Start a new app',
    body: 'Type a name and press Enter to start a run. In the demo a new name only gets a sample run; to build a real app from your own screenshots, create an account.',
    target: ['composer'],
    route: '/demo',
  },
  {
    title: 'Open a run',
    body: 'Each card shows where a project is in its six stages and what it needs. Click a card to step inside.',
    target: ['cards'],
    route: '/demo',
  },
  {
    title: 'Live activity',
    body: 'What the agents are doing right now, across every project. Click an entry to jump straight to that run.',
    target: ['activity'],
    route: '/demo',
  },
  {
    title: 'Things to try',
    body: 'Three quick starts: accept a repair patch, let Autopilot run a whole project, or preview an app that is already deployed.',
    target: ['try'],
    route: '/demo',
  },
  {
    title: 'The six stages',
    body: 'Inside a project: requirements, design, build, test, deploy and validate. Click any stage to open it. A tick means it is done; you approve each one before the next starts.',
    target: ['stages', 'stages-mobile'],
    route: TOUR_PROJECT,
  },
  {
    title: 'The stage you are looking at',
    body: 'Each stage shows its real output: requirements to approve, a design to tweak, the code, test results, the hosts and the live checks.',
    target: ['panel'],
    route: TOUR_PROJECT,
  },
  {
    title: 'Autopilot and the assistant',
    body: 'Autopilot approves every stage for you. Open the assistant to ask questions, or tell it things like "make it darker" while a design waits for review.',
    target: ['toolbar'],
    route: TOUR_PROJECT,
  },
  {
    title: 'You are all set',
    body: 'Explore as much as you like. You can replay this tour any time from "Take the tour" at the top of the page.',
    route: TOUR_PROJECT,
  },
];
