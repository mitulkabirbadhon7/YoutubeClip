export const DB_NAME = 'youtube_clip';

export const VIDEO_STATUS = Object.freeze({
  QUEUED: 'queued',
  DOWNLOADING: 'downloading',
  TRANSCRIBING: 'transcribing',
  ANALYZING: 'analyzing',
  RENDERING: 'rendering',
  COMPLETED: 'completed',
  FAILED: 'failed'
});

export const CLIP_STATUS = Object.freeze({
  READY: 'ready',
  FAILED: 'failed'
});

export const ALLOWED_QUALITIES = Object.freeze(['480p', '720p', '1080p']);
export const ALLOWED_CLIP_DURATIONS_SEC = Object.freeze([15, 30, 45, 60, 90]);
export const ALLOWED_SUBTITLE_PRESETS = Object.freeze(['default', 'bold', 'minimal']);
export const USER_ROLES = Object.freeze({
  USER: 'user',
  ADMIN: 'admin'
});

export const MAX_CLIPS_PER_VIDEO = 5;
export const DEFAULT_MONTHLY_CLIP_QUOTA = 20;
export const JSON_BODY_LIMIT = '16kb';
<<<<<<< HEAD

=======
<<<<<<< HEAD
=======
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
