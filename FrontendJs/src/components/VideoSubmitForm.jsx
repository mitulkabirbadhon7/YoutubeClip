import { useState } from 'react';
import { Scissors } from 'lucide-react';
import { motion } from 'motion/react';
import { tactileTap } from '../motion/presets.js';

export function VideoSubmitForm({ onSubmit, submitting }) {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [targetClipDurationSec, setTargetClipDurationSec] = useState(30);
  const [targetQuality, setTargetQuality] = useState('720p');
  const [requestedClipCount, setRequestedClipCount] = useState(3);
  const [subtitlePreset, setSubtitlePreset] = useState('default');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!youtubeUrl.trim()) {
      setError('Please paste a YouTube video URL.');
      return;
    }

    try {
      await onSubmit({
        youtubeUrl: youtubeUrl.trim(),
        targetClipDurationSec: Number(targetClipDurationSec),
        targetQuality,
        requestedClipCount: Number(requestedClipCount),
        subtitlePreset
      });
      setYoutubeUrl('');
    } catch (err) {
      const detail = err.errors?.[0]?.message;
      setError(detail || err.message || 'Failed to queue video');
    }
  };

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: '1.15rem' }}>New Reel Batch</h2>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem', marginTop: 2 }}>
            Paste a YouTube link to extract captioned 9:16 vertical highlights.
          </p>
        </div>
        <motion.button
          type="submit"
          className="btn btn-accent"
          disabled={submitting}
          {...tactileTap}
        >
          <Scissors size={16} />
          <span>{submitting ? 'Queuing...' : 'Generate Reels'}</span>
        </motion.button>
      </div>

      {error && (
        <div className="alert-error" role="alert" style={{ marginTop: 14 }}>
          {error}
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        <label className="field-group">
          <span className="field-label">YouTube URL</span>
          <input
            className="input"
            type="url"
            required
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
          />
        </label>
      </div>

      <div className="form-grid">
        <label className="field-group">
          <span className="field-label">Clip Duration</span>
          <select
            className="select"
            value={targetClipDurationSec}
            onChange={(e) => setTargetClipDurationSec(Number(e.target.value))}
          >
            <option value={15}>15 seconds</option>
            <option value={30}>30 seconds</option>
            <option value={45}>45 seconds</option>
            <option value={60}>60 seconds</option>
            <option value={90}>90 seconds</option>
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">Output Quality</span>
          <select
            className="select"
            value={targetQuality}
            onChange={(e) => setTargetQuality(e.target.value)}
          >
            <option value="480p">480p (Fast)</option>
            <option value="720p">720p (HD)</option>
            <option value="1080p">1080p (Full HD)</option>
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">Reel Count</span>
          <select
            className="select"
            value={requestedClipCount}
            onChange={(e) => setRequestedClipCount(Number(e.target.value))}
          >
            <option value={1}>1 reel</option>
            <option value={2}>2 reels</option>
            <option value={3}>3 reels</option>
            <option value={4}>4 reels</option>
            <option value={5}>5 reels</option>
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">Caption Style</span>
          <select
            className="select"
            value={subtitlePreset}
            onChange={(e) => setSubtitlePreset(e.target.value)}
          >
            <option value="default">Studio White</option>
            <option value="bold">Bold Amber</option>
            <option value="minimal">Minimal Clean</option>
          </select>
        </label>
      </div>
    </form>
  );
}
