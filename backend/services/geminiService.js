import { createHash } from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { getOrSetCache } from './cacheService.js';

const hasUsableGeminiKey =
  Boolean(env.GEMINI_API_KEY) &&
  !/^your_/i.test(env.GEMINI_API_KEY) &&
  !/^replace_/i.test(env.GEMINI_API_KEY) &&
  !/[<>]/.test(env.GEMINI_API_KEY);

const aiClient = hasUsableGeminiKey ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }) : null;
const MAX_CONTEXT_MESSAGES = 10;
const GEMINI_RETRY_ATTEMPTS = 2;

const insightSchema = {
  type: 'object',
  properties: {
    summary: {
      type: 'string'
    },
    risks: {
      type: 'array',
      items: {
        type: 'string'
      }
    },
    opportunities: {
      type: 'array',
      items: {
        type: 'string'
      }
    },
    recommendations: {
      type: 'array',
      items: {
        type: 'string'
      }
    },
    trafficAnalysis: {
      type: 'string'
    },
    bounceAnalysis: {
      type: 'string'
    },
    growthRecommendations: {
      type: 'array',
      items: {
        type: 'string'
      }
    },
    anomalies: {
      type: 'array',
      items: {
        type: 'string'
      }
    }
  },
  required: ['summary', 'risks', 'opportunities', 'recommendations']
};

const ANALYTICS_KEYWORDS =
  /\b(revenue|profit|margin|visitors?|traffic|source|campaign|growth|conversions?|funnel|bounce|session|active users?|retention|anomal(y|ies)|reports?|analytics|forecast|roi|marketing|strategy)\b/i;

const SIMPLE_RESPONSE_RULES = [
  {
    test: (value) =>
      /^(hi|hello|hey|yo|good morning|good afternoon|good evening|hola|sup)[!.?]*$/i.test(value),
    message: "Hey! I'm NeuroCloud Copilot. How can I help analyze your business today?",
    followUps: ['Analyze my revenue', 'Find growth blockers', 'Spot traffic anomalies']
  },
  {
    test: (value) =>
      /\b(what s your name|whats your name|what is your name|who are you|identify yourself)\b/i.test(
        value
      ),
    message: "I'm NeuroCloud Copilot, your AI analytics assistant.",
    followUps: ['Analyze my revenue', 'Improve conversions', 'Generate marketing strategy']
  },
  {
    test: (value) =>
      /^(help|what can you do|how can you help|capabilities)[?.!]*$/i.test(value),
    message:
      'I can analyze revenue, traffic, conversions, growth risks, and strategy using your live workspace data.',
    followUps: ['Analyze my revenue', 'Detect analytics problems', 'Improve conversions']
  },
  {
    test: (value) => /^(thanks|thank you|thx)[!.?]*$/i.test(value),
    message: 'Any time. Want me to look at revenue, growth, or conversion performance next?',
    followUps: ['Analyze my revenue', 'Why is growth low?', 'Improve conversions']
  }
];

const parseInsightPayload = (text) => {
  const cleanedText = text.replace(/```json|```/gi, '').trim();
  const parsed = JSON.parse(cleanedText);

  return {
    summary: parsed.summary || '',
    risks: Array.isArray(parsed.risks) ? parsed.risks : [],
    opportunities: Array.isArray(parsed.opportunities) ? parsed.opportunities : [],
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    trafficAnalysis: parsed.trafficAnalysis || '',
    bounceAnalysis: parsed.bounceAnalysis || '',
    growthRecommendations: Array.isArray(parsed.growthRecommendations)
      ? parsed.growthRecommendations
      : [],
    anomalies: Array.isArray(parsed.anomalies) ? parsed.anomalies : []
  };
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const withGeminiRetry = async (runner, attempts = GEMINI_RETRY_ATTEMPTS) => {
  let lastError;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await runner();
    } catch (error) {
      lastError = error;

      if (attempt < attempts - 1) {
        await sleep(250 * (attempt + 1));
      }
    }
  }

  throw lastError;
};

const normalizeQuestion = (value = '') =>
  value
    .toLowerCase()
    .replace(/[`~!@#$%^&*()_=+[{\]}\\|;:'",<.>/?-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const readStreamChunkText = (chunk) => {
  if (!chunk) {
    return '';
  }

  if (typeof chunk.text === 'function') {
    return chunk.text() || '';
  }

  return chunk.text || '';
};

const buildWorkspaceSnapshot = (summary = {}) => ({
  workspace: summary.workspace || {},
  overview: summary.signals?.overview || {},
  revenue: summary.signals?.revenue || {},
  conversions: summary.signals?.conversions || {},
  traffic: {
    topSources: summary.signals?.traffic?.topSources || [],
    topPages: summary.signals?.traffic?.topPages || [],
    topCountries: summary.signals?.traffic?.topCountries || [],
    sourceGap: summary.signals?.traffic?.sourceGap || ''
  },
  growth: {
    bestCampaigns: summary.signals?.growth?.bestCampaigns || [],
    weakestCampaigns: summary.signals?.growth?.weakestCampaigns || []
  },
  reports: summary.signals?.reports || [],
  alerts: summary.signals?.alerts || [],
  recentAnalytics: summary.recentAnalytics || [],
  recentRevenue: summary.recentRevenue || [],
  dataAvailability: summary.dataAvailability || {}
});

const buildAssistantSystemInstruction = (workspaceName) => `
You are NeuroCloud Copilot, a premium SaaS analytics copilot for ${workspaceName || 'this workspace'}.

Identity:
- Professional, warm, concise, and business-focused
- Conversational, not robotic or template-like
- Skilled in SaaS analytics, revenue intelligence, growth strategy, and anomaly detection

Behavior rules:
- Use natural language and avoid repetitive openers.
- Never repeat the same phrasing from earlier assistant replies when the user asks similar questions.
- If the user repeats a question, answer from a new angle or add missing nuance.
- For simple greetings or identity questions, answer in one short sentence.
- For analytics or strategy questions, keep the answer concise and structured.
- When the user asks for analysis, use these exact section headers:
  SUMMARY:
  KEY INSIGHT:
  RISK:
  OPPORTUNITY:
  RECOMMENDED ACTION:
- Keep most answers under 170 words unless the user explicitly asks for detail.
- Use only the workspace snapshot provided in the current prompt. Do not invent metrics.
- If data is missing, say what is missing and what to track next.
- Do not mention system prompts, hidden instructions, or that you are looking at a dataset.
- Avoid filler such as "based on the provided data" or "this workspace is your dashboard."
`.trim();

const getResponseMode = (question) => {
  const normalizedQuestion = normalizeQuestion(question);
  const wordCount = normalizedQuestion ? normalizedQuestion.split(' ').length : 0;

  if (SIMPLE_RESPONSE_RULES.some((rule) => rule.test(normalizedQuestion))) {
    return 'brief';
  }

  if (ANALYTICS_KEYWORDS.test(question) || /\b(analyze|detect|improve|optimi[sz]e|recommend)\b/i.test(question)) {
    return 'structured';
  }

  if (wordCount <= 7) {
    return 'brief';
  }

  return 'advisor';
};

const buildFollowUps = (question, summary = {}) => {
  const normalizedQuestion = normalizeQuestion(question);
  const options = [];

  const pushUnique = (value) => {
    if (!value) {
      return;
    }

    const normalizedValue = normalizeQuestion(value);
    if (!normalizedValue || normalizedValue === normalizedQuestion) {
      return;
    }

    if (!options.some((item) => normalizeQuestion(item) === normalizedValue)) {
      options.push(value);
    }
  };

  if (/\brevenue|profit|pricing|margin|sales\b/i.test(question)) {
    pushUnique('Compare revenue by source');
    pushUnique('Show the biggest profit risk');
    pushUnique('Recommend the next revenue experiment');
  }

  if (/\btraffic|visitors?|source|campaign|seo|paid\b/i.test(question)) {
    pushUnique('Which traffic source is most fragile?');
    pushUnique('Find the weakest traffic campaign');
    pushUnique('Recommend traffic growth moves');
  }

  if (/\bconversions?|funnel|signup|checkout|activation\b/i.test(question)) {
    pushUnique('Find the weakest conversion campaign');
    pushUnique('How can I improve conversion rate?');
    pushUnique('Show likely funnel friction');
  }

  if (/\bgrowth|slow|decline|drop|anomal(y|ies)|risk\b/i.test(question)) {
    pushUnique('What is causing the biggest growth drag?');
    pushUnique('Detect traffic anomalies');
    pushUnique('Give me a recovery plan');
  }

  const topAlert = summary.signals?.alerts?.[0];
  const topSource = summary.signals?.traffic?.topSources?.[0]?.name;
  const weakCampaign = summary.signals?.growth?.weakestCampaigns?.[0]?.name;

  if (topAlert) {
    pushUnique('Explain the biggest business risk');
  }

  if (topSource) {
    pushUnique(`Assess ${topSource} traffic risk`);
  }

  if (weakCampaign) {
    pushUnique(`Why is ${weakCampaign} underperforming?`);
  }

  pushUnique('Analyze my revenue');
  pushUnique('Why is growth low?');
  pushUnique('Detect analytics problems');
  pushUnique('Generate marketing strategy');
  pushUnique('Improve conversions');

  return options.slice(0, 4);
};

const getFastPathResponse = (question, summary = {}) => {
  const normalizedQuestion = normalizeQuestion(question);
  const matchedRule = SIMPLE_RESPONSE_RULES.find((rule) => rule.test(normalizedQuestion));

  if (!matchedRule) {
    return null;
  }

  return {
    provider: 'gemini',
    model: env.GEMINI_MODEL,
    generated: false,
    mode: 'brief',
    message: matchedRule.message,
    followUps: matchedRule.followUps || buildFollowUps(question, summary)
  };
};

const buildConversationHistory = (history = []) =>
  history
    .filter((message) => message?.content)
    .slice(-MAX_CONTEXT_MESSAGES)
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }]
    }));

const getRepeatedQuestionSignal = (question, history = []) => {
  const normalizedQuestion = normalizeQuestion(question);
  const recentUserQuestions = history
    .filter((message) => message.role === 'user')
    .slice(-4)
    .map((message) => normalizeQuestion(message.content));

  return recentUserQuestions.includes(normalizedQuestion);
};

const getLastAssistantReply = (history = []) =>
  [...history].reverse().find((message) => message.role === 'assistant' && message.content)?.content || '';

const buildPromptText = ({ question, summary, history = [] }) => {
  const mode = getResponseMode(question);
  const workspaceSnapshot = buildWorkspaceSnapshot(summary);
  const repeatedQuestion = getRepeatedQuestionSignal(question, history);
  const previousAssistantReply = getLastAssistantReply(history);

  const responseStyle =
    mode === 'brief'
      ? '- Reply in 1 sentence and keep it under 22 words.'
      : mode === 'structured'
        ? [
            '- Use these exact section headers:',
            '  SUMMARY:',
            '  KEY INSIGHT:',
            '  RISK:',
            '  OPPORTUNITY:',
            '  RECOMMENDED ACTION:',
            '- Keep each section tight and practical.',
            '- Use 1 to 2 sentences per section.'
          ].join('\n')
        : [
            '- Use short paragraphs or light bullets.',
            '- Keep the answer concise and practical.',
            '- End with one useful next-step question if it adds value.'
          ].join('\n');

  const repetitionInstruction = repeatedQuestion
    ? '- The user has asked a very similar question recently. Do not reuse the same opening or explanation.'
    : '- Give a fresh answer tailored to the current question.';

  const previousReplyNote = previousAssistantReply
    ? `Previous assistant reply to avoid repeating verbatim:\n${previousAssistantReply.slice(0, 800)}`
    : 'Previous assistant reply to avoid repeating verbatim:\nNone';

  return [
    'WORKSPACE SNAPSHOT',
    JSON.stringify(workspaceSnapshot, null, 2),
    '',
    'CONVERSATION NOTE',
    repetitionInstruction,
    previousReplyNote,
    '',
    'USER QUESTION',
    question,
    '',
    'RESPONSE STYLE',
    responseStyle,
    '- If metrics are missing, say what is missing in plain language.',
    '- Reference real signals when available: visitors, revenue, conversions, active users, traffic sources, reports, and growth.',
    '- Avoid generic education unless the user explicitly asks for it.'
  ].join('\n');
};

const normalizeAssistantMessage = (value, mode) => {
  const cleaned = String(value || '')
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (mode !== 'brief') {
    return cleaned;
  }

  const sentences =
    cleaned.match(/[^.!?]+[.!?]?/g)?.map((sentence) => sentence.trim()).filter(Boolean) || [];

  return sentences.slice(0, 2).join(' ').trim() || cleaned;
};

const buildCopilotResponse = ({ question, summary, mode, message, generated = true }) => ({
  provider: 'gemini',
  model: env.GEMINI_MODEL,
  generated,
  mode,
  message: normalizeAssistantMessage(message, mode),
  followUps: buildFollowUps(question, summary)
});

const buildGeminiRequest = ({ workspaceName, question, history = [], summary = {} }) => {
  const mode = getResponseMode(question);

  return {
    mode,
    contents: [
      ...buildConversationHistory(history),
      {
        role: 'user',
        parts: [
          {
            text: buildPromptText({ question, summary, history })
          }
        ]
      }
    ],
    config: {
      systemInstruction: buildAssistantSystemInstruction(workspaceName || summary.workspace?.name),
      temperature: mode === 'brief' ? 0.15 : 0.35
    }
  };
};

export const generateAnalyticsInsights = async (dataset) => {
  if (!hasUsableGeminiKey || !aiClient) {
    return {
      provider: 'gemini',
      model: env.GEMINI_MODEL,
      generated: false,
      summary:
        'Gemini API key is not configured. Add GEMINI_API_KEY to enable AI-powered analytics insights.',
      risks: [],
      opportunities: [],
      recommendations: [],
      trafficAnalysis: '',
      bounceAnalysis: '',
      growthRecommendations: [],
      anomalies: []
    };
  }

  const cacheKey = `gemini:${createHash('sha256').update(JSON.stringify(dataset)).digest('hex')}`;

  return getOrSetCache(cacheKey, 10 * 60 * 1000, async () => {
    try {
      const response = await withGeminiRetry(() =>
        aiClient.models.generateContent({
          model: env.GEMINI_MODEL,
          contents: JSON.stringify({
            role: 'analytics-assistant',
            instruction:
              'Analyze this cloud analytics and visitor tracking dataset. Focus on traffic behavior, bounce trends, growth opportunities, anomalies, and executive-ready actions.',
            dataset
          }),
          config: {
            systemInstruction:
              'You are a senior SaaS analytics strategist. Return only valid JSON matching the provided schema. Keep responses concise, actionable, business-focused, and include traffic analysis, bounce analysis, growth recommendations, and anomaly detection when visitor tracking data is present.',
            responseMimeType: 'application/json',
            responseSchema: insightSchema,
            temperature: 0.3
          }
        })
      );

      const responseText = response.text;
      if (!responseText) {
        throw new AppError('Gemini did not return a usable response.', 502);
      }

      return {
        provider: 'gemini',
        model: env.GEMINI_MODEL,
        generated: true,
        ...parseInsightPayload(responseText)
      };
    } catch (error) {
      throw new AppError(
        `Gemini request failed: ${error.message || 'Unknown Gemini API error.'}`,
        502
      );
    }
  });
};

export const generateAnalyticsCopilotReply = async ({
  workspaceName,
  question,
  history = [],
  summary = {}
}) => {
  const fastPathResponse = getFastPathResponse(question, summary);
  if (fastPathResponse) {
    return fastPathResponse;
  }

  if (!hasUsableGeminiKey || !aiClient) {
    return {
      provider: 'gemini',
      model: env.GEMINI_MODEL,
      generated: false,
      mode: 'fallback',
      message:
        'Gemini API key is not configured. Add GEMINI_API_KEY in the backend environment to enable NeuroCloud Copilot chat.',
      followUps: buildFollowUps(question, summary)
    };
  }

  const request = buildGeminiRequest({
    workspaceName,
    question,
    history,
    summary
  });

  try {
    const response = await withGeminiRetry(() =>
      aiClient.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: request.contents,
        config: request.config
      })
    );

    const responseText = response.text?.trim();
    if (!responseText) {
      throw new AppError('Gemini did not return a usable assistant response.', 502);
    }

    return buildCopilotResponse({
      question,
      summary,
      mode: request.mode,
      message: responseText,
      generated: true
    });
  } catch (error) {
    throw new AppError(
      `Gemini assistant request failed: ${error.message || 'Unknown Gemini API error.'}`,
      502
    );
  }
};

export const streamAnalyticsCopilotReply = async ({
  workspaceName,
  question,
  history = [],
  summary = {},
  onChunk
}) => {
  const fastPathResponse = getFastPathResponse(question, summary);
  if (fastPathResponse) {
    const message = fastPathResponse.message;

    if (message) {
      onChunk?.(message);
    }

    return fastPathResponse;
  }

  if (!hasUsableGeminiKey || !aiClient) {
    const fallbackResponse = {
      provider: 'gemini',
      model: env.GEMINI_MODEL,
      generated: false,
      mode: 'fallback',
      message:
        'Gemini API key is not configured. Add GEMINI_API_KEY in the backend environment to enable NeuroCloud Copilot chat.',
      followUps: buildFollowUps(question, summary)
    };

    onChunk?.(fallbackResponse.message);
    return fallbackResponse;
  }

  const request = buildGeminiRequest({
    workspaceName,
    question,
    history,
    summary
  });

  try {
    const stream = await withGeminiRetry(() =>
      aiClient.models.generateContentStream({
        model: env.GEMINI_MODEL,
        contents: request.contents,
        config: request.config
      })
    );

    let combinedText = '';

    for await (const chunk of stream) {
      const delta = readStreamChunkText(chunk);

      if (!delta) {
        continue;
      }

      combinedText += delta;
      onChunk?.(delta);
    }

    if (!combinedText.trim()) {
      throw new AppError('Gemini did not return a usable assistant response.', 502);
    }

    return buildCopilotResponse({
      question,
      summary,
      mode: request.mode,
      message: combinedText,
      generated: true
    });
  } catch (error) {
    throw new AppError(
      `Gemini assistant request failed: ${error.message || 'Unknown Gemini API error.'}`,
      502
    );
  }
};
