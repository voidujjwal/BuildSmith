import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { routes } from '../../app/router';
import { useAuthStore } from '../../lib/stores/authStore';
import { useDemoStore } from './demoStore';
import { TOUR_KEY } from './tourSteps';

const lastReply = (pid: string): string | undefined =>
  useDemoStore
    .getState()
    .projects.find((p) => p.id === pid)
    ?.messages.at(-1)?.text;

const project = (pid: string) => useDemoStore.getState().projects.find((p) => p.id === pid)!;

describe('demo route', () => {
  const fetchSpy = vi.fn<(input: RequestInfo | URL) => Promise<Response>>(() =>
    Promise.resolve(
      new Response(JSON.stringify({ status: 'ok', env: 'test', version: '0' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  );

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchSpy);
    localStorage.clear();
    useAuthStore.getState().clear();
  });

  afterEach(() => {
    useDemoStore.getState().stopAll();
    vi.unstubAllGlobals();
    fetchSpy.mockClear();
  });

  it('opens without signing in and never calls the projects API', async () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/demo'] });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    // Lazy route: wait on the chunk, not the DOM (see router.test.tsx).
    expect(
      await screen.findByText('Live demo', undefined, { timeout: 15_000 }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/demo');
    expect(screen.queryByText('Sign in to your account')).not.toBeInTheDocument();
    expect(fetchSpy.mock.calls.some(([url]) => String(url).includes('/projects'))).toBe(false);
  });

  async function openDemo(): Promise<ReturnType<typeof createMemoryRouter>> {
    const router = createMemoryRouter(routes, { initialEntries: ['/demo'] });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );
    await screen.findByText('Live demo', undefined, { timeout: 15_000 });
    return router;
  }

  it('starts a guided tour on the first visit only', async () => {
    await openDemo();
    expect(
      await screen.findByRole('dialog', { name: 'Welcome to the BuildSmith demo' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Skip tour' }));
    expect(localStorage.getItem(TOUR_KEY)).toBe('done');
  });

  it('does not start the tour again once it has been seen', async () => {
    localStorage.setItem(TOUR_KEY, 'done');
    await openDemo();
    expect(
      screen.queryByRole('dialog', { name: 'Welcome to the BuildSmith demo' }),
    ).not.toBeInTheDocument();
  });

  it('explains that a custom project is demo-only before creating anything', async () => {
    localStorage.setItem(TOUR_KEY, 'done');
    useDemoStore.getState().reset();
    const before = useDemoStore.getState().projects.length;
    await openDemo();
    fireEvent.change(screen.getByLabelText('Name a new app'), { target: { value: 'Pet tracker' } });
    fireEvent.click(screen.getByTestId('demo-create'));
    const dialog = await screen.findByRole('dialog', { name: 'This is only a demo' });
    expect(within(dialog).getByRole('link', { name: /Create a free account/ })).toHaveAttribute(
      'href',
      '/register',
    );
    expect(useDemoStore.getState().projects.length).toBe(before);
  });
});

describe('demo store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useDemoStore.getState().reset();
  });

  afterEach(() => {
    useDemoStore.getState().stopAll();
    vi.useRealTimers();
  });

  it('approving a stage completes it and starts the next one', () => {
    expect(project('habit-journal').statuses.requirements).toBe('awaiting_user');
    useDemoStore.getState().approve('habit-journal', 'requirements');
    const p = project('habit-journal');
    expect(p.statuses.requirements).toBe('complete');
    expect(p.statuses.design).toBe('in_progress');
    expect(p.active).toBe('design');
  });

  it('answers a live-check failure question on Validate, not the old test failure', () => {
    useDemoStore.getState().send('todo-app', 'What happens if one fails?');
    vi.advanceTimersByTime(1200);
    expect(lastReply('todo-app')).toMatch(/comes back to you/);
  });

  it('gives each suggestion chip its own answer', () => {
    const asked: Array<[string, RegExp]> = [
      ['What do the live checks test?', /Playwright opens/],
      ['Can the agent edit my tests?', /Test files are locked/],
      ['Can I use my Figma file?', /Figma link/],
    ];
    for (const [question, answer] of asked) {
      useDemoStore.getState().send('todo-app', question);
      vi.advanceTimersByTime(1200);
      expect(lastReply('todo-app')).toMatch(answer);
    }
  });

  it('applies "make it darker" to a design that is waiting for review', () => {
    expect(project('booking-portal').design.dark).toBe(false);
    useDemoStore.getState().send('booking-portal', 'Make it darker');
    vi.advanceTimersByTime(1200);
    expect(project('booking-portal').design.dark).toBe(true);
    expect(project('booking-portal').statuses.design).toBe('in_progress');
    expect(lastReply('booking-portal')).toMatch(/dark mode/);
  });
});
