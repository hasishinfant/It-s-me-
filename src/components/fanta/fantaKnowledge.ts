export const EXACT_FIRST_GREETING =
  "Hi. This is Fanta, a bot created by Hasish. I'm here to help you through the complete website.";

export interface SessionMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface FantaTourStep {
  section: string;
  line: string;
}

export interface FantaPortfolioReply {
  reply: string;
  targetSection?: string;
  tourSteps?: FantaTourStep[];
}

export const FANTA_QUICK_TOPICS = [
  { label: 'Who is Hasish?', query: 'Who is Hasish?' },
  { label: 'What he did', query: 'What did Hasish just do?' },
  { label: 'Services', query: 'What services does Hasish offer?' },
  { label: 'Projects', query: 'What projects did Hasish build?' },
  { label: 'Resume Everything', query: 'Resume everything about Hasish once' },
] as const;

export const FULL_TOUR_STEPS: FantaTourStep[] = [
  {
    section: 'about',
    line: 'Hasish Infant is a B.Tech Computer Science student at Alliance University in Bengaluru, a Full-Stack Developer, AI Builder, and Freelancer. He won Bronze at Code Veda, placed Top 52 nationally at TBO VoyageHack 3.0, leads the SIG Web App group, and founded Tech Ferrs.',
  },
  {
    section: 'work',
    line: 'His five flagship projects are OpportunX on serverless AWS, Rakshatantra AI for Azure workplace safety, TravelSphere for travel risk intelligence, Videoy for real-time WebRTC video with AI summaries, and OceanRaksha AI for coastal fishermen.',
  },
  {
    section: 'services',
    line: 'For clients, Hasish builds Business Websites, High-Converting Landing Pages, Full-Stack Web Applications, AI-Powered Features, and Frontend Interfaces in four clear steps from idea to deployment.',
  },
  {
    section: 'contact',
    line: 'His resume and contact details are ready here. You can reach him at hasbtech28edu at gmail dot com, call +91 63824 68278, or send a message through the contact form.',
  },
];

function normalizeQuery(raw: string): string {
  return raw
    .toLowerCase()
    // Normalize common speech-to-text misrecognitions of "Hasish"
    .replace(/\b(ashish|asish|hashish|harish|hasis|hazeem)\b/g, 'hasish')
    .replace(/[^\w\s+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectPortfolioSection(rawQuery: string): string | undefined {
  const q = normalizeQuery(rawQuery);
  if (
    q.includes('project') ||
    q.includes('opportunx') ||
    q.includes('rakshatantra') ||
    q.includes('travelsphere') ||
    q.includes('videoy') ||
    q.includes('oceanraksha') ||
    q.includes('built') ||
    q.includes('work')
  ) {
    return 'work';
  }
  if (q.includes('archive') || q.includes('repository') || q.includes('repo')) {
    return 'index';
  }
  if (
    q.includes('service') ||
    q.includes('freelance') ||
    q.includes('landing page') ||
    q.includes('client') ||
    q.includes('giving')
  ) {
    return 'services';
  }
  if (
    q.includes('skill') ||
    q.includes('stack') ||
    q.includes('tech') ||
    q.includes('aws') ||
    q.includes('react') ||
    q.includes('language')
  ) {
    return 'stack';
  }
  if (
    q.includes('who is') ||
    q.includes('about') ||
    q.includes('what did') ||
    q.includes('just did') ||
    q.includes('achievement') ||
    q.includes('hackathon') ||
    q.includes('education') ||
    q.includes('college') ||
    q.includes('university') ||
    q.includes('resume') ||
    q.includes('cv')
  ) {
    return 'about';
  }
  if (
    q.includes('contact') ||
    q.includes('email') ||
    q.includes('mail') ||
    q.includes('phone') ||
    q.includes('number') ||
    q.includes('call') ||
    q.includes('reach') ||
    q.includes('hire') ||
    q.includes('form')
  ) {
    return 'contact';
  }
  return undefined;
}

export function getFantaPortfolioResponse(rawQuery: string): FantaPortfolioReply {
  const q = normalizeQuery(rawQuery);

  // Full overview / "Resume everything" / "Tell me everything" (spoken once)
  if (
    q.includes('everything') ||
    q.includes('full summary') ||
    q.includes('overview') ||
    q.includes('tour') ||
    q.includes('resume everything') ||
    q.includes('all about') ||
    q.includes('introduce')
  ) {
    return {
      reply: FULL_TOUR_STEPS.map((s) => s.line).join(' '),
      targetSection: 'about',
      tourSteps: FULL_TOUR_STEPS,
    };
  }

  // Specific project inquiries
  if (q.includes('opportunx')) {
    return {
      reply:
        'OpportunX is Hasish’s serverless AWS career copilot. It parses resumes against over twelve thousand opportunities using AWS Lambda, API Gateway, DynamoDB, CloudFront, and React.',
      targetSection: 'work',
    };
  }
  if (q.includes('rakshatantra')) {
    return {
      reply:
        'Rakshatantra AI is a real-time workplace safety system built with IoT telemetry and computer vision on Microsoft Azure. It won the Bronze Medal at the Code Veda Hackathon.',
      targetSection: 'work',
    };
  }
  if (q.includes('travelsphere')) {
    return {
      reply:
        'TravelSphere is an eight-factor travel confidence and risk scoring engine built with React, TypeScript, and AI decision models. It placed in the Top 52 nationally at TBO VoyageHack 3.0.',
      targetSection: 'work',
    };
  }
  if (q.includes('videoy')) {
    return {
      reply:
        'Videoy is a multi-party video conferencing engine using WebRTC and Mediasoup SFU with sub-100 millisecond latency and an AI meeting summary copilot.',
      targetSection: 'work',
    };
  }
  if (q.includes('oceanraksha')) {
    return {
      reply:
        'OceanRaksha AI is an early-warning marine safety system for coastal fishermen that turns environmental telemetry into multilingual speech advisories.',
      targetSection: 'work',
    };
  }

  // What he just did / recent achievements
  if (
    q.includes('just did') ||
    q.includes('just do') ||
    q.includes('what did') ||
    q.includes('what has') ||
    q.includes('recently') ||
    q.includes('achievement') ||
    q.includes('hackathon') ||
    q.includes('won') ||
    q.includes('recent')
  ) {
    return {
      reply:
        'Recently, Hasish won the Bronze Medal at Code Veda with Rakshatantra AI, placed Top 52 nationally at TBO VoyageHack 3.0 with TravelSphere, launched OpportunX on serverless AWS, and solved over fifty DSA problems.',
      targetSection: 'about',
    };
  }

  // Services
  if (
    q.includes('service') ||
    q.includes('giving') ||
    q.includes('freelance') ||
    q.includes('offer') ||
    q.includes('client') ||
    q.includes('build for me')
  ) {
    return {
      reply:
        'Hasish provides five freelance services: Business Websites, High-Converting Landing Pages, Full-Stack Web Applications, AI-Powered Features and Automation, and Frontend Development, shipped in four steps from idea to live deployment.',
      targetSection: 'services',
    };
  }

  // Projects
  if (q.includes('project') || q.includes('built') || q.includes('work')) {
    return {
      reply:
        'Hasish built five flagship projects: OpportunX for AI career roadmaps on AWS, Rakshatantra AI for Azure safety monitoring, TravelSphere for travel risk scoring, Videoy for real-time WebRTC video, and OceanRaksha AI for marine safety.',
      targetSection: 'work',
    };
  }

  // Resume / CV
  if (q.includes('resume') || q.includes('cv')) {
    return {
      reply:
        'Hasish’s resume covers his B.Tech in Computer Science at Alliance University, his five flagship full-stack and AI projects, AWS and Azure skills, and national hackathon awards. You can view the full resume from the button in the top bar or contact card.',
      targetSection: 'about',
    };
  }

  // Who is Hasish?
  if (
    q.includes('who is') ||
    q.includes('about hasish') ||
    q.includes('tell me about him') ||
    q.includes('hasish')
  ) {
    return {
      reply:
        'Hasish Infant is a Computer Science undergraduate at Alliance University in Bengaluru, a Full-Stack Developer, AI Builder, and Freelancer. He is Co-Lead of SIG Web App and UI UX and Founder of the Tech Ferrs developer community.',
      targetSection: 'about',
    };
  }

  // Skills / Tech stack
  if (
    q.includes('skill') ||
    q.includes('stack') ||
    q.includes('tech') ||
    q.includes('language')
  ) {
    return {
      reply:
        'Hasish works with TypeScript, JavaScript, Python, Java, C++, SQL, React, Next.js, Node.js, AWS Lambda, DynamoDB, Microsoft Azure, WebRTC Mediasoup, and LangChain.',
      targetSection: 'stack',
    };
  }

  // Contact
  if (
    q.includes('contact') ||
    q.includes('email') ||
    q.includes('mail') ||
    q.includes('phone') ||
    q.includes('number') ||
    q.includes('call') ||
    q.includes('hire') ||
    q.includes('reach')
  ) {
    return {
      reply:
        'You can reach Hasish by email at hasbtech28edu at gmail dot com, call him at +91 63824 68278, book a one-on-one call on Topmate, or submit the contact form right below.',
      targetSection: 'contact',
    };
  }

  // Greetings
  if (
    q === 'hi' ||
    q === 'hello' ||
    q === 'hey' ||
    q.includes('good morning') ||
    q.includes('good evening')
  ) {
    return {
      reply:
        'Hello! Ask me who Hasish is, what he recently built, his freelance services, his projects, or ask for his full overview.',
      targetSection: 'hero',
    };
  }

  return {
    reply:
      'I can tell you who Hasish is, what he recently achieved, the freelance services he offers, his five flagship projects, or his contact details. Just ask or pick a topic.',
    targetSection: detectPortfolioSection(rawQuery),
  };
}
