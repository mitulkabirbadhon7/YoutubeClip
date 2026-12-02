// Keys that must never appear in logs
const REDACTED_KEYS = new Set([
  'password',
  'passwordhash',
  'refreshtoken',
  'accesstoken',
  'authorization',
  'cookie',
  'openai_api_key',
  's3_secret_access_key',
  'secret'
]);

// Recursively mask sensitive keys inside objects/arrays
export function redact(value) {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  const out = {};
  for (const [key, val] of Object.entries(value)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = redact(val);
    }
  }
  return out;
}

// Output structured JSON log line
function writeLog(level, message, meta = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...redact(meta)
  };
  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (message, meta) => writeLog('info', message, meta),
  warn: (message, meta) => writeLog('warn', message, meta),
  error: (message, meta) => writeLog('error', message, meta)
};
<<<<<<< HEAD

=======
<<<<<<< HEAD
=======
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
