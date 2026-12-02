import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { videoApi } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { VideoSubmitForm } from '../components/VideoSubmitForm.jsx';
import { JobStatusCard } from '../components/JobStatusCard.jsx';
import { ClipCard } from '../components/ClipCard.jsx';
import { fadeSlideUp, staggerContainer } from '../motion/presets.js';

const ACTIVE_STATUSES = new Set(['queued', 'downloading', 'transcribing', 'analyzing', 'rendering']);

export function DashboardPage() {
  const { refreshUser } = useAuth();
  const [videos, setVideos] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedDetails, setSelectedDetails] = useState({ video: null, clips: [] });
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadVideos = useCallback(async () => {
    try {
      const data = await videoApi.list({ page: 1, limit: 20 });
      const list = data?.videos || [];
      setVideos(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0]._id);
      }
    } finally {
      setLoadingList(false);
    }
  }, [selectedId]);

  const loadDetails = useCallback(async (videoId) => {
    if (!videoId) {
      setSelectedDetails({ video: null, clips: [] });
      return;
    }
    try {
      const data = await videoApi.getDetails(videoId);
      setSelectedDetails({ video: data.video, clips: data.clips || [] });
    } catch {
      setSelectedDetails({ video: null, clips: [] });
    }
  }, []);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  useEffect(() => {
    loadDetails(selectedId);
  }, [selectedId, loadDetails]);

  // Poll active job status every 3.5s until completed or failed
  useEffect(() => {
    const activeVideo = selectedDetails.video;
    if (!activeVideo || !ACTIVE_STATUSES.has(activeVideo.status)) {
      return undefined;
    }

    const timer = setInterval(async () => {
      try {
        const statusData = await videoApi.getStatus(activeVideo._id);
        setVideos((prev) =>
          prev.map((v) =>
            v._id === activeVideo._id
              ? { ...v, status: statusData.status, progress: statusData.progress, title: statusData.title }
              : v
          )
        );
        if (!ACTIVE_STATUSES.has(statusData.status)) {
          await loadDetails(activeVideo._id);
          await refreshUser();
        } else {
          setSelectedDetails((prev) =>
            prev.video ? { ...prev, video: { ...prev.video, ...statusData } } : prev
          );
        }
      } catch {
        // Ignore transient polling error
      }
    }, 3500);

    return () => clearInterval(timer);
  }, [selectedDetails.video, loadDetails, refreshUser]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      const data = await videoApi.submit(payload);
      const created = data.video;
      setVideos((prev) => [created, ...prev]);
      setSelectedId(created._id);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = async (videoId) => {
    const data = await videoApi.retry(videoId);
    setVideos((prev) => prev.map((v) => (v._id === videoId ? data.video : v)));
    setSelectedDetails((prev) => ({ ...prev, video: data.video }));
  };

  const handleDeleteVideo = async (videoId) => {
    await videoApi.remove(videoId);
    const remaining = videos.filter((v) => v._id !== videoId);
    setVideos(remaining);
    if (selectedId === videoId) {
      setSelectedId(remaining[0]?._id || null);
    }
  };

  const handleDownloadClip = async (clip) => {
    const data = await videoApi.downloadClip(clip.videoId, clip._id);
    const link = document.createElement('a');
    link.href = data.downloadUrl;
    link.download = `${clip.title || 'clip'}.mp4`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDeleteClip = async (clipId) => {
    if (!selectedDetails.video) return;
    await videoApi.deleteClip(selectedDetails.video._id, clipId);
    setSelectedDetails((prev) => ({
      ...prev,
      clips: prev.clips.filter((c) => c._id !== clipId)
    }));
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <motion.div className="hero-header" {...fadeSlideUp}>
          <div className="hero-kicker">Studio Workspace</div>
          <h1 className="hero-title">Long-form YouTube to 9:16 Reels</h1>
          <p className="hero-subtitle">
            Automated speech transcription, AI highlight scoring, and burned-in vertical captions.
          </p>
        </motion.div>

        <VideoSubmitForm onSubmit={handleSubmit} submitting={submitting} />

        <div className="workspace-grid">
          <aside>
            <h2 style={{ fontSize: '0.95rem', marginBottom: 12, color: 'var(--ink-secondary)' }}>
              Recent Jobs ({videos.length})
            </h2>

            {loadingList ? (
              <div className="card">
                <p className="mono" style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                  Loading jobs...
                </p>
              </div>
            ) : videos.length === 0 ? (
              <div className="card">
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                  No videos queued yet. Submit a YouTube link above to start.
                </p>
              </div>
            ) : (
              <div className="job-list">
                {videos.map((v) => (
                  <button
                    key={v._id}
                    type="button"
                    className={`job-item ${selectedId === v._id ? 'active' : ''}`}
                    onClick={() => setSelectedId(v._id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--ink-muted)' }}>
                        {v.status}
                      </span>
                      <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                        {v.targetQuality}
                      </span>
                    </div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {v.title || v.youtubeVideoId}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </aside>

          <section>
            <AnimatePresence mode="wait">
              {selectedDetails.video ? (
                <motion.div key={selectedDetails.video._id} {...fadeSlideUp}>
                  <JobStatusCard
                    video={selectedDetails.video}
                    onRetry={handleRetry}
                    onDelete={handleDeleteVideo}
                  />

                  {selectedDetails.clips.length > 0 && (
                    <motion.div
                      className="clips-grid"
                      variants={staggerContainer}
                      initial="initial"
                      animate="animate"
                    >
                      {selectedDetails.clips.map((clip) => (
                        <ClipCard
                          key={clip._id}
                          clip={clip}
                          onDownload={handleDownloadClip}
                          onDelete={handleDeleteClip}
                        />
                      ))}
                    </motion.div>
                  )}
                </motion.div>
              ) : (
                <div className="card">
                  <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                    Select a job from the left to inspect its progress and generated 9:16 reels.
                  </p>
                </div>
              )}
            </AnimatePresence>
          </section>
        </div>
      </main>
    </div>
  );
}
