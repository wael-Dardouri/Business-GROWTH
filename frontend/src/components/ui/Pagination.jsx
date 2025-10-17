import React, { useMemo } from 'react';

export default function Pagination({ page = 1, pages = 1, onChange }) {
  const items = useMemo(() => {
    if (pages <= 1) return [];

    const output = [];
    const maxNumbers = 5;
    const start = Math.max(1, page - Math.floor(maxNumbers / 2));
    const end = Math.min(pages, start + maxNumbers - 1);

    for (let current = start; current <= end; current += 1) {
      output.push({
        label: String(current),
        value: current,
        active: current === page,
      });
    }

    return output;
  }, [page, pages]);

  if (pages <= 1) return null;

  const goTo = (next) => {
    if (typeof onChange !== 'function') return;
    if (next < 1 || next > pages || next === page) return;
    onChange(next);
  };

  return (
    <nav aria-label="Pagination">
      <ul className="pagination mb-0">
        <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
          <button type="button" className="page-link" onClick={() => goTo(page - 1)}>
            Prec
          </button>
        </li>

        {items.map((item) => (
          <li key={item.value} className={`page-item ${item.active ? 'active' : ''}`}>
            <button type="button" className="page-link" onClick={() => goTo(item.value)}>
              {item.label}
            </button>
          </li>
        ))}

        <li className={`page-item ${page === pages ? 'disabled' : ''}`}>
          <button type="button" className="page-link" onClick={() => goTo(page + 1)}>
            Suiv
          </button>
        </li>
      </ul>
    </nav>
  );
}
