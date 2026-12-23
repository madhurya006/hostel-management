import feather from 'feather-icons';
import { useMemo, useState, type ReactNode } from 'react';

/**
 * Feather icon, rendered as the same inline <svg class="feather feather-NAME ..."> that feather.replace()
 * produced in the PHP pages (React can't let feather swap its <i> tags, so we render the SVG ourselves).
 */
export function Feather({ name, className = '' }: { name: string; className?: string }) {
  const icon = feather.icons[name as keyof typeof feather.icons];
  if (!icon) return null;
  return <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: icon.toSvg({ class: className }) }} />;
}

/** The grey breadcrumb bar with the page title, as in every PHP page. */
export function PageTitle({ title, children }: { title?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-breadcrumb">
      <div className="row">
        <div className="col-7 align-self-center">
          {title && <h4 className="page-title text-truncate text-dark font-weight-medium mb-1">{title}</h4>}
          {children}
          <div className="d-flex align-items-center" />
        </div>
      </div>
    </div>
  );
}

/** "Good Morning, Name!" in India time, same rules as includes/greetings.php and greetings-a.php. */
export function Greeting({ name, admin }: { name: string; admin?: boolean }) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
  let text = 'Welcome';
  if (hour <= 11) text = 'Good Morning,';
  else if (hour <= 17) text = 'Good Afternoon,';
  else if (admin) text = hour <= 21 ? 'Good Evening,' : 'Good Night,';
  else text = 'Good Evening,';
  return <h3 className="page-title text-truncate text-dark font-weight-medium mb-1">{text} {name}! </h3>;
}

/** One form field in its own card, like the PHP forms (col-sm-12 col-md-6 col-lg-4 > card > h4.card-title). */
export function FieldCard({ title, children, col = 'col-sm-12 col-md-6 col-lg-4', group = 'form-group', error }: {
  title: ReactNode; children: ReactNode; col?: string; group?: string; error?: string;
}) {
  return (
    <div className={col}>
      <div className="card">
        <div className="card-body">
          <h4 className="card-title">{title}</h4>
          <div className={group}>
            {children}
            {error && <span style={{ fontSize: 12, color: 'red' }}>{error}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Dismissible info alert, same markup as the PHP "Info -" messages. */
export function Notice({ kind = 'secondary', label = 'Info - ', children, onClose }: { kind?: 'secondary' | 'primary' | 'danger' | 'success'; label?: string; children: ReactNode; onClose?: () => void }) {
  return (
    <div className={`alert alert-${kind} alert-dismissible bg-${kind} text-white border-0 fade show`} role="alert">
      {onClose && <button type="button" className="close" aria-label="Close" onClick={onClose}><span aria-hidden="true">&times;</span></button>}
      <strong>{label}</strong> {children}
    </div>
  );
}

export function Preloader() {
  return (
    <div className="preloader">
      <div className="lds-ripple"><div className="lds-pos" /><div className="lds-pos" /></div>
    </div>
  );
}

export function Loading() { return <p className="text-muted">Loading...</p>; }

/** Formats like the MySQL timestamps the PHP pages printed: 2024-03-01 10:22:05 */
export const ts = (d: string | null | undefined) => (d ? d.replace('T', ' ').slice(0, 19) : '');

export interface Row { key: string | number; cells: ReactNode[]; sort?: (string | number)[] }

/**
 * Same look and behaviour as the jQuery DataTables ($('#zero_config').DataTable()) used in the PHP admin pages:
 * "Show N entries", "Search:", sortable headers, "Showing x to y of z entries" and numbered pages.
 */
export function DataTable({ headers, rows, className = 'table table-striped table-hover table-bordered no-wrap', dark = true }: {
  headers: string[]; rows: Row[]; className?: string; dark?: boolean;
}) {
  const [len, setLen] = useState(10);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<{ col: number; dir: 'asc' | 'desc' }>({ col: 0, dir: 'asc' });

  const textOf = (r: Row) => r.cells.map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : '')).join(' ').toLowerCase();
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle ? rows.filter((r) => textOf(r).includes(needle)) : [...rows];
    const val = (r: Row) => {
      const v = r.sort?.[sort.col] ?? r.cells[sort.col];
      return typeof v === 'number' ? v : typeof v === 'string' ? v.toLowerCase() : '';
    };
    list.sort((a, b) => {
      const x = val(a), y = val(b);
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
      return sort.dir === 'asc' ? c : -c;
    });
    return list;
  }, [rows, q, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / len));
  const p = Math.min(page, pages - 1);
  const shown = filtered.slice(p * len, p * len + len);
  const from = filtered.length ? p * len + 1 : 0;
  const to = p * len + shown.length;

  const clickHead = (i: number) => {
    if (!headers[i] || headers[i] === 'Actions') return;
    setSort((s) => (s.col === i ? { col: i, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { col: i, dir: 'asc' }));
  };

  return (
    <div className="dataTables_wrapper dt-bootstrap4">
      <div className="row">
        <div className="col-sm-12 col-md-6">
          <div className="dataTables_length">
            <label>Show{' '}
              <select className="custom-select custom-select-sm form-control form-control-sm" value={len}
                onChange={(e) => { setLen(Number(e.target.value)); setPage(0); }}>
                {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>{' '}entries
            </label>
          </div>
        </div>
        <div className="col-sm-12 col-md-6">
          <div className="dataTables_filter">
            <label>Search:<input type="search" className="form-control form-control-sm" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} /></label>
          </div>
        </div>
      </div>
      <div className="row">
        <div className="col-sm-12">
          <table className={`${className} dataTable`}>
            <thead className={dark ? 'thead-dark' : undefined}>
              <tr>
                {headers.map((h, i) => {
                  const sortable = Boolean(h) && h !== 'Actions';
                  const cls = !sortable ? 'sorting_disabled' : sort.col === i ? `sorting_${sort.dir}` : 'sorting';
                  return <th key={i} scope="col" className={cls} onClick={() => clickHead(i)}>{h}</th>;
                })}
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 ? (
                <tr className="odd"><td colSpan={headers.length} className="dataTables_empty" valign="top">{q ? 'No matching records found' : 'No data available in table'}</td></tr>
              ) : shown.map((r) => <tr key={r.key}>{r.cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </div>
      <div className="row">
        <div className="col-sm-12 col-md-5">
          <div className="dataTables_info" role="status">
            Showing {from} to {to} of {filtered.length} entries{q && rows.length !== filtered.length ? ` (filtered from ${rows.length} total entries)` : ''}
          </div>
        </div>
        <div className="col-sm-12 col-md-7">
          <div className="dataTables_paginate paging_simple_numbers">
            <ul className="pagination">
              <li className={`paginate_button page-item previous ${p === 0 ? 'disabled' : ''}`}>
                <a href="#" className="page-link" onClick={(e) => { e.preventDefault(); if (p > 0) setPage(p - 1); }}>Previous</a>
              </li>
              {Array.from({ length: pages }, (_, i) => (
                <li key={i} className={`paginate_button page-item ${i === p ? 'active' : ''}`}>
                  <a href="#" className="page-link" onClick={(e) => { e.preventDefault(); setPage(i); }}>{i + 1}</a>
                </li>
              ))}
              <li className={`paginate_button page-item next ${p >= pages - 1 ? 'disabled' : ''}`}>
                <a href="#" className="page-link" onClick={(e) => { e.preventDefault(); if (p < pages - 1) setPage(p + 1); }}>Next</a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
