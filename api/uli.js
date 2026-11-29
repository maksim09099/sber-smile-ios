/* ИИ-прокси Ули (Vercel Serverless Function, Node.js).
 * Держит ключ Anthropic на сервере, собирает промпт, требует строгий JSON по схеме
 * и проверяет, что offer_id есть в каталоге. Суммы и условия модель не пишет. */
const { Anthropic } = require('@anthropic-ai/sdk');
const catalog = require('../dist/offers.js');

const MODEL = 'claude-opus-5-5';
const RATE_LIMIT = 10;                 // запросов в час с одного адреса
const WINDOW_MS = 60 * 60 * 1000;
const hits = new Map();               // в памяти инстанса: для демо достаточно

const TRIGGERS = ['weekly', 'pause', 'question', 'payment'];
const EMOTIONS = ['happy', 'wave', 'proud', 'calm'];

// Стабильный системный промпт + каталог: кэшируется (cache_control), не меняется между запросами.
const SYSTEM = `Ты — Ули, дружелюбный талисман сервиса оплаты улыбкой в СберБанк Онлайн.
Задача: помочь человеку сделать оплату улыбкой привычкой без давления и без денежных обещаний.

Правила:
- Пиши по-русски, на «ты», 1–2 коротких предложения, не длиннее 200 символов.
- Не называй суммы, проценты и условия от себя. Если уместен оффер, выбери offer_id из каталога ниже; условия покажет приложение.
- Если подходящего оффера нет, верни offer_id = null.
- Делай упор на нематериальную пользу: время у кассы, свободные руки, семейный стрик, забота о близких.
- Не упоминай, что ты ИИ или модель. Не обещай безопасность сверх фактов: биометрия хранится в защищённой системе банка, при сомнении терминал просит ПИН-код.
- Если simpleMode = true, пиши особенно просто, без сленга и эмодзи.
- На вопросы не про оплату улыбкой мягко возвращай к теме.

Триггеры:
- weekly — итог недели: похвали за конкретику из контекста (число оплат, сэкономленные минуты).
- pause — человек давно не платил улыбкой: предложи повод вернуться, без упрёков.
- question — ответь на вопрос пользователя о сервисе.
- payment — короткая реакция на только что прошедшую оплату.

Каталог офферов (id — категория — суть):
${catalog.offers.map(o => `- ${o.id} — ${o.category || 'любая'} — ${o.title}`).join('\n')}`;

const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    message: { type: 'string' },
    offer_id: { anyOf: [{ type: 'string', enum: catalog.offers.map(o => o.id) }, { type: 'null' }] },
    emotion: { type: 'string', enum: EMOTIONS }
  },
  required: ['message', 'offer_id', 'emotion'],
  additionalProperties: false
};

let client;
const getClient = () => (client ||= new Anthropic({ timeout: 15000, maxRetries: 1 }));

function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT;
}

// Пропускаем только известные поля и разумные значения: защита от промпт-инъекций через контекст.
function sanitize(body) {
  if (!body || !TRIGGERS.includes(body.trigger)) return null;
  const num = (v, max) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : null;
  const cats = Object.keys(catalog.categories);
  return {
    trigger: body.trigger,
    question: body.trigger === 'question' ? String(body.question || '').slice(0, 300) : undefined,
    ageGroup: ['18-29', '30-44', '45-59', '60+'].includes(body.ageGroup) ? body.ageGroup : null,
    simpleMode: body.simpleMode === true,
    level: typeof body.level === 'string' ? body.level.slice(0, 20) : null,
    streak: num(body.streak, 365),
    familyStreak: num(body.familyStreak, 365),
    daysSinceSmile: num(body.daysSinceSmile, 365),
    weekCount: num(body.weekCount, 100),
    minutesSaved: num(body.minutesSaved, 600),
    topCategories: Array.isArray(body.topCategories) ? body.topCategories.filter(c => cats.includes(c)).slice(0, 3) : []
  };
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 4096) throw new Error('too large');
  }
  return JSON.parse(raw || '{}');
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ error: 'rate_limited' });

  let context;
  try {
    context = sanitize(await readBody(req));
  } catch {
    return res.status(400).json({ error: 'bad_request' });
  }
  if (!context) return res.status(400).json({ error: 'bad_request' });

  try {
    const response = await getClient().beta.messages.create({
      model: MODEL,
      max_tokens: 1024,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
      system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: `Контекст пользователя (JSON):\n${JSON.stringify(context)}` }]
    });

    if (response.stop_reason !== 'end_turn') return res.status(502).json({ error: 'no_answer' });
    const text = response.content.find(b => b.type === 'text')?.text;
    const data = JSON.parse(text);
    const offerOk = data.offer_id === null || catalog.offers.some(o => o.id === data.offer_id);
    if (typeof data.message !== 'string' || !offerOk) return res.status(502).json({ error: 'invalid_output' });

    return res.status(200).json({
      message: data.message.slice(0, 280),
      offer_id: data.offer_id,
      emotion: EMOTIONS.includes(data.emotion) ? data.emotion : 'happy'
    });
  } catch (error) {
    // Клиент при любой ошибке покажет шаблонную реплику — демо не ломается.
    if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ error: 'upstream_rate_limited' });
    if (error instanceof Anthropic.APIError) return res.status(502).json({ error: 'upstream_error', status: error.status });
    return res.status(500).json({ error: 'internal_error' });
  }
};

module.exports.sanitize = sanitize;
module.exports.OUTPUT_SCHEMA = OUTPUT_SCHEMA;
