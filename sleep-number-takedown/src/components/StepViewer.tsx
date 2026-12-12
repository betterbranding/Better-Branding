import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight, RotateCcw, Pause, Play, AlertTriangle } from 'lucide-react';
import { Step, LEVELS, PHASES } from '../data';
import { BedScene } from '../scene/bedScene';
import { build3DSteps } from '../scene/steps3d';

export interface ViewerItem {
  step: Step;
  phase: string;
}

interface Props {
  items: ViewerItem[];
  index: number;
  setIndex: (i: number) => void;
  done: Record<string, boolean>;
  onToggle: (id: string) => void;
  onClose: () => void;
}

export const StepViewer: React.FC<Props> = ({ items, index, setIndex, done, onToggle, onClose }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<BedScene | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(true);
  const steps3d = useMemo(() => build3DSteps(PHASES.flatMap((p) => p.steps.map((s) => s.id))), []);
  const item = items[Math.min(index, items.length - 1)];

  useEffect(() => {
    if (!stageRef.current || !overlayRef.current) return;
    try {
      sceneRef.current = new BedScene(stageRef.current, overlayRef.current);
    } catch (e) {
      setError(e instanceof Error ? e.message : '3D view unavailable');
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      sceneRef.current?.dispose();
      sceneRef.current = null;
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const s3 = item && steps3d[item.step.id];
    if (sceneRef.current && s3) {
      sceneRef.current.setStep(s3);
      sceneRef.current.playing = true;
      setPlaying(true);
    }
  }, [item, steps3d]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex(Math.min(items.length - 1, index + 1));
      if (e.key === 'ArrowLeft') setIndex(Math.max(0, index - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, items.length, onClose, setIndex]);

  if (!item) return null;
  const s = item.step;
  const isDone = !!done[s.id];

  const togglePlay = () => {
    const sc = sceneRef.current;
    if (!sc) return;
    sc.playing = !sc.playing;
    setPlaying(sc.playing);
  };

  return (
    <div className="ap-modal-bg" onClick={onClose}>
      <div className="ap-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '22px 24px 16px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="ap-eyebrow" style={{ fontSize: 12 }}>
              {item.phase} · Step {index + 1} of {items.length}
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginTop: 6 }}>
              {s.warn && <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 4, color: 'var(--accent)' }} />}
              <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.2 }}>{s.text}</div>
            </div>
          </div>
          <button className="ap-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="ap-stage" ref={stageRef}>
          <div ref={overlayRef} className="ap-3d-overlay" />
          {error && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }} className="ap-small ap-muted">
              {error}
            </div>
          )}
          <div className="ap-stage-controls">
            <button className="ap-icon-btn ap-glass" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <button
              className="ap-icon-btn ap-glass"
              onClick={() => {
                sceneRef.current?.replay();
                setPlaying(true);
              }}
              aria-label="Replay"
            >
              <RotateCcw size={16} />
            </button>
          </div>
          <div className="ap-stage-hint">Drag to rotate</div>
        </div>

        <div style={{ padding: '18px 24px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <span className={`ap-tag ap-tag-${s.level}`} style={{ marginTop: 1 }}>
              {LEVELS[s.level].short}
            </span>
            <span className="ap-small ap-muted" style={{ fontSize: 14 }}>
              {s.why || LEVELS[s.level].desc}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="ap-btn ap-btn-light" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0}>
              <ChevronLeft size={16} /> Prev
            </button>
            <label className="ap-btn ap-btn-light" style={{ flex: 1, justifyContent: 'center', cursor: 'pointer' }}>
              <input type="checkbox" className="ap-check" style={{ width: 18, height: 18, marginTop: 0 }} checked={isDone} onChange={() => onToggle(s.id)} />
              {isDone ? 'Done' : 'Mark done'}
            </label>
            <button
              className="ap-btn ap-btn-dark"
              onClick={() => (index < items.length - 1 ? setIndex(index + 1) : onClose())}
            >
              {index < items.length - 1 ? (
                <>
                  Next <ChevronRight size={16} />
                </>
              ) : (
                'Finish'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
