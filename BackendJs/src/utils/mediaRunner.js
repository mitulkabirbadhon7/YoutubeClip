import { spawn } from 'child_process';
import path from 'path';
import { parseAndCanonicalizeYouTubeUrl } from './validators.js';

const DEFAULT_TIMEOUT_MS = 300_000;
const DEFAULT_MAX_BUFFER_BYTES = 1024 * 1024; // 1 MB cap

const QUALITY_DIMENSIONS = Object.freeze({
  '480p': { width: 480, height: 854 },
  '720p': { width: 720, height: 1280 },
  '1080p': { width: 1080, height: 1920 }
});

// Ensure target path stays strictly inside allowed base directory
export function assertPathInsideDir(baseDir, targetPath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (
    resolvedTarget !== resolvedBase &&
    !resolvedTarget.startsWith(resolvedBase + path.sep)
  ) {
    throw new Error('Path traversal detected outside job workspace');
  }
  return resolvedTarget;
}

// Execute a binary safely with shell: false, timeout, and bounded output
export function runCommandSafe(
  binary,
  args,
  {
    cwd,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxBufferBytes = DEFAULT_MAX_BUFFER_BYTES,
    spawnFn = spawn
  } = {}
) {
  return new Promise((resolve, reject) => {
    const child = spawnFn(binary, args, {
      cwd,
      shell: false,
      windowsHide: true
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      reject(new Error(`${binary} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout?.on('data', (chunk) => {
      if (Buffer.byteLength(stdout) < maxBufferBytes) {
        stdout += chunk.toString();
      }
    });

    child.stderr?.on('data', (chunk) => {
      if (Buffer.byteLength(stderr) < maxBufferBytes) {
        stderr += chunk.toString();
      }
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`Failed to start ${binary}: ${err.message}`));
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        const tail = stderr.slice(-400).trim();
        reject(new Error(`${binary} exited with code ${code}${tail ? `: ${tail}` : ''}`));
      }
    });
  });
}

// Fetch video metadata from YouTube without downloading media
export async function fetchYouTubeMetadata(rawUrl, options = {}) {
  const canonical = parseAndCanonicalizeYouTubeUrl(rawUrl);
  if (!canonical) {
    throw new Error('Invalid YouTube URL');
  }

  const ytdlp = process.env.YTDLP_PATH || 'yt-dlp';
  // Use '--' so canonical URL can never be parsed as a CLI flag
  const args = [
    '--dump-json',
    '--no-playlist',
    '--no-warnings',
    '--',
    canonical.youtubeUrl
  ];

  const { stdout } = await runCommandSafe(ytdlp, args, {
    timeoutMs: 60_000,
    ...options
  });

  const info = JSON.parse(stdout);
  return {
    title: typeof info.title === 'string' ? info.title.slice(0, 200) : '',
    durationSec: Number.isFinite(info.duration) ? Math.floor(info.duration) : 0,
    thumbnailUrl: typeof info.thumbnail === 'string' ? info.thumbnail : ''
  };
}

// Download YouTube video as MP4 into an isolated job directory
export async function downloadYouTubeVideo(rawUrl, outputPath, jobDir, options = {}) {
  const canonical = parseAndCanonicalizeYouTubeUrl(rawUrl);
  if (!canonical) {
    throw new Error('Invalid YouTube URL');
  }

  const safeOutput = assertPathInsideDir(jobDir, outputPath);
  const ytdlp = process.env.YTDLP_PATH || 'yt-dlp';

  const args = [
    '--no-playlist',
    '--no-warnings',
    '-f',
    'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
    '--merge-output-format',
    'mp4',
    '-o',
    safeOutput,
    '--',
    canonical.youtubeUrl
  ];

  await runCommandSafe(ytdlp, args, { cwd: jobDir, ...options });
  return safeOutput;
}

// Extract 16kHz mono MP3 audio for Whisper transcription
export async function extractAudioForTranscription(inputVideoPath, outputAudioPath, jobDir, options = {}) {
  const safeInput = assertPathInsideDir(jobDir, inputVideoPath);
  const safeOutput = assertPathInsideDir(jobDir, outputAudioPath);
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';

  const args = [
    '-y',
    '-i',
    safeInput,
    '-vn',
    '-ac',
    '1',
    '-ar',
    '16000',
    '-b:a',
    '64k',
    safeOutput
  ];

  await runCommandSafe(ffmpeg, args, { cwd: jobDir, ...options });
  return safeOutput;
}

// Trim, crop to 9:16 vertical, scale, and burn in .ass subtitles
export async function renderVerticalClip({
  inputVideoPath,
  outputClipPath,
  subtitleFilename,
  startTimeSec,
  endTimeSec,
  quality = '720p',
  jobDir,
  ...options
}) {
  if (!Number.isFinite(startTimeSec) || !Number.isFinite(endTimeSec) || startTimeSec < 0 || endTimeSec <= startTimeSec) {
    throw new Error('Invalid clip timestamps for rendering');
  }

  const dims = QUALITY_DIMENSIONS[quality];
  if (!dims) {
    throw new Error(`Unsupported target quality: ${quality}`);
  }

  // Require simple relative .ass filename in jobDir to avoid Windows filter path escaping issues
  if (!/^[a-zA-Z0-9_-]+\.ass$/.test(subtitleFilename)) {
    throw new Error('Invalid subtitle filename');
  }

  const safeInput = assertPathInsideDir(jobDir, inputVideoPath);
  const safeOutput = assertPathInsideDir(jobDir, outputClipPath);
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';

  const filterGraph = `crop=ih*9/16:ih,scale=${dims.width}:${dims.height},ass=${subtitleFilename}`;
  const args = [
    '-y',
    '-ss',
    String(startTimeSec),
    '-to',
    String(endTimeSec),
    '-i',
    safeInput,
    '-vf',
    filterGraph,
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '23',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    safeOutput
  ];

  await runCommandSafe(ffmpeg, args, { cwd: jobDir, ...options });
  return safeOutput;
}
