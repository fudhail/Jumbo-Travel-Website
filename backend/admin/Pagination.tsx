import { useState } from 'react';

const PAGE_SIZE = 12;

interface Page<T> {
  items: T[];
  start: number;
  total: number;
  number: number;
  count: number;
  change: (number: number) => void;
}

export function usePagination() {
  const [selection, setSelection] = useState({ key: '', number: 1 });
  return {
    forItems<T,>(items: T[], key: string): Page<T> {
      const count = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
      const number = Math.min(selection.key === key ? selection.number : 1, count);
      const start = (number - 1) * PAGE_SIZE;
      return {
        items: items.slice(start, start + PAGE_SIZE),
        start, total: items.length, number, count,
        change: (next) => setSelection({ key, number: Math.max(1, Math.min(next, count)) }),
      };
    },
  };
}

export function Pagination<T>({ page, disabled }: { page: Page<T>; disabled: boolean }) {
  if (page.count <= 1) return null;
  return <nav className="staff-pagination" aria-label="Content pages">
    <button type="button" className="action-btn" disabled={disabled || page.number === 1}
      onClick={() => page.change(page.number - 1)}>Previous</button>
    <span role="status">{page.start + 1}–{Math.min(page.start + PAGE_SIZE, page.total)} of {page.total} · Page {page.number} of {page.count}</span>
    <button type="button" className="action-btn" disabled={disabled || page.number === page.count}
      onClick={() => page.change(page.number + 1)}>Next</button>
  </nav>;
}
