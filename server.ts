import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { calculateEmission, getActivityByKey, round2 } from './src/lib/emissions.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini SDK client (server-side only)
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const calculateSchema = z.object({
  activityKey: z.string().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/),
  quantity: z.number().positive().max(100000),
});

const recommendationsSchema = z.object({
  monthlyBudgetKg: z.number().min(20).max(5000),
  dailyBudgetKg: z.number().min(1).max(200),
  region: z.string().max(64).optional().default('Global Average'),
  totals: z.object({
    monthKg: z.number().min(0).max(500000),
    transportKg: z.number().min(0).max(500000),
    foodKg: z.number().min(0).max(500000),
    energyKg: z.number().min(0).max(500000),
    logCount: z.number().int().min(0).max(10000),
  }),
  topActivities: z
    .array(
      z.object({
        label: z.string().max(100),
        category: z.enum(['transport', 'food', 'energy']),
        co2Kg: z.number().min(0).max(500000),
      }),
    )
    .max(12)
    .optional()
    .default([]),
});

const coachSchema = z.object({
  question: z.string().min(2).max(500),
  contextSummary: z.string().max(2000).optional().default(''),
});

interface GeneratedRecommendation {
  title: string;
  summary: string;
  category: 'transport' | 'food' | 'energy' | 'general';
  estimatedWeeklySavingsKg: number;
  difficulty: 'Easy' | 'Moderate' | 'Ambitious';
  actionSteps: string[];
}

function handleGeminiApiError(res: Response, error: unknown, fallbackLabel: string) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[${fallbackLabel}]`, message);
  if (message.includes('GEMINI_API_KEY is not configured')) {
    return res.status(503).json({
      error: 'AI recommendations require GEMINI_API_KEY to be configured in Settings > Secrets.',
    });
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID') || message.includes('403')) {
    return res.status(403).json({
      error: 'The configured API key was rejected. Please check your key in Settings > Secrets.',
    });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return res.status(429).json({
      error: 'AI request quota reached. Please wait a moment and try again.',
    });
  }
  return res.status(500).json({
    error: `Unable to complete ${fallbackLabel.toLowerCase()} right now. Please try again.`,
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // --- API Routes ---
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'EcoTrack API',
      carbonFactorSource: process.env.CARBON_INTERFACE_API_KEY
        ? 'Carbon Interface API + EPA/DEFRA'
        : 'EPA / DEFRA 2024 Factors',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Objective 2 & 3: Emission calculation endpoint (supports optional Carbon Interface API)
  app.post('/api/emissions/calculate', async (req: Request, res: Response) => {
    const parsed = calculateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid calculation payload.', details: parsed.error.flatten() });
    }

    const { activityKey, quantity } = parsed.data;
    const factor = getActivityByKey(activityKey);
    if (!factor) {
      return res.status(404).json({ error: `Unknown activity key: ${activityKey}` });
    }

    // Optional real Carbon Interface API integration for electricity when key is set in server env
    const ciKey = process.env.CARBON_INTERFACE_API_KEY;
    if (ciKey && activityKey === 'grid_electricity') {
      try {
        const ciResp = await fetch('https://www.carboninterface.com/api/v1/estimates', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${ciKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'electricity',
            electricity_unit: 'kwh',
            electricity_value: quantity,
            country: 'us',
          }),
        });
        if (ciResp.ok) {
          const ciJson = (await ciResp.json()) as { data?: { attributes?: { carbon_kg?: number } } };
          const carbonKg = ciJson?.data?.attributes?.carbon_kg;
          if (typeof carbonKg === 'number' && Number.isFinite(carbonKg)) {
            const base = calculateEmission(activityKey, quantity);
            return res.json({
              ...base,
              co2Kg: round2(carbonKg),
              factorUsed: round2(carbonKg / quantity),
              source: 'Carbon Interface API',
            });
          }
        }
      } catch (err) {
        console.warn('Carbon Interface API lookup failed, falling back to EPA/DEFRA factor:', err);
      }
    }

    return res.json(calculateEmission(activityKey, quantity));
  });

  // Objective 3: Personalized AI Sustainability Recommendations via Gemini Interactions API
  app.post('/api/ai/recommendations', async (req: Request, res: Response) => {
    const parsed = recommendationsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid footprint summary payload.', details: parsed.error.flatten() });
    }

    const { monthlyBudgetKg, dailyBudgetKg, region, totals, topActivities } = parsed.data;
    const topList =
      topActivities.length > 0
        ? topActivities.map((a) => `- ${a.label} (${a.category}): ${a.co2Kg.toFixed(2)} kg CO2e`).join('\n')
        : 'No activities logged yet. Provide practical starter habits across transport, food, and energy.';

    const prompt = [
      'Analyze this personal carbon footprint summary and generate exactly 3 concrete, personalized sustainability recommendations.',
      `Region context: ${region}`,
      `Monthly carbon budget: ${monthlyBudgetKg} kg CO2e (Daily target: ${dailyBudgetKg} kg CO2e)`,
      `Current logged totals (${totals.logCount} entries):`,
      `- Total logged: ${totals.monthKg.toFixed(2)} kg CO2e`,
      `- Transportation: ${totals.transportKg.toFixed(2)} kg CO2e`,
      `- Food consumption: ${totals.foodKg.toFixed(2)} kg CO2e`,
      `- Household energy: ${totals.energyKg.toFixed(2)} kg CO2e`,
      'Highest emitting activities:',
      topList,
      'Focus on realistic, measurable changes prioritized by highest emission impact. Keep titles crisp (under 65 characters), summaries concise and encouraging (1-2 sentences), and 2-3 specific action steps each.',
    ].join('\n');

    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are an evidence-based sustainability advisor inside EcoTrack. Ground every recommendation in realistic CO2e savings aligned with EPA/DEFRA estimates. Never invent fake citations or exaggerate savings.',
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'Short actionable headline under 80 chars.' },
                summary: { type: 'string', description: '1-2 sentence rationale tied to the user logs.' },
                category: { type: 'string', enum: ['transport', 'food', 'energy', 'general'] },
                estimatedWeeklySavingsKg: {
                  type: 'number',
                  description: 'Realistic CO2e reduction in kg per week (0.5 to 80).',
                },
                difficulty: { type: 'string', enum: ['Easy', 'Moderate', 'Ambitious'] },
                actionSteps: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Exactly 3 concrete steps the user can start this week.',
                },
              },
              required: [
                'title',
                'summary',
                'category',
                'estimatedWeeklySavingsKg',
                'difficulty',
                'actionSteps',
              ],
            },
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        return res.status(502).json({ error: 'Received an empty response from the AI service.' });
      }

      const items = JSON.parse(raw) as GeneratedRecommendation[];
      const sanitized = (Array.isArray(items) ? items : []).slice(0, 4).map((item) => ({
        title: String(item.title || 'Reduce daily footprint').slice(0, 120),
        summary: String(item.summary || 'Focus on your highest-impact category this week.').slice(0, 500),
        category: ['transport', 'food', 'energy', 'general'].includes(item.category) ? item.category : 'general',
        estimatedWeeklySavingsKg: round2(
          Math.max(0.2, Math.min(500, Number(item.estimatedWeeklySavingsKg) || 2.5)),
        ),
        difficulty: ['Easy', 'Moderate', 'Ambitious'].includes(item.difficulty) ? item.difficulty : 'Easy',
        actionSteps: (Array.isArray(item.actionSteps) ? item.actionSteps : ['Start with one small swap this week.'])
          .slice(0, 5)
          .map((s) => String(s).slice(0, 200)),
      }));

      return res.json({ recommendations: sanitized });
    } catch (error) {
      return handleGeminiApiError(res, error, 'AI Recommendations');
    }
  });

  // Objective 3: Grounded Sustainability Coach Q&A
  app.post('/api/ai/coach', async (req: Request, res: Response) => {
    const parsed = coachSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid sustainability question.' });
    }

    const { question, contextSummary } = parsed.data;
    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a concise, practical personal sustainability coach inside EcoTrack. Answer in 2-4 crisp sentences with concrete numbers when helpful. Reference the user footprint context if provided. Use plain prose (no markdown headers).',
        input: contextSummary
          ? `User Footprint Context:\n${contextSummary}\n\nUser Question: ${question}`
          : question,
        store: false,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        return res.status(502).json({ error: 'The AI coach returned an empty response.' });
      }
      return res.json({ answer });
    } catch (error) {
      return handleGeminiApiError(res, error, 'AI Coach');
    }
  });

  // --- Frontend Serving ---
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API route not found' });
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        return res.sendFile(indexFile);
      }
      return res.status(404).send('Build output not found. Run npm run build.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoTrack server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EcoTrack server:', err);
  process.exit(1);
});
