import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import DocsPage from './DocsPage';
import { DOC_SECTIONS, LIMIT_GROUPS } from './docsContent';

function renderDocs() {
  return render(
    <MemoryRouter initialEntries={['/docs']}>
      <DocsPage />
    </MemoryRouter>,
  );
}

describe('DocsPage', () => {
  it('leads with the invite-only notice and links to the open demo', () => {
    renderDocs();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Know the limits before you build.',
    );
    expect(screen.getByText('Invite only, for now')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Try the live demo/ })[0]).toHaveAttribute(
      'href',
      '/demo',
    );
  });

  it('renders every section listed in the contents', () => {
    renderDocs();
    for (const section of DOC_SECTIONS) {
      expect(document.getElementById(section.id)).not.toBeNull();
    }
    const contents = screen.getByRole('navigation', { name: 'On this page' });
    expect(within(contents).getAllByRole('link')).toHaveLength(DOC_SECTIONS.length);
  });

  it('shows every limit with its final value for screen readers', () => {
    renderDocs();
    const limits = document.getElementById('limits')!;
    for (const group of LIMIT_GROUPS) {
      for (const limit of group.limits) {
        expect(within(limits).getAllByText(limit.label).length).toBeGreaterThan(0);
      }
    }
    expect(within(limits).getAllByText('350').length).toBeGreaterThan(0);
  });

  it('opens one FAQ answer at a time', () => {
    renderDocs();
    const first = screen.getByRole('button', { name: 'Why is BuildSmith invite only?' });
    const second = screen.getByRole('button', { name: 'How do I get an invite?' });
    expect(first).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(second);
    expect(second).toHaveAttribute('aria-expanded', 'true');
    expect(first).toHaveAttribute('aria-expanded', 'false');
  });
});
