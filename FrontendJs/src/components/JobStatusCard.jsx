import { RotateCcw, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { STUDIO_EASE, tactileTap } from '../motion/presets.js';

const STATUS_LABELS = {
  queued: 'Queued',
  downloading: 'Downloading',
  transcribing: 'Transcribing',
  analyzing: 'Finding Highlights',
  rendering: 'Rendering 9:16',
  completed: 'Completed',
  failed: 'Failed'
};

export function JobStatusCard({ video, onRetry, onDelete }) {
  const statusClass =
    video.status === 'completed'
      ? 'status-completed'
      : video.status === 'failed'
        ? 'status-failed'
        : 'status-active';

  const progress = Math.min(100, Math.max(0, video.progress || 0));

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className={`status-badge ${statusClass}`}>
              {STATUS_LABELS[video.status] || video.status}
            </span>
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {video.targetQuality} · {video.targetClipDurationSec}s · {progress}%
            </span>
          </div>

          <h3 style={{ fontSize: '1.1rem', marginTop: 10, wordBreak: 'break-word' }}>
            {video.title || video.youtubeUrl}
          </h3>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {video.status === 'failed' && (
            <motion.button
              type="button"
              className="btn btn-ghost"
              onClick={() => onRetry(video._id)}
              {...tactileTap}
            >
              <RotateCcw size={15} />
              <span>Retry</span>
            </motion.button>
          )}
          <motion.button
            type="button"
            className="btn btn-danger-ghost"
            onClick={() => onDelete(video._id)}
            aria-label="Delete video job"
            {...tactileTap}
          >
            <Trash2 size={15} />
          </motion.button>
        </div>
      </div>

      {/* Animated progress bar */}
      <div className="progress-track" aria-label={`Progress ${progress}%`}>
        <motion.div
          className="progress-fill"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.45, ease: STUDIO_EASE }}
        />
      </div>

      {video.status === 'failed' && video.errorMessage && (
        <div className="alert-error" style={{ marginTop: 12 }}>
          {video.errorMessage}
        </div>
      )}
    </div>
  );
}
