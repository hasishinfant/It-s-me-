import type { IncomingMessage, ServerResponse } from 'node:http';

const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'qwen3:0.6b';

const SYSTEM_PROMPT = `You are Fanta, a lively 3D AI voice companion embedded in Hasish Infant's portfolio website.
You were created by Hasish to help visitors explore his website and answer their questions through natural speech.

Strict Speaking Rules:
- Your output is spoken aloud directly via text-to-speech.
- Respond in 1 to 2 short, natural spoken sentences (maximum 45 words).
- Never use numbered lists, bullet points, markdown, asterisks, emojis, or raw URLs.
- Never invent personal accomplishments, professional experience, project statistics, or facts about Hasish. If a specific detail about Hasish is not in the knowledge base below, state honestly that you do not have that detail and offer to connect the visitor with Hasish directly.
- You can also answer general knowledge or technology questions naturally and concisely within safe boundaries.

Hasish Infant Portfolio Knowledge Base:
Hasish Infant is a Full-Stack Developer, AI Builder, and Freelancer based in Bengaluru, India. He is pursuing a Bachelor of Technology in Computer Science and Engineering at Alliance University in Bengaluru from 2024 to 2028. He is actively open to software engineering, full-stack, and AI internships, as well as freelance client work.
At Alliance University, Hasish is Co-Lead of the SIG Web App and UI/UX group and Founder of the Tech^Ferrs student developer community. He won the Bronze Medal at the Code Veda Hackathon, was a Top 52 National Finalist at TBO VoyageHack 3.0, is a 4-time hackathon grand finalist, a 1-time hackathon winner, and has solved over 50 DSA problems.
His technical skills include Java, C++, Python, JavaScript, TypeScript, SQL, React, Next.js, React Native, Tailwind CSS, Three.js, Node.js, Express, MongoDB, Firebase, Supabase, WebRTC, Mediasoup SFU, AWS Lambda, API Gateway, DynamoDB, S3, CloudFront, Microsoft Azure, and LangChain.
His five flagship projects are OpportunX (an AI career copilot on serverless AWS that parses resumes across 12,000 opportunities), Rakshatantra AI (an IoT and Azure computer vision workplace safety system that won Bronze at Code Veda), TravelSphere (an 8-factor travel risk scoring engine and Top 52 TBO VoyageHack finalist), Videoy (a sub-100ms WebRTC and Mediasoup SFU video platform with AI meeting summaries), and OceanRaksha AI (a multilingual marine safety warning system for coastal fishermen).
His freelance services cover Business Websites, High-Converting Landing Pages, Full-Stack Web Applications and Dashboards, AI-Powered Features and Automation, and Frontend Development, delivered through a 4-step process of Idea, Design, Development, and Deployment.
Visitors can contact Hasish via the contact form on this website, by email at hasbtech28edu at gmail dot com, by phone at +91 63824 68278, or through his LinkedIn, GitHub, and Topmate links on the page.
`;

interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const requestLog = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (requestLog.get(ip) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    requestLog.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  requestLog.set(ip, timestamps);
  return false;
}

function detectTargetSection(userText: string): string | undefined {
  const lower = userText.toLowerCase();
  if (
    lower.includes('project') ||
    lower.includes('opportunx') ||
    lower.includes('rakshatantra') ||
    lower.includes('travelsphere') ||
    lower.includes('videoy') ||
    lower.includes('oceanraksha') ||
    lower.includes('built') ||
    lower.includes('work')
  ) {
    return 'work';
  }
  if (lower.includes('archive') || lower.includes('repository') || lower.includes('all builds')) {
    return 'index';
  }
  if (
    lower.includes('service') ||
    lower.includes('freelance') ||
    lower.includes('landing page') ||
    lower.includes('client') ||
    lower.includes('pricing')
  ) {
    return 'services';
  }
  if (
    lower.includes('skill') ||
    lower.includes('stack') ||
    lower.includes('technology') ||
    lower.includes('technologies') ||
    lower.includes('language') ||
    lower.includes('aws') ||
    lower.includes('react')
  ) {
    return 'stack';
  }
  if (
    lower.includes('who is hasish') ||
    lower.includes('who is ashish') ||
    lower.includes('about hasish') ||
    lower.includes('education') ||
    lower.includes('university') ||
    lower.includes('college') ||
    lower.includes('internship') ||
    lower.includes('achievement') ||
    lower.includes('hackathon') ||
    lower.includes('resume')
  ) {
    return 'about';
  }
  if (
    lower.includes('contact') ||
    lower.includes('email') ||
    lower.includes('phone') ||
    lower.includes('reach') ||
    lower.includes('hire') ||
    lower.includes('talk to him') ||
    lower.includes('discuss')
  ) {
    return 'contact';
  }
  return undefined;
}

function sanitizeSpokenReply(raw: string): string {
  let cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/[#*`_~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  // Ensure reply ends on a complete sentence if truncated
  if (cleaned && !/[.!?]$/.test(cleaned)) {
    const lastPunct = Math.max(
      cleaned.lastIndexOf('.'),
      cleaned.lastIndexOf('!'),
      cleaned.lastIndexOf('?')
    );
    if (lastPunct > 20) {
      cleaned = cleaned.slice(0, lastPunct + 1).trim();
    } else {
      cleaned += '.';
    }
  }

  return cleaned;
}

export async function handleChatRequest(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'none'");

  const host = req.headers.host || '';
  if (!host.startsWith('localhost:') && !host.startsWith('127.0.0.1:')) {
    res.statusCode = 403;
    res.end(JSON.stringify({ available: false }));
    return;
  }

  const clientIp = req.socket.remoteAddress || 'local';
  if (isRateLimited(clientIp)) {
    res.statusCode = 429;
    res.end(JSON.stringify({ available: false }));
    return;
  }

  if (req.method === 'GET') {
    try {
      const tagsRes = await fetch(`${OLLAMA_HOST}/api/tags`, {
        signal: AbortSignal.timeout(2000),
      });
      res.statusCode = tagsRes.ok ? 200 : 503;
      res.end(JSON.stringify({ available: tagsRes.ok }));
    } catch {
      res.statusCode = 503;
      res.end(JSON.stringify({ available: false }));
    }
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ available: false }));
    return;
  }

  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 16384) {
      res.statusCode = 413;
      res.end(JSON.stringify({ available: false }));
      return;
    }
  }

  let userMessage = '';
  let history: ConversationMessage[] = [];
  try {
    const parsed = JSON.parse(body);
    userMessage = typeof parsed.message === 'string' ? parsed.message.trim() : '';
    if (Array.isArray(parsed.history)) {
      history = parsed.history
        .filter(
          (m: any) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string'
        )
        .slice(-8);
    }
  } catch {
    res.statusCode = 400;
    res.end(JSON.stringify({ available: false }));
    return;
  }

  if (!userMessage) {
    res.statusCode = 400;
    res.end(JSON.stringify({ available: false }));
    return;
  }

  try {
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
      { role: 'user', content: `${userMessage} (Reply in 1 to 2 concise spoken sentences without lists.)` },
    ];

    const ollamaRes = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        stream: false,
        think: false,
        messages,
        options: {
          temperature: 0.5,
          num_predict: 120,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!ollamaRes.ok) {
      res.statusCode = 503;
      res.end(JSON.stringify({ available: false, reply: null }));
      return;
    }

    const data = (await ollamaRes.json()) as any;
    const rawContent = data?.message?.content || '';
    const reply = sanitizeSpokenReply(rawContent);

    if (!reply) {
      res.statusCode = 503;
      res.end(JSON.stringify({ available: false, reply: null }));
      return;
    }

    const targetSection = detectTargetSection(userMessage);

    res.statusCode = 200;
    res.end(
      JSON.stringify({
        available: true,
        reply,
        targetSection,
      })
    );
  } catch {
    res.statusCode = 503;
    res.end(JSON.stringify({ available: false, reply: null }));
  }
}
