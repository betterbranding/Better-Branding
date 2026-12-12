import React, { useEffect, useState } from 'react';
import "./base.css";
import "./styles.css";
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, Box } from 'lucide-react';
import { BED, PHASES, VIDEOS, GUIDE_LINKS, LEVELS, VERDICT, Level } from './data';
import { VideoCard } from './components/VideoCard';
import { PhaseCard } from './components/PhaseCard';
import { StepViewer, ViewerItem } from './components/StepViewer';
import { loadChecks, saveCheck, clearChecks } from './storage';

type View = 'must' | 'smart' | 'all';
const VIEW_LEVELS: Record<View, Level[]> = {
  must: ['must'],
  smart: ['must', 'smart'],
  all: ['must', 'smart', 'skip'],
};
const VIEW_LABELS: Record<View, string> = { must: 'Must-do', smart: '+ Smart', all: 'Everything' };

function App() {
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [view, setView] = useState<View>('must');
  const [viewer, setViewer] = useState<number | null>(null);

  useEffect(() => {
    loadChecks()
      .then(setDone)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const visible = (steps: typeof PHASES[number]['steps']) => steps.filter((s) => VIEW_LEVELS[view].includes(s.level));
  const all = PHASES.flatMap((p) => visible(p.steps));
  const completed = all.filter((s) => done[s.id]).length;
  const pct = all.length ? Math.round((completed / all.length) * 100) : 0;
  const items: ViewerItem[] = PHASES.flatMap((p) => visible(p.steps).map((step) => ({ step, phase: p.title })));
  const openViewer = (id: string) => {
    const i = items.findIndex((it) => it.step.id === id);
    if (i >= 0) setViewer(i);
  };

  const toggle = (id: string) => {
    const next = !done[id];
    setDone((d) => ({ ...d, [id]: next }));
    saveCheck(id, next).catch((err) => {
      setDone((d) => ({ ...d, [id]: !next }));
      console.error('Failed to save step:', err);
    });
  };

  const reset = () => {
    const prev = done;
    setDone({});
    clearChecks().catch((err) => {
      setDone(prev);
      console.error('Failed to reset:', err);
    });
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div className="ap-spinner" />
      </div>
    );
  }

  return (
    <div className="ap-wrap">
      <header style={{ marginBottom: 8 }}>
        <div className="ap-eyebrow">Solomon Moving Guide</div>
        <h1 className="ap-title">Sleep Number takedown.</h1>
        <p className="ap-sub">
          {BED.model}. {BED.size}. {BED.base}.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
          {BED.notes.map((n) => (
            <span key={n} className="ap-chip">
              {n}
            </span>
          ))}
        </div>
      </header>

      <section className="ap-panel" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div className="ap-stat" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {pct}%
            </div>
            <div className="ap-small ap-muted" style={{ marginTop: 6 }}>
              {completed} of {all.length} steps complete
            </div>
          </div>
          <button className="ap-btn ap-btn-dark" onClick={reset} disabled={completed === 0}>
            Reset
          </button>
        </div>
        <div className="ap-track">
          <div className="ap-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="ap-seg">
          {(Object.keys(VIEW_LABELS) as View[]).map((v) => (
            <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>
              {VIEW_LABELS[v]}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {VIEW_LEVELS[view].map((l) => (
            <div key={l} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <span className={`ap-tag ap-tag-${l}`} style={{ marginTop: 1, minWidth: 64, justifyContent: 'center' }}>
                {LEVELS[l].short}
              </span>
              <span className="ap-small ap-muted">{LEVELS[l].desc}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="ap-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="ap-h2">{VERDICT.headline}.</div>
        <p className="ap-body">{VERDICT.body}</p>
        <ul style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 18, listStyle: 'disc' }}>
          {VERDICT.points.map((p) => (
            <li key={p} className="ap-small ap-muted">
              {p}
            </li>
          ))}
        </ul>
      </section>

      <VideoCard videos={VIDEOS} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 12 }}>
        <div className="ap-h2" style={{ fontSize: 28 }}>
          The steps.
        </div>
        <button className="ap-btn ap-btn-dark" onClick={() => setViewer(0)} disabled={items.length === 0}>
          <Box size={15} /> Walk through in 3D
        </button>
      </div>

      {PHASES.map((phase, i) => (
        <PhaseCard key={phase.id} index={i} phase={phase} steps={visible(phase.steps)} done={done} onToggle={toggle} onView={openViewer} />
      ))}

      <footer style={{ borderTop: '1px solid var(--line)', paddingTop: 20, marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: '8px 20px' }}>
        {GUIDE_LINKS.map((g) => (
          <a key={g.url} className="ap-link" style={{ fontSize: 13, color: 'var(--ink-2)' }} href={g.url} target="_blank" rel="noreferrer">
            {g.label} <ArrowUpRight size={12} />
          </a>
        ))}
      </footer>

      {viewer !== null && items.length > 0 && (
        <StepViewer items={items} index={viewer} setIndex={setViewer} done={done} onToggle={toggle} onClose={() => setViewer(null)} />
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
