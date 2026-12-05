import { AnimatePresence, motion } from 'framer-motion';
import { Bot, MessageSquareText, Rows3, SendHorizontal, Sparkles, X, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { Panel } from '../../components/ui';
import { cn } from '../../lib/cn';
import type { Stage } from '../../lib/types';
import { StageNavigator } from '../workspace/StageNavigator';
import { STAGE_ICONS, STAGE_LABELS, STAGE_ORDER } from '../workspace/stageMeta';
import type { DemoProject } from './demoData';
import { useDemoStore } from './demoStore';
import { CountUp } from './parts';
import { ago, money, useNow } from './util';
import { StagePanel } from './StagePanels';

const SUGGESTIONS: Record<Stage, string[]> = {
  requirements: ['Why approve requirements first?', 'Add a feature'],
  design: ['Make it darker', 'Can I use my Figma file?'],
  build: ['What stack does it use?', 'Where does the code run?'],
  test: ['Why did a test fail?', 'Can the agent edit my tests?'],
  deploy: ['Where is it hosted?', 'What does it cost?'],
  validate: ['What do the live checks test?', 'What happens if one fails?'],
};

/**
 * The demo workspace: the real stage navigator on the left (same component the app uses), the
 * open stage in the middle, the assistant on the right. Autopilot approves each stage for you so
 * the whole run plays out on its own.
 */
export function DemoWorkspace({ project }: { project: DemoProject }): JSX.Element {
  const select = useDemoStore((s) => s.select);
  const start = useDemoStore((s) => s.start);
  const refine = useDemoStore((s) => s.refine);
  const skip = useDemoStore((s) => s.skip);
  const unskip = useDemoStore((s) => s.unskip);
  const autopilot = useDemoStore((s) => s.autopilot[project.id] ?? false);
  const setAutopilot = useDemoStore((s) => s.setAutopilot);
  const [stagesOpen, setStagesOpen] = useState(true);
  const [chatOpen, setChatOpen] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  // While the assistant is tucked away, a dot on its button says it has said something new.
  const [seen, setSeen] = useState(project.messages.length);
  useEffect(() => {
    if (sheetOpen) setSeen(project.messages.length);
  }, [sheetOpen, project.messages.length]);
  const unread = !sheetOpen && project.messages.length > seen;

  const done = STAGE_ORDER.filter((s) => project.statuses[s] === 'complete').length;
  const running = STAGE_ORDER.some((s) => project.statuses[s] === 'in_progress');

  return (
    <div className="flex min-h-full flex-col gap-4 lg:h-full">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-[1.375rem] font-medium tracking-[-0.025em] text-fg">
            {project.name}
          </h1>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-fg-muted">
            <span>
              <CountUp value={done} /> of 6 stages complete
            </span>
            <span aria-hidden>·</span>
            <span>
              <CountUp value={project.spend} format={money} /> of {money(project.budget)} budget
            </span>
            {running ? (
              <>
                <span aria-hidden>·</span>
                <span className="flex items-center gap-1.5 text-brand-text">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand motion-safe:animate-pulse" />
                  running
                </span>
              </>
            ) : null}
          </p>
        </div>
        <div
          data-tour="toolbar"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-edge bg-surface p-1"
        >
          <button
            type="button"
            role="switch"
            aria-checked={autopilot}
            onClick={() => setAutopilot(project.id, !autopilot)}
            title="Approve each stage for me and keep going"
            data-testid="demo-autopilot"
            className={cn(
              'inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs font-medium transition-colors duration-150',
              autopilot
                ? 'bg-brand text-fg-inverted'
                : 'text-fg-muted hover:bg-surface-raised hover:text-fg',
            )}
          >
            <Zap aria-hidden className="h-3.5 w-3.5" strokeWidth={2} />
            Autopilot
            <span
              className={cn(
                'relative h-3.5 w-6 rounded-full transition-colors',
                autopilot ? 'bg-fg-inverted/30' : 'bg-fg/15',
              )}
            >
              <motion.span
                layout
                transition={{ type: 'spring', bounce: 0.3, duration: 0.3 }}
                className={cn(
                  'absolute top-0.5 h-2.5 w-2.5 rounded-full',
                  autopilot ? 'right-0.5 bg-fg-inverted' : 'left-0.5 bg-fg-muted',
                )}
              />
            </span>
          </button>
          <span className="mx-1 hidden h-5 w-px bg-edge sm:block" aria-hidden />
          <ToolToggle
            label="Stages"
            on={stagesOpen}
            onClick={() => setStagesOpen((v) => !v)}
            icon={Rows3}
            className="hidden lg:inline-flex"
          />
          <ToolToggle
            label="Assistant"
            on={chatOpen}
            onClick={() => setChatOpen((v) => !v)}
            icon={MessageSquareText}
            className="hidden 2xl:inline-flex"
          />
          <ToolToggle
            label="Assistant"
            on={sheetOpen}
            onClick={() => setSheetOpen(true)}
            icon={MessageSquareText}
            dot={unread}
            className="2xl:hidden"
          />
        </div>
      </header>

      {/* Below lg the stage rail becomes a strip of six chips. */}
      <nav
        data-tour="stages-mobile"
        aria-label="Stages"
        className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:hidden"
      >
        {STAGE_ORDER.map((stage) => {
          const Icon = STAGE_ICONS[stage];
          const status = project.statuses[stage];
          const active = project.active === stage;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => select(project.id, stage)}
              aria-current={active ? 'step' : undefined}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors',
                active
                  ? 'border-brand/50 bg-brand/10 text-fg'
                  : 'border-edge bg-surface text-fg-muted',
              )}
            >
              <Icon
                aria-hidden
                className={cn(
                  'h-3.5 w-3.5',
                  status === 'complete'
                    ? 'text-success'
                    : status === 'in_progress'
                      ? 'text-brand-text'
                      : status === 'awaiting_user'
                        ? 'text-warning'
                        : '',
                )}
              />
              {STAGE_LABELS[stage]}
            </button>
          );
        })}
      </nav>

      <div
        className={cn(
          'grid min-h-0 flex-1 grid-cols-1 gap-4',
          stagesOpen && 'lg:grid-cols-[15rem_minmax(0,1fr)]',
          stagesOpen && chatOpen && '2xl:grid-cols-[15rem_minmax(0,1fr)_21rem]',
          !stagesOpen && chatOpen && '2xl:grid-cols-[minmax(0,1fr)_21rem]',
        )}
      >
        {stagesOpen ? (
          <aside className="hidden min-h-0 flex-col gap-4 overflow-auto lg:flex">
            <div data-tour="stages">
              <Panel title="Stages">
                <StageNavigator
                  statusByStage={project.statuses}
                  activeStage={project.active}
                  onSelect={(stage) => select(project.id, stage)}
                  onAction={(stage, action) => {
                    if (action === 'skip') skip(project.id, stage);
                    else if (action === 'unskip') unskip(project.id, stage);
                    else if (action === 'refine') refine(project.id, stage);
                    else if (project.statuses[stage] === 'empty') start(project.id, stage);
                    else select(project.id, stage);
                  }}
                />
              </Panel>
            </div>
            <Panel title="Spend">
              <div className="flex items-baseline justify-between text-sm">
                <CountUp
                  value={project.spend}
                  format={money}
                  className="text-lg font-medium text-fg"
                />
                <span className="text-fg-subtle">of {money(project.budget)}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-raised">
                <div
                  className="h-full origin-left rounded-full bg-brand transition-transform duration-700 ease-out"
                  style={{ transform: `scaleX(${Math.min(1, project.spend / project.budget)})` }}
                />
              </div>
              <p className="mt-2 text-xs text-fg-subtle">Every repair loop has a hard spend cap.</p>
            </Panel>
          </aside>
        ) : null}

        <section
          data-tour="panel"
          className="min-h-[28rem] min-w-0 overflow-auto rounded-xl border border-edge bg-surface p-5 lg:min-h-0 lg:p-6"
        >
          <StagePanel project={project} />
        </section>

        {chatOpen ? (
          <section className="hidden min-h-0 flex-col overflow-hidden rounded-xl border border-edge bg-surface 2xl:flex">
            <Chat project={project} />
          </section>
        ) : null}
      </div>

      <AnimatePresence>
        {sheetOpen ? (
          <>
            <motion.div
              key="scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheetOpen(false)}
              className="fixed inset-0 z-40 bg-black/40 2xl:hidden"
            />
            <motion.section
              key="sheet"
              role="dialog"
              aria-label="Assistant"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
              className="fixed inset-y-0 right-0 z-50 flex w-[min(24rem,100vw)] flex-col border-l border-edge bg-surface shadow-2xl 2xl:hidden"
            >
              <Chat project={project} onClose={() => setSheetOpen(false)} />
            </motion.section>
          </>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function ToolToggle({
  label,
  on,
  onClick,
  icon: Icon,
  dot,
  className,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
  icon: typeof Rows3;
  dot?: boolean;
  className?: string;
}): JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors duration-150',
        on
          ? 'bg-brand/10 text-brand-text ring-1 ring-inset ring-brand/30'
          : 'text-fg-muted hover:bg-surface-raised hover:text-fg',
        className,
      )}
    >
      <Icon aria-hidden className="h-3.5 w-3.5" strokeWidth={1.75} />
      {label}
      {dot ? (
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full bg-brand/60 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
          <span className="sr-only">new messages</span>
        </span>
      ) : null}
    </button>
  );
}

function Chat({ project, onClose }: { project: DemoProject; onClose?: () => void }): JSX.Element {
  const send = useDemoStore((s) => s.send);
  const typing = useDemoStore((s) => s.typing[project.id] ?? false);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const now = useNow();

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [project.messages.length, typing]);

  function submit(event: FormEvent): void {
    event.preventDefault();
    send(project.id, text);
    setText('');
  }

  return (
    <>
      <div className="flex items-center gap-2 border-b border-edge px-4 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/15 text-brand-text">
          <Sparkles aria-hidden className="h-3.5 w-3.5" />
        </span>
        <span className="text-sm font-medium text-fg">Assistant</span>
        <span className="rounded-full border border-edge px-2 py-0.5 text-[11px] text-fg-subtle">
          demo replies
        </span>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant"
            className="ml-auto rounded-md p-1.5 text-fg-subtle hover:bg-surface-raised hover:text-fg"
          >
            <X aria-hidden className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div
        ref={listRef}
        className="min-h-0 flex-1 space-y-3 overflow-auto px-4 py-4"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {project.messages.map((m) => {
            const StageIcon = m.stage ? STAGE_ICONS[m.stage] : Bot;
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className={cn('flex gap-2.5', m.role === 'user' && 'flex-row-reverse')}
              >
                {m.role === 'agent' ? (
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-sunken text-fg-subtle">
                    <StageIcon aria-hidden className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                ) : null}
                <div className={cn('max-w-[85%]', m.role === 'user' && 'text-right')}>
                  <p
                    className={cn(
                      'inline-block rounded-2xl px-3 py-2 text-left text-[13px] leading-relaxed',
                      m.role === 'user'
                        ? 'rounded-tr-md bg-brand text-fg-inverted'
                        : 'rounded-tl-md bg-surface-sunken text-fg',
                    )}
                  >
                    {m.text}
                  </p>
                  <p className="mt-1 px-1 text-[11px] text-fg-faint">{ago(m.at, now)}</p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {typing ? (
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-edge bg-surface-sunken text-fg-subtle">
              <Bot aria-hidden className="h-3.5 w-3.5" />
            </span>
            <span
              className="flex gap-1 rounded-2xl rounded-tl-md bg-surface-sunken px-3 py-3"
              aria-label="Assistant is typing"
            >
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="h-1.5 w-1.5 rounded-full bg-fg-subtle"
                  animate={{ y: [0, -3, 0], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </span>
          </div>
        ) : null}
      </div>

      <div className="border-t border-edge p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {SUGGESTIONS[project.active].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => send(project.id, s)}
              className="rounded-full border border-edge px-2.5 py-1 text-xs text-fg-muted transition-colors hover:border-brand/40 hover:text-fg"
            >
              {s}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <label htmlFor={`demo-chat-${project.id}`} className="sr-only">
            Message the assistant
          </label>
          <input
            id={`demo-chat-${project.id}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask about this run"
            className="h-9 min-w-0 flex-1 rounded-lg border border-edge bg-surface-sunken px-3 text-sm text-fg outline-none transition-[border-color,box-shadow] placeholder:text-fg-faint focus:border-brand focus:ring-[3px] focus:ring-brand/20"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Send"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-fg-inverted transition-[background-color,transform] hover:bg-brand-hover active:scale-95 disabled:opacity-40"
          >
            <SendHorizontal aria-hidden className="h-4 w-4" />
          </button>
        </form>
      </div>
    </>
  );
}
