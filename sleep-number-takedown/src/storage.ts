// Storage adapter: uses Tasklet's database inside Tasklet, localStorage elsewhere (e.g. Vercel).
const KEY = 'sn_checks_v1';
const tk = (typeof window !== 'undefined' ? (window as any).tasklet : undefined) as
  | { sqlQuery: (q: string) => Promise<Record<string, unknown>[]>; sqlExec: (q: string) => Promise<unknown> }
  | undefined;
const esc = (s: string) => s.replace(/'/g, "''");

const readLocal = (): Record<string, boolean> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
};

export async function loadChecks(): Promise<Record<string, boolean>> {
  if (tk) {
    await tk.sqlExec('CREATE TABLE IF NOT EXISTS sn_checks (id TEXT PRIMARY KEY, done INTEGER NOT NULL)');
    const rows = await tk.sqlQuery('SELECT id, done FROM sn_checks');
    const map: Record<string, boolean> = {};
    rows.forEach((r) => (map[String(r['id'])] = Number(r['done']) === 1));
    return map;
  }
  return readLocal();
}

export async function saveCheck(id: string, done: boolean): Promise<void> {
  if (tk) {
    await tk.sqlExec(
      `INSERT INTO sn_checks (id, done) VALUES ('${esc(id)}', ${done ? 1 : 0}) ON CONFLICT(id) DO UPDATE SET done = excluded.done`,
    );
    return;
  }
  const m = readLocal();
  m[id] = done;
  localStorage.setItem(KEY, JSON.stringify(m));
}

export async function clearChecks(): Promise<void> {
  if (tk) {
    await tk.sqlExec('DELETE FROM sn_checks');
    return;
  }
  localStorage.removeItem(KEY);
}
