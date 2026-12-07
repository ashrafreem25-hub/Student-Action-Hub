import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedApiKey: string | null = null;
let cachedAiClient: GoogleGenAI | null = null;

function getAiClient(apiKey: string): GoogleGenAI {
  if (cachedAiClient && cachedApiKey === apiKey) {
    return cachedAiClient;
  }
  cachedApiKey = apiKey;
  cachedAiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedAiClient;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function parseAssistantJson(rawText: string) {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  let jsonCandidate = cleaned;
  if (!jsonCandidate.startsWith('{')) {
    const match = jsonCandidate.match(/\{[\s\S]*\}/);
    if (match) {
      jsonCandidate = match[0];
    }
  }

  const parsed = JSON.parse(jsonCandidate) as {
    heading?: string;
    explanation?: string;
    items?: unknown[];
  };

  return {
    heading: typeof parsed.heading === 'string' && parsed.heading.trim() ? parsed.heading.trim() : 'Action plan',
    explanation:
      typeof parsed.explanation === 'string' && parsed.explanation.trim()
        ? parsed.explanation.trim()
        : 'Here is your plan:',
    items: Array.isArray(parsed.items) ? parsed.items : [],
  };
}

function formatCompactCourses(courses: unknown): string {
  if (!Array.isArray(courses) || courses.length === 0) return 'None';
  return courses
    .map((c: Record<string, unknown>) => `${c.course}: ${c.mark}% mark, ${c.onTimeRate}% on-time`)
    .join('; ');
}

function formatCompactEmails(emails: unknown): string {
  if (!Array.isArray(emails) || emails.length === 0) return 'None';
  return emails
    .slice(0, 5)
    .map(
      (e: Record<string, unknown>) =>
        `[${e.id}] ${e.subject} | ${e.extractedCourse || e.course || 'General'} | ${e.extractedDeadline || e.deadline || 'TBD'} | ${e.extractedAction || e.action || ''} | ${String(e.excerpt || e.body || '').slice(0, 80)}`
    )
    .join('\n');
}

function formatCompactTasks(tasks: unknown): string {
  if (!Array.isArray(tasks) || tasks.length === 0) return 'None';
  return tasks
    .slice(0, 10)
    .map(
      (t: Record<string, unknown>) =>
        `- ${t.title} (${t.course}, ${t.dueDate}, ${t.status}${t.isOverdue ? ', OVERDUE' : ''})`
    )
    .join('\n');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai-assistant', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
        res.status(503).json({ error: 'Gemini API key is not configured.' });
        return;
      }

      const { mode, customPrompt, history, student, emails, tasks, fastOnly } = req.body || {};
      const ai = getAiClient(apiKey);

      const modeInstructions: Record<string, string> = {
        todo: 'Create a prioritized To-do list (3 tasks) from the student emails and pending deadlines.',
        summary: 'Create a short Summary (3 key items) of the most important required actions and deadlines.',
        schedule: 'Create a 7-day Schedule (Oct 04 to Oct 11) with daily action blocks for upcoming deadlines.',
        study_plan:
          'Create a Study plan from marks and on-time rates. Weak courses (<60% mark or <60% on-time) get priority blocks.',
      };

      const taskInstruction =
        customPrompt && !mode
          ? customPrompt
          : (typeof mode === 'string' && modeInstructions[mode]) || customPrompt || modeInstructions.todo;

      const historyList = Array.isArray(history) ? history.slice(-10) : [];
      const historyTranscript =
        historyList.length > 0
          ? historyList
              .map(
                (m: { role?: string; text?: string }) =>
                  `${m.role === 'assistant' ? 'A' : 'U'}: ${String(m.text || '').trim().slice(0, 160)}`
              )
              .join('\n')
          : 'None';

      const promptText = `Student: ${student?.name || 'Student'} (${student?.year || ''}, GPA ${student?.gpa ?? ''})
Courses: ${formatCompactCourses(student?.courses)}
Emails:
${formatCompactEmails(emails)}
Tasks:
${formatCompactTasks(tasks)}
History:
${historyTranscript}

Request: ${taskInstruction}`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          heading: {
            type: Type.STRING,
            description: 'Short heading (max 5 words)',
          },
          explanation: {
            type: Type.STRING,
            description: 'One concise sentence (max 10 words)',
          },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                course: { type: Type.STRING },
                dueDate: { type: Type.STRING },
                actionDetail: { type: Type.STRING },
                sourceEmailId: { type: Type.STRING },
                sourceEmailSubject: { type: Type.STRING },
              },
              required: ['title', 'course', 'dueDate', 'actionDetail'],
            },
          },
        },
        required: ['heading', 'explanation', 'items'],
      };

      const systemInstruction =
        'Calm concise university assistant. Keep titles <=4 words, actionDetail 2-4 words, return 2-4 items max unless asked for fewer. Include matching sourceEmailId/sourceEmailSubject when relevant.';

      const attempts: { model: string; thinkingLevel: ThinkingLevel; timeoutMs: number }[] = fastOnly
        ? [{ model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 3500 }]
        : [
            { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 3500 },
            { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 4200 },
          ];

      let lastErr: unknown = null;
      let parsedDraft: ReturnType<typeof parseAssistantJson> | null = null;

      for (const attempt of attempts) {
        if (res.writableEnded || res.socket?.destroyed) {
          break;
        }
        const controller = new AbortController();
        const abortOnClose = () => {
          if (!res.writableFinished && res.socket?.destroyed) {
            controller.abort();
          }
        };
        res.once('close', abortOnClose);

        try {
          const response = await withTimeout(
            ai.models.generateContent({
              model: attempt.model,
              contents: promptText,
              config: {
                abortSignal: controller.signal,
                systemInstruction,
                thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
                responseMimeType: 'application/json',
                responseSchema,
              },
            }),
            attempt.timeoutMs,
            attempt.model
          );

          const rawText = response.text;
          if (!rawText) {
            throw new Error(`Empty response from ${attempt.model}`);
          }

          parsedDraft = parseAssistantJson(rawText);
          break;
        } catch (err) {
          controller.abort();
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          console.warn(`[AI Assistant] ${attempt.model} failed:`, msg);
          if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
            break;
          }
        } finally {
          res.off('close', abortOnClose);
        }
      }

      if (res.writableEnded || res.headersSent) {
        return;
      }

      if (!parsedDraft) {
        throw lastErr instanceof Error ? lastErr : new Error('AI generation failed');
      }

      res.json({
        source: 'AI assistant',
        draft: parsedDraft,
      });
    } catch (err) {
      if (res.writableEnded || res.headersSent) return;
      const message = err instanceof Error ? err.message : 'AI generation failed';
      console.warn('[AI Assistant Backend Notice]:', message);
      const isRateLimit =
        message.includes('429') ||
        message.toLowerCase().includes('rate') ||
        message.toLowerCase().includes('quota') ||
        message.toLowerCase().includes('resource_exhausted');
      res.status(isRateLimit ? 429 : 500).json({ error: message, isRateLimit });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
