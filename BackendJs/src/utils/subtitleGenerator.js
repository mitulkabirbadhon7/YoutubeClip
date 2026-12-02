const QUALITY_RES = Object.freeze({
  '480p': { playResX: 480, playResY: 854, fontSize: 32, marginV: 140 },
  '720p': { playResX: 720, playResY: 1280, fontSize: 48, marginV: 210 },
  '1080p': { playResX: 1080, playResY: 1920, fontSize: 72, marginV: 310 }
});

const PRESET_STYLES = Object.freeze({
  default: { primaryColour: '&H00FFFFFF', outline: 3, shadow: 1, bold: -1 },
  bold: { primaryColour: '&H0000FFFF', outline: 4, shadow: 2, bold: -1 },
  minimal: { primaryColour: '&H00FFFFFF', outline: 2, shadow: 0, bold: 0 }
});

// Format seconds into ASS timestamp H:MM:SS.cc
export function formatAssTimestamp(seconds) {
  const clamped = Math.max(0, Number(seconds) || 0);
  const totalCentis = Math.round(clamped * 100);
  const cs = totalCentis % 100;
  const totalSecs = Math.floor(totalCentis / 100);
  const secs = totalSecs % 60;
  const totalMins = Math.floor(totalSecs / 60);
  const mins = totalMins % 60;
  const hours = Math.floor(totalMins / 60);

  const pad2 = (n) => String(n).padStart(2, '0');
  return `${hours}:${pad2(mins)}:${pad2(secs)}.${pad2(cs)}`;
}

// Escape ASS override tags and wrap long lines for 9:16 screens
function formatDialogueText(rawText, maxCharsPerLine = 28) {
  const cleaned = String(rawText || '')
    .replace(/[{}]/g, '')
    .replace(/\r?\n/g, ' ')
    .trim();

  if (!cleaned) return '';

  const words = cleaned.split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  return lines.join('\\N');
}

// Build complete .ass subtitle document with timestamps relative to clipStartSec
export function generateAssSubtitles({
  segments = [],
  clipStartSec,
  clipEndSec,
  quality = '720p',
  preset = 'default'
}) {
  const res = QUALITY_RES[quality] || QUALITY_RES['720p'];
  const style = PRESET_STYLES[preset] || PRESET_STYLES.default;

  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${res.playResX}`,
    `PlayResY: ${res.playResY}`,
    'WrapStyle: 0',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Default,Arial,${res.fontSize},${style.primaryColour},&H000000FF,&H00000000,&H80000000,${style.bold},0,0,0,100,100,0,0,1,${style.outline},${style.shadow},2,30,30,${res.marginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
  ];

  const events = [];
  for (const seg of segments) {
    // Skip segments outside this clip window
    if (seg.end <= clipStartSec || seg.start >= clipEndSec) continue;

    const relStart = Math.max(0, seg.start - clipStartSec);
    const relEnd = Math.min(clipEndSec - clipStartSec, seg.end - clipStartSec);
    if (relEnd <= relStart) continue;

    const text = formatDialogueText(seg.text);
    if (!text) continue;

    events.push(
      `Dialogue: 0,${formatAssTimestamp(relStart)},${formatAssTimestamp(relEnd)},Default,,0,0,0,,${text}`
    );
  }

  return `${[...header, ...events].join('\n')}\n`;
}
