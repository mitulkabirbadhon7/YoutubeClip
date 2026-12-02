import fs from 'fs';
import OpenAI from 'openai';

// Create default OpenAI client from environment API key
function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is required for transcription');
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// Transcribe extracted audio into timestamped segments via Whisper
export async function transcribeAudioFile(
  audioFilePath,
  { client, model = process.env.WHISPER_MODEL || 'whisper-1' } = {}
) {
  const openai = client || getOpenAIClient();

  const response = await openai.audio.transcriptions.create({
    file: fs.createReadStream(audioFilePath),
    model,
    response_format: 'verbose_json',
    timestamp_granularities: ['segment']
  });

  const rawSegments = Array.isArray(response?.segments) ? response.segments : [];
  const normalized = rawSegments
    .map((seg) => ({
      start: Number(seg.start) || 0,
      end: Number(seg.end) || 0,
      text: String(seg.text || '').trim()
    }))
    .filter((seg) => seg.end > seg.start && seg.text.length > 0);

  return normalized;
}
