import OpenAI from 'openai';
import { z } from 'zod';

const llmHighlightSchema = z.object({
  clips: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(150),
        summary: z.string().trim().max(500).default(''),
        viralScore: z.coerce.number().min(0).max(100).default(75),
        startTimeSec: z.coerce.number(),
        endTimeSec: z.coerce.number()
      })
    )
    .default([])
});

// Create default OpenAI client from environment API key
function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is required for highlight detection');
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// Clamp highlight timestamps strictly within source video duration
function sanitizeHighlights(rawClips, sourceDurationSec, requestedClipCount) {
  const maxDur = Number.isFinite(sourceDurationSec) && sourceDurationSec > 0 ? sourceDurationSec : Infinity;
  const valid = [];

  for (const clip of rawClips) {
    const startTimeSec = Math.max(0, Math.floor(clip.startTimeSec));
    const endTimeSec = Math.min(maxDur, Math.ceil(clip.endTimeSec));
    if (endTimeSec - startTimeSec < 5) continue;

    valid.push({
      title: clip.title.slice(0, 150),
      summary: (clip.summary || '').slice(0, 500),
      viralScore: Math.round(Math.min(100, Math.max(0, clip.viralScore))),
      startTimeSec,
      endTimeSec
    });
  }

  return valid
    .sort((a, b) => b.viralScore - a.viralScore)
    .slice(0, requestedClipCount);
}

// Analyze transcript with LLM to select top-N viral highlight windows
export async function detectHighlightClips({
  segments,
  title = '',
  sourceDurationSec = 0,
  targetClipDurationSec = 30,
  requestedClipCount = 3,
  client,
  model = process.env.LLM_MODEL || 'gpt-4o-mini'
}) {
  if (!Array.isArray(segments) || segments.length === 0) {
    throw new Error('Cannot detect highlights from an empty transcript');
  }

  const openai = client || getOpenAIClient();
  const transcriptLines = segments
    .map((s) => `[${s.start.toFixed(1)}-${s.end.toFixed(1)}] ${s.text}`)
    .join('\n');

  const prompt = [
    `Video Title: ${title || 'Untitled'}`,
    `Target Clip Duration: ~${targetClipDurationSec} seconds`,
    `Select up to ${requestedClipCount} most engaging, self-contained highlight moments.`,
    'Return strict JSON: { "clips": [{ "title": string, "summary": string, "viralScore": 0-100, "startTimeSec": number, "endTimeSec": number }] }',
    'Transcript:',
    transcriptLines
  ].join('\n');

  const completion = await openai.chat.completions.create({
    model,
    temperature: 0.3,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: 'You are a short-form video editor. Always respond with valid JSON only.'
      },
      { role: 'user', content: prompt }
    ]
  });

  const rawContent = completion?.choices?.[0]?.message?.content || '{}';
  const parsedJson = JSON.parse(rawContent);
  const validated = llmHighlightSchema.parse(parsedJson);

  return sanitizeHighlights(validated.clips, sourceDurationSec, requestedClipCount);
}
