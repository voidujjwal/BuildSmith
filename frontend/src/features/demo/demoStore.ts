import { create } from 'zustand';

import type { Stage, StageStatus } from '../../lib/types';
import { STAGE_LABELS, STAGE_ORDER, nextStage, prereqUnmet } from '../workspace/stageMeta';
import {
  BUILD_FILES,
  DEPLOY_TARGETS,
  LIVE_CHECKS,
  REPAIR_DIFFS,
  STAGE_COST,
  TESTS,
  newProject,
  seedProjects,
  slugify,
  uid,
} from './demoData';
import type { DemoMessage, DemoProject, DesignChoice, Sim } from './demoData';

/**
 * The demo's whole world: a handful of sample projects and a tiny run engine that plays each
 * stage as a timed script. Runs keep going while you look elsewhere (the dashboard cards move),
 * stop when you leave `/demo`, and resume from the stage's start when you come back.
 * Nothing here talks to the API.
 */

interface DemoState {
  projects: DemoProject[];
  autopilot: Record<string, boolean>;
  typing: Record<string, boolean>;

  create: (name: string) => string;
  select: (pid: string, stage: Stage) => void;
  start: (pid: string, stage: Stage) => void;
  approve: (pid: string, stage: Stage) => void;
  refine: (pid: string, stage: Stage) => void;
  skip: (pid: string, stage: Stage) => void;
  unskip: (pid: string, stage: Stage) => void;
  acceptPatch: (pid: string) => void;
  rejectPatch: (pid: string) => void;
  toggleRequirement: (pid: string, rid: string) => void;
  addRequirement: (pid: string, text: string) => void;
  setDesign: (pid: string, patch: Partial<DesignChoice>, rerun?: boolean) => void;
  setAutopilot: (pid: string, on: boolean) => void;
  send: (pid: string, text: string) => void;
  resumeAll: () => void;
  stopAll: () => void;
  reset: () => void;
}

const timers = new Map<string, number[]>();

function stop(key: string): void {
  timers.get(key)?.forEach((t) => window.clearTimeout(t));
  timers.delete(key);
}

function later(key: string, ms: number, fn: () => void): void {
  const id = window.setTimeout(() => {
    const list = timers.get(key);
    if (list) {
      const rest = list.filter((t) => t !== id);
      if (rest.length) timers.set(key, rest);
      else timers.delete(key);
    }
    fn();
  }, ms);
  timers.set(key, [...(timers.get(key) ?? []), id]);
}

const runKey = (pid: string, stage: Stage): string => `${pid}:${stage}`;
const autoKey = (pid: string): string => `${pid}:auto`;

function scriptFor(p: DemoProject, stage: Stage): { phase: string; steps: number; every: number } {
  switch (stage) {
    case 'requirements':
      return { phase: 'draft', steps: p.requirements.length, every: 380 };
    case 'design':
      return { phase: 'draft', steps: 5, every: 420 };
    case 'build':
      return { phase: 'write', steps: BUILD_FILES(p.model).length, every: 420 };
    case 'test':
      return { phase: 'suite', steps: TESTS(p.model).length, every: 320 };
    case 'deploy':
      return { phase: 'ship', steps: DEPLOY_TARGETS.length * 3, every: 420 };
    case 'validate':
      return { phase: 'check', steps: LIVE_CHECKS(p.model).length, every: 480 };
  }
}

const agent = (text: string, stage?: Stage): DemoMessage => ({
  id: uid('m'),
  role: 'agent',
  text,
  stage,
  at: Date.now(),
});

/** A look the user asked for in chat ("make it darker"), applied to the design preview. */
function lookAsked(text: string): Partial<DesignChoice> | null {
  const t = text.toLowerCase();
  if (/\b(dark|darker|night)\b/.test(t)) return { dark: true };
  if (/\b(light|lighter|bright)\b/.test(t)) return { dark: false };
  if (/\b(round|rounder|softer)\b/.test(t)) return { round: true };
  return null;
}

/**
 * Canned replies for the demo assistant. The specific questions (the suggestion chips) are matched
 * before the broad keywords, and the open stage breaks ties: "what if one fails?" on Validate is
 * about a live check, not the earlier test failure.
 */
function reply(text: string, p: DemoProject, applied: Partial<DesignChoice> | null): string {
  const t = text.toLowerCase();
  const stage = p.active;

  if (applied) {
    const what =
      applied.dark === true
        ? 'dark mode'
        : applied.dark === false
          ? 'light mode'
          : 'rounder corners';
    return `Done: switched the three screens to ${what}. Watch the preview redraw, then approve the design when it looks right.`;
  }
  if (lookAsked(t)) {
    return 'Open the Design stage and ask again: I can switch dark mode or round the corners while the design is waiting for you.';
  }
  if (/figma/.test(t)) {
    return 'Yes. Paste a Figma link in the Design stage and I read the frames, colours and type from it. This demo uses two sample screenshots instead.';
  }
  if (/(stack|framework|language|react|typescript)/.test(t)) {
    return 'React, TypeScript and Tailwind for the frontend, Node and Express for the API, MongoDB for the data. Tests run in Vitest and Playwright.';
  }
  if (/(where.*(run|code)|sandbox|docker|my machine)/.test(t)) {
    return 'Every build and test run happens in a Docker sandbox, never on your machine. The terminal under the code shows what the sandbox printed.';
  }
  if (/(edit|change|touch|rewrite).*(my )?tests?/.test(t)) {
    return 'No. Test files are locked: the repair agent may only change app code, and a patch that breaks a passing test is thrown away.';
  }
  if (/(why).*(approve|requirement)|approve.*first/.test(t)) {
    return 'Everything after it is built from the approved list: the design covers each line and every test traces back to one. Nothing gets built that you did not ask for.';
  }
  if (stage === 'validate' || /(live check|checks|validat|playwright)/.test(t)) {
    if (/(fail|break|wrong|red)/.test(t)) {
      return 'The stage comes back to you with the failing step and a screenshot. You can send it to the repair loop, or redo Deploy if the problem is the hosting.';
    }
    if (/(check|test|validat|flow)/.test(t)) {
      return `Playwright opens ${p.liveUrl ?? 'the live URL'} and walks the flows you approved: sign up, create a ${p.model.toLowerCase()}, reload, search, and a phone-sized screen.`;
    }
  }
  if (/(fail|test|repair|patch|bug)/.test(t)) {
    return `The ${p.model} API tests failed because findById threw on an id the end-to-end fixture made up. The repair agent rewrote the lookup and added a 404, then re-ran everything: no passing test broke, so the patch was allowed.`;
  }
  if (/(cost|price|spend|budget|money)/.test(t)) {
    return `This run has spent $${p.spend.toFixed(2)} of a $${p.budget.toFixed(2)} budget. Every repair loop has a hard spend cap, so a stuck run stops and hands back instead of burning money.`;
  }
  if (/(deploy|host|vercel|render|mongo|url|live)/.test(t)) {
    return 'Deploy sends the frontend to Vercel, the API to Render and the data to MongoDB Atlas, on accounts you connect in Settings. In the demo the URL ends in .example, so it does not open anywhere.';
  }
  if (/(design|colou?r|font|look|screen)/.test(t)) {
    return 'Try the controls beside the design preview: they change the accent, the corners and dark mode, and I redraw the three screens. You can also just ask me, like "make it darker".';
  }
  if (/(requirement|feature|add)/.test(t)) {
    return 'Add a line in the Requirements stage and approve again: tests are written from the approved list, so every check traces back to one line.';
  }
  return 'This is the demo with sample data, so I cannot change real code here. Create a free account and I will run the same six stages on your own app.';
}

function setStatuses(
  p: DemoProject,
  patch: Partial<Record<Stage, StageStatus>>,
): Record<Stage, StageStatus> {
  return { ...p.statuses, ...patch };
}

/** Starting or redoing a stage makes finished stages after it stale: their output is now out of date. */
function staleAfter(p: DemoProject, stage: Stage): Partial<Record<Stage, StageStatus>> {
  const out: Partial<Record<Stage, StageStatus>> = {};
  for (const s of STAGE_ORDER.slice(STAGE_ORDER.indexOf(stage) + 1)) {
    if (p.statuses[s] === 'complete') out[s] = 'stale';
  }
  return out;
}

export const useDemoStore = create<DemoState>((set, get) => {
  const patch = (pid: string, fn: (p: DemoProject) => DemoProject): void =>
    set((s) => ({
      projects: s.projects.map((p) => (p.id === pid ? { ...fn(p), updatedAt: Date.now() } : p)),
    }));

  const find = (pid: string): DemoProject | undefined => get().projects.find((p) => p.id === pid);

  const setSim = (pid: string, stage: Stage, sim: Sim): void =>
    patch(pid, (p) => ({ ...p, sim: { ...p.sim, [stage]: sim } }));

  const say = (pid: string, m: DemoMessage): void =>
    patch(pid, (p) => ({ ...p, messages: [...p.messages, m] }));

  /** Play `steps` beats of a stage's script, one every `every` ms, then call `done`. */
  function play(
    pid: string,
    stage: Stage,
    phase: string,
    steps: number,
    every: number,
    round: number,
    done: () => void,
  ): void {
    const key = runKey(pid, stage);
    stop(key);
    setSim(pid, stage, { phase, step: 0, round });
    for (let i = 1; i <= steps; i += 1) {
      later(key, 350 + (i - 1) * every, () => setSim(pid, stage, { phase, step: i, round }));
    }
    later(key, 350 + Math.max(0, steps - 1) * every + 550, done);
  }

  /** With autopilot on, a stage waiting for you is approved after a short beat. */
  function maybeAuto(pid: string): void {
    if (!get().autopilot[pid]) return;
    const p = find(pid);
    if (!p) return;
    stop(autoKey(pid));
    const testSim = p.sim.test;
    if (p.statuses.test === 'in_progress' && testSim?.phase === 'repair') {
      later(autoKey(pid), 1800, () => get().acceptPatch(pid));
      return;
    }
    const waiting = STAGE_ORDER.find((s) => p.statuses[s] === 'awaiting_user');
    if (waiting) {
      later(autoKey(pid), 1500, () => {
        if (find(pid)?.statuses[waiting] === 'awaiting_user') get().approve(pid, waiting);
      });
      return;
    }
    const running = STAGE_ORDER.some((s) => p.statuses[s] === 'in_progress');
    if (!running) {
      const next = STAGE_ORDER.find(
        (s) => !['complete', 'skipped'].includes(p.statuses[s]) && !prereqUnmet(s, p.statuses),
      );
      if (next) later(autoKey(pid), 900, () => get().start(pid, next));
    }
  }

  function finish(pid: string, stage: Stage): void {
    const p = find(pid);
    if (!p) return;
    const cost = STAGE_COST[stage];
    if (stage === 'test') {
      const failing = TESTS(p.model).filter((t) => t.fails).length;
      patch(pid, (q) => ({
        ...q,
        spend: q.spend + cost,
        sim: { ...q.sim, test: { phase: 'repair', step: 0, round: 1 } },
      }));
      say(
        pid,
        agent(
          `${failing} API tests failed. Repair round 1 proposes a two-line patch to the ${p.model.toLowerCase()} route — no passing test breaks with it. Accept it to re-run the suite.`,
          'test',
        ),
      );
      maybeAuto(pid);
      return;
    }

    const status: StageStatus = stage === 'validate' ? 'complete' : 'awaiting_user';
    const liveUrl = stage === 'deploy' ? `https://${slugify(p.name)}.example` : p.liveUrl;
    const text: Record<Stage, string> = {
      requirements: `Drafted ${p.requirements.length} requirements. Untick anything you do not want, add what is missing, then approve.`,
      design:
        'The design is ready: three screens from your notes. Try the chips to change it, or approve.',
      build: `Build finished: ${BUILD_FILES(p.model).length} files written and the app compiles in the sandbox.`,
      test: '',
      deploy: `Deployed. Data on MongoDB Atlas, API on Render, frontend on Vercel at ${liveUrl}.`,
      validate: `All ${LIVE_CHECKS(p.model).length} live checks passed on ${liveUrl}. ${p.name} is live and verified.`,
    };
    patch(pid, (q) => ({
      ...q,
      spend: q.spend + cost,
      liveUrl,
      statuses: setStatuses(q, { [stage]: status }),
      sim: { ...q.sim, [stage]: { phase: 'done', step: 0, round: q.sim[stage]?.round ?? 0 } },
    }));
    say(pid, agent(text[stage], stage));
    maybeAuto(pid);
  }

  function run(pid: string, stage: Stage): void {
    const p = find(pid);
    if (!p) return;
    const { phase, steps, every } = scriptFor(p, stage);
    play(pid, stage, phase, steps, every, 0, () => finish(pid, stage));
  }

  return {
    projects: seedProjects(),
    autopilot: {},
    typing: {},

    create: (name) => {
      const project = newProject(name);
      set((s) => ({ projects: [project, ...s.projects] }));
      run(project.id, 'requirements');
      return project.id;
    },

    select: (pid, stage) => patch(pid, (p) => ({ ...p, active: stage })),

    start: (pid, stage) => {
      const p = find(pid);
      if (!p || prereqUnmet(stage, p.statuses)) return;
      patch(pid, (q) => ({
        ...q,
        active: stage,
        statuses: setStatuses(q, { [stage]: 'in_progress', ...staleAfter(q, stage) }),
        sim: { ...q.sim, [stage]: undefined },
      }));
      run(pid, stage);
    },

    approve: (pid, stage) => {
      const p = find(pid);
      if (!p) return;
      stop(autoKey(pid));
      const next = nextStage(stage);
      patch(pid, (q) => ({
        ...q,
        statuses: setStatuses(q, { [stage]: 'complete' }),
        active: next ?? q.active,
      }));
      say(pid, agent(`${STAGE_LABELS[stage]} approved.`, stage));
      const after = find(pid);
      if (next && after && !['complete', 'skipped'].includes(after.statuses[next])) {
        get().start(pid, next);
      }
    },

    refine: (pid, stage) => {
      const p = find(pid);
      if (!p || prereqUnmet(stage, p.statuses)) return;
      say(pid, agent(`Running ${STAGE_LABELS[stage]} again with your changes.`, stage));
      get().start(pid, stage);
    },

    skip: (pid, stage) => {
      stop(runKey(pid, stage));
      patch(pid, (p) => ({
        ...p,
        beforeSkip: {
          ...p.beforeSkip,
          [stage]: p.statuses[stage] === 'in_progress' ? 'empty' : p.statuses[stage],
        },
        statuses: setStatuses(p, { [stage]: 'skipped' }),
      }));
      say(
        pid,
        agent(
          `${STAGE_LABELS[stage]} skipped. You can un-skip it from its menu at any time.`,
          stage,
        ),
      );
      maybeAuto(pid);
    },

    unskip: (pid, stage) =>
      patch(pid, (p) => ({
        ...p,
        statuses: setStatuses(p, { [stage]: p.beforeSkip[stage] ?? 'empty' }),
      })),

    acceptPatch: (pid) => {
      const p = find(pid);
      const sim = p?.sim.test;
      if (!p || sim?.phase !== 'repair') return;
      stop(autoKey(pid));
      say(
        pid,
        agent(
          'Patch accepted. Re-running the two failing tests and every test that passed.',
          'test',
        ),
      );
      play(pid, 'test', 'rerun', 2, 650, sim.round, () => {
        patch(pid, (q) => ({
          ...q,
          statuses: setStatuses(q, { test: 'awaiting_user' }),
          sim: { ...q.sim, test: { phase: 'done', step: 0, round: sim.round } },
        }));
        say(
          pid,
          agent(
            `Suite green: ${TESTS(p.model).length} of ${TESTS(p.model).length} passing after ${sim.round} repair round${sim.round > 1 ? 's' : ''}. Approve to deploy.`,
            'test',
          ),
        );
        maybeAuto(pid);
      });
    },

    rejectPatch: (pid) => {
      const p = find(pid);
      const sim = p?.sim.test;
      if (!p || sim?.phase !== 'repair') return;
      const round = sim.round + 1;
      say(pid, agent(`Patch rejected. Round ${round}: trying a different fix.`, 'test'));
      play(pid, 'test', 'thinking', 1, 900, round, () => {
        patch(pid, (q) => ({
          ...q,
          spend: q.spend + 0.04,
          sim: { ...q.sim, test: { phase: 'repair', step: 0, round } },
        }));
        maybeAuto(pid);
      });
    },

    toggleRequirement: (pid, rid) =>
      patch(pid, (p) => ({
        ...p,
        requirements: p.requirements.map((r) => (r.id === rid ? { ...r, on: !r.on } : r)),
      })),

    addRequirement: (pid, text) => {
      const clean = text.trim();
      if (!clean) return;
      patch(pid, (p) => ({
        ...p,
        requirements: [...p.requirements, { id: uid('req'), text: clean, on: true }],
      }));
    },

    setDesign: (pid, change, rerun = false) => {
      patch(pid, (p) => ({ ...p, design: { ...p.design, ...change } }));
      if (rerun) {
        const p = find(pid);
        if (!p) return;
        patch(pid, (q) => ({
          ...q,
          statuses: setStatuses(q, { design: 'in_progress', ...staleAfter(q, 'design') }),
        }));
        play(pid, 'design', 'redraw', 2, 380, 0, () => finish(pid, 'design'));
      }
    },

    setAutopilot: (pid, on) => {
      set((s) => ({ autopilot: { ...s.autopilot, [pid]: on } }));
      if (on) maybeAuto(pid);
      else stop(autoKey(pid));
    },

    send: (pid, text) => {
      const clean = text.trim();
      const p = find(pid);
      if (!clean || !p) return;
      say(pid, { id: uid('m'), role: 'user', text: clean, at: Date.now() });
      set((s) => ({ typing: { ...s.typing, [pid]: true } }));
      later(`${pid}:chat`, 1100, () => {
        const latest = find(pid);
        if (latest) {
          // A look asked for while the design is waiting on the user is applied, not just described.
          const look = lookAsked(clean);
          const canApply =
            look !== null &&
            latest.active === 'design' &&
            (latest.statuses.design === 'awaiting_user' || latest.statuses.design === 'complete');
          if (canApply) get().setDesign(pid, look, true);
          say(pid, agent(reply(clean, latest, canApply ? look : null)));
        }
        set((s) => ({ typing: { ...s.typing, [pid]: false } }));
      });
    },

    resumeAll: () => {
      for (const p of get().projects) {
        for (const stage of STAGE_ORDER) {
          if (p.statuses[stage] !== 'in_progress' || timers.has(runKey(p.id, stage))) continue;
          const sim = p.sim.test;
          if (stage === 'test' && sim?.phase === 'repair') continue; // waiting on you
          if (stage === 'test' && (sim?.phase === 'rerun' || sim?.phase === 'thinking')) {
            set((s) => ({
              projects: s.projects.map((q) =>
                q.id === p.id ? { ...q, sim: { ...q.sim, test: { ...sim, phase: 'repair' } } } : q,
              ),
            }));
            continue;
          }
          run(p.id, stage);
        }
        maybeAuto(p.id);
      }
    },

    stopAll: () => {
      for (const key of [...timers.keys()]) stop(key);
      set((s) => ({ typing: Object.fromEntries(Object.keys(s.typing).map((k) => [k, false])) }));
    },

    reset: () => {
      get().stopAll();
      set({ projects: seedProjects(), autopilot: {}, typing: {} });
      get().resumeAll();
    },
  };
});

/** The repair diff the current round proposes. */
export function diffFor(p: DemoProject): ReturnType<typeof REPAIR_DIFFS>[number] {
  const diffs = REPAIR_DIFFS(p.model);
  const round = p.sim.test?.round ?? 1;
  return diffs[(round - 1) % diffs.length];
}
