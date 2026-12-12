import React, { useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { Video } from '../data';

interface Props {
  videos: Video[];
}

export const VideoCard: React.FC<Props> = ({ videos }) => {
  const [idx, setIdx] = useState(0);
  const v = videos[Math.min(idx, videos.length - 1)];
  return (
    <div className="ap-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="ap-h2">Watch how it’s done.</div>
      <div className="ap-pills">
        {videos.map((vid, i) => (
          <button key={vid.id} className={`ap-pill ${i === idx ? 'on' : ''}`} onClick={() => setIdx(i)}>
            <Play size={12} fill="currentColor" /> {vid.title}
          </button>
        ))}
      </div>
      <div className="ap-video">
        <iframe
          key={v.id}
          style={{ width: "100%", height: "100%", border: 0 }}
          src={`https://www.youtube-nocookie.com/embed/${v.id}?rel=0`}
          title={v.title}
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
      <a className="ap-link" href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer">
        Open on YouTube <ArrowUpRight size={14} />
      </a>
    </div>
  );
};
