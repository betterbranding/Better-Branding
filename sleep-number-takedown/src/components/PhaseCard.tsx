import React, { useState } from 'react';
import { ChevronDown, AlertTriangle, Check, Box } from 'lucide-react';
import { Phase, Step, LEVELS } from '../data';

interface Props {
  index: number;
  phase: Phase;
  steps: Step[];
  done: Record<string, boolean>;
  onToggle: (id: string) => void;
  onView: (id: string) => void;
}

export const PhaseCard: React.FC<Props> = ({ index, phase, steps, done, onToggle, onView }) => {
  const count = steps.filter((s) => done[s.id]).length;
  const complete = steps.length > 0 && count === steps.length;
  const [open, setOpen] = useState(true);
  if (steps.length === 0) return null;
  return (
    <div className="ap-panel-tight">
      <button className="ap-phase-head" onClick={() => setOpen(!open)}>
        <span className={`ap-num ${complete ? 'done' : ''}`}>{complete ? <Check size={16} strokeWidth={3} /> : index + 1}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.02em' }}>{phase.title}</div>
          <div className="ap-small ap-muted">{phase.subtitle}</div>
        </div>
        <span className="ap-small ap-muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {count} of {steps.length}
        </span>
        <ChevronDown
          size={18}
          style={{ color: 'var(--ink-3)', transition: 'transform .2s', transform: open ? 'rotate(0deg)' : 'rotate(-90deg)' }}
        />
      </button>
      {open && (
        <div className="ap-steps">
          {steps.map((s, i) => (
            <React.Fragment key={s.id}>
              {i > 0 && <div className="ap-divider" />}
              <label className="ap-step">
                <input type="checkbox" className="ap-check" checked={!!done[s.id]} onChange={() => onToggle(s.id)} />
                <div style={{ flex: 1, minWidth: 0, opacity: done[s.id] ? 0.4 : 1, transition: 'opacity .2s' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    {s.warn && <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 3 }} />}
                    <span
                      className="ap-body"
                      style={{ flex: 1, fontWeight: 500, textDecoration: done[s.id] ? 'line-through' : 'none' }}
                    >
                      {s.text}
                    </span>
                    <span className={`ap-tag ap-tag-${s.level}`} style={{ marginTop: 1 }}>
                      {LEVELS[s.level].short}
                    </span>
                  </div>
                  {s.why && !done[s.id] && (
                    <div className="ap-small ap-muted" style={{ marginTop: 4, paddingLeft: s.warn ? 23 : 0 }}>
                      {s.why}
                    </div>
                  )}
                  <button
                    className="ap-3d-btn"
                    style={{ marginLeft: s.warn ? 23 : 0 }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onView(s.id);
                    }}
                  >
                    <Box size={12} /> View in 3D
                  </button>
                </div>
              </label>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};
