'use strict';
// Palm photo analysis through a vision model. Providers are tried in order of which API keys are
// set: Google Gemini (primary, free tier), OpenAI, and xAI Grok only when USE_XAI=1. The photo exists only in memory for the request.
const { OPTIONS } = require('../reading');

const env = process.env;
const providers = () => [
  env.GEMINI_API_KEY && { name: 'gemini', call: callGemini },
  env.OPENAI_API_KEY && { name: 'openai', call: callOpenai },
  env.USE_XAI === '1' && env.XAI_API_KEY && { name: 'xai', call: callXai },
].filter(Boolean);
const available = () => providers().length > 0;

const PROMPT = `You are a careful palmistry assistant. Look at the photo. Decide whether it clearly shows the inside (palm side) of a human hand, then describe the palm using traditional palmistry vocabulary.
Reply with ONE JSON object only (no prose, no markdown) with exactly these keys:
{
 "is_palm": boolean (true only if a human palm is clearly visible),
 "blurry": boolean (true if too blurry, dark, overexposed or cropped to read the lines),
 "confidence": number 0-1 (how confident you are in the reading of the lines),
 "hand": "left"|"right"|"unknown",
 "shape": "earth"|"air"|"fire"|"water" (earth=square palm short fingers, air=square palm long fingers, fire=long palm short fingers, water=long palm long fingers),
 "ratio": "index"|"equal"|"ring" (index finger longer than, equal to, or shorter than the ring finger),
 "thumb": "flexible"|"firm"|"unknown",
 "heart": "curved"|"straight"|"jupiter"|"forked"|"chained",
 "head": "straight"|"sloping"|"short"|"forked"|"separate",
 "life": "wide"|"narrow"|"faint"|"broken",
 "fate": "none"|"deep"|"faint"|"fromlife",
 "mods": {"heart":[],"head":[],"life":[],"fate":[]} (each list may contain up to two of: "deep","faint","long","short","broken"),
 "extras": [] (any of: "sun","mercury","marriage","travel","intuition","girdle","simian"),
 "marks": [] (any clearly visible of: "star","cross","triangle","square","island","grille","mystic_cross","ring_of_solomon"),
 "mounts": [] (up to two fullest mounts from: "venus","jupiter","saturn","apollo","mercury","luna","mars"),
 "phalanx": "balanced"|"top"|"middle"|"base",
 "pinky": "normal"|"short"|"long",
 "spacing": "normal"|"wide"|"close",
 "observation": string (40-70 words, warm second-person description of what you actually see in THIS palm: line shapes, depth, notable features; no predictions, no health or lifespan claims)
}
Be honest: if a feature cannot be seen, choose the most neutral value and lower the confidence. Never invent marks you cannot see.`;

const TIPS = ['Use bright, even light (daylight is best) and avoid harsh shadows.', 'Open your hand flat with fingers gently spread and the palm facing the camera.', 'Keep the whole palm and all five fingers in the frame, with the wrist visible.', 'Hold the phone steady about 30 cm away and tap to focus before capturing.'];

async function post(url, headers, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(25000) });
  const t = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status} ${t.slice(0, 120).replace(/\s+/g, ' ')}`);
  return JSON.parse(t);
}
const dataUrl = (b64) => `data:image/jpeg;base64,${b64}`;

async function callXai(b64) {
  const j = await post((env.XAI_BASE || 'https://api.x.ai/v1') + '/chat/completions', { Authorization: `Bearer ${env.XAI_API_KEY}` }, {
    model: env.XAI_MODEL || 'grok-4.3', temperature: 0.2, response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: dataUrl(b64), detail: 'high' } }] }],
  });
  return j.choices[0].message.content;
}
async function callOpenai(b64) {
  const j = await post('https://api.openai.com/v1/chat/completions', { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, {
    model: env.OPENAI_MODEL || 'gpt-4o-mini', temperature: 0.2, response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: dataUrl(b64), detail: 'high' } }] }],
  });
  return j.choices[0].message.content;
}
async function callGemini(b64) {
  // Try several free-tier models so a busy model (503) or retired one (404) does not fail the scan.
  const models = [...new Set([env.GEMINI_MODEL, 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest'].filter(Boolean))];
  let last;
  for (const model of models) {
    try {
      const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { 'x-goog-api-key': env.GEMINI_API_KEY }, {
        contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      });
      return j.candidates[0].content.parts.map((p) => p.text || '').join('');
    } catch (e) { last = e; }
  }
  throw last;
}

function parseJson(text) {
  const t = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const i = t.indexOf('{'), k = t.lastIndexOf('}');
  return JSON.parse(t.slice(i, k + 1));
}

// Convert the model JSON into the answers the interpretation engine uses (unknown values fall back safely).
function toAnswers(j) {
  const pick = (k, v, d) => (OPTIONS[k].includes(v) ? v : d || OPTIONS[k][0]);
  const list = (k, v, max) => [...new Set(Array.isArray(v) ? v : [])].filter((x) => OPTIONS[k].includes(x)).slice(0, max);
  const mods = {};
  for (const ln of ['heart', 'head', 'life', 'fate']) mods[ln] = Array.isArray(j.mods && j.mods[ln]) ? j.mods[ln] : [];
  return {
    hand: pick('hand', j.hand, 'right'), shape: pick('shape', j.shape), ratio: pick('ratio', j.ratio, 'equal'), thumb: pick('thumb', j.thumb, 'flexible'),
    heart: pick('heart', j.heart), head: pick('head', j.head), life: pick('life', j.life), fate: pick('fate', j.fate),
    mods, extras: list('extras', j.extras, 7), marks: list('marks', j.marks, 4), mounts: list('mounts', j.mounts, 2),
    phalanx: pick('phalanx', j.phalanx), pinky: pick('pinky', j.pinky), spacing: pick('spacing', j.spacing),
    observation: String(j.observation || '').slice(0, 700), ai: true,
  };
}

// Returns { ok:true, answers } | { retake:true, reason, tips } | { fallback:true }
async function analyze(b64, log = console) {
  const list = providers();
  if (!list.length) return { fallback: true };
  for (const p of list) {
    try {
      const j = parseJson(await p.call(b64));
      const conf = Math.max(0, Math.min(1, +j.confidence || 0));
      if (j.is_palm !== true) return { retake: true, reason: 'not_palm', provider: p.name, tips: TIPS };
      if (j.blurry === true || conf < 0.45) return { retake: true, reason: 'low_quality', provider: p.name, tips: TIPS };
      return { ok: true, provider: p.name, confidence: conf, answers: toAnswers(j) };
    } catch (e) {
      log.error(`[vision] ${p.name} failed: ${String(e.message).slice(0, 160)}`);
    }
  }
  return { fallback: true, failed: true };
}
module.exports = { analyze, available, toAnswers, TIPS };
