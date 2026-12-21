import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';
import { formatScore, sanitizeBoardId } from './lib/board';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('board helpers', () => {
  it('sanitizes disallowed characters including slashes and dots', () => {
    expect(sanitizeBoardId('my/board.key$123!')).toBe('myboardkey123');
    expect(sanitizeBoardId('bjorn-to-dance_2026')).toBe('bjorn-to-dance_2026');
    expect(sanitizeBoardId(null)).toBe('');
  });

  it('formats numeric scores with thousands separators', () => {
    expect(formatScore(0)).toBe('0');
    expect(formatScore(1234567)).toBe('1,234,567');
  });
});

describe('HomePage & LookupBoardForm', () => {
  it('renders branding, generates a random key, and navigates to the board guide', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /easy to implement/i })).toBeInTheDocument();

    const submitButton = screen.getByRole('button', { name: /lookup or create/i });
    expect(submitButton).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /random key/i }));
    const input = screen.getByRole('textbox', { name: /scoreboard key/i }) as HTMLInputElement;
    expect(input.value.length).toBeGreaterThan(10);
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);
    expect(screen.getByText(/scoreboard api reference/i)).toBeInTheDocument();
  });
});

describe('BoardGuidePage', () => {
  it('shows read and write URLs for the sanitized board key', () => {
    render(
      <MemoryRouter initialEntries={['/highscore/bjorn-to-dance']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /board bjorn-to-dance/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view live scoreboard/i })).toHaveAttribute(
      'href',
      '/highscore/web?id=bjorn-to-dance',
    );
    expect(screen.getByText(/&name=Mario&score=100/)).toBeInTheDocument();
  });
});

describe('LeaderboardViewPage', () => {
  it('handles empty boards gracefully without crashing', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <MemoryRouter initialEntries={['/highscore/web?id=empty-board']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/no scores submitted yet/i)).toBeInTheDocument();
    });
  });

  it('renders the #1 champion banner and ranked table rows', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          { name: 'Mario', score: 9001, rank: 1 },
          { name: 'Luigi', score: 4200, rank: 2 },
          { name: 'Toad', score: 0, rank: 3 },
        ]),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    render(
      <MemoryRouter initialEntries={['/highscore/web?id=example']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Mario')).toBeInTheDocument();
    });

    expect(screen.getByText('9,001')).toBeInTheDocument();
    expect(screen.getByText('Luigi')).toBeInTheDocument();
    expect(screen.getByText('4,200')).toBeInTheDocument();
    expect(screen.getByText('Toad')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('shows a helpful message when ?id is missing', () => {
    render(
      <MemoryRouter initialEntries={['/highscore/web']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByText(/no scoreboard specified/i)).toBeInTheDocument();
  });
});
