import { Download, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { staggerItem, tactileTap } from '../motion/presets.js';

export function ClipCard({ clip, onDownload, onDelete }) {
  return (
    <motion.article
      className="clip-card"
      variants={staggerItem}
      whileHover={{ y: -3, boxShadow: '0 8px 24px rgba(20, 20, 22, 0.08)' }}
    >
      <div className="clip-player-wrap">
        <video
          className="clip-video"
          src={clip.videoUrl}
          controls
          preload="metadata"
          playsInline
        />
      </div>

      <div className="clip-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--accent-primary)', fontWeight: 500 }}>
            SCORE {clip.viralScore}/100
          </span>
          <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
            {clip.durationSec}s · {clip.quality}
          </span>
        </div>

        <h4 style={{ fontSize: '0.96rem', lineHeight: 1.3 }}>{clip.title}</h4>

        {clip.summary && (
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-secondary)', flex: 1 }}>
            {clip.summary}
          </p>
        )}

        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
          <motion.button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1, padding: '8px 12px', fontSize: '0.84rem' }}
            onClick={() => onDownload(clip)}
            {...tactileTap}
          >
            <Download size={14} />
            <span>Download</span>
          </motion.button>

          <motion.button
            type="button"
            className="btn btn-danger-ghost"
            style={{ padding: '8px 10px' }}
            aria-label={`Delete ${clip.title}`}
            onClick={() => onDelete(clip._id)}
            {...tactileTap}
          >
            <Trash2 size={14} />
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
