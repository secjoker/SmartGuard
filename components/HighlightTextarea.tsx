
import React, { useRef, useState, useCallback } from 'react';
import { PiiType, PII_LABELS } from '../types';

interface Props extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
  settings: Record<PiiType, boolean>;
}

interface TooltipState {
  x: number;
  y: number;
  type: PiiType;
  confidence: number;
  text: string;
}

// Comprehensive list of secret patterns derived from standard security lists
// Focused on high-confidence prefixes to minimize false positives
const SECRET_PATTERNS_SOURCES = [
  // --- Cloud & Infrastructure ---
  // AWS Access Key ID
  // Covers Standard (AKIA), Temp (ASIA), GovCloud, etc.
  /(?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}/.source,
  // AWS MWS Key
  /amzn\.mws\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.source,
  // Alibaba Access Key ID
  /LTAI[a-z0-9]{20}/.source,
  // Google API Key
  /AIza[0-9A-Za-z_\\-]{35}/.source,
  // Google OAuth Access Token
  /ya29\.[0-9A-Za-z_\\-]+/.source,
  // Google Service Account (JSON snippet)
  /"type":\s*"service_account"/.source,
  // Heroku API Key
  /[hH][eE][rR][oO][kK][uU].{0,30}[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}/.source,
  // Firebase API Key
  /firebase_api_key=['"][0-9a-zA-Z_\\-]{39}['"]/.source,
  // Databricks API Key
  /dapi[a-h0-9]{32}/.source,
  // Dynatrace API Key
  /dt0c01\.[a-zA-Z0-9]{24}\.[a-z0-9]{64}/.source,
  // New Relic (User/Ingest)
  /NRAK-[A-Z0-9]{27}|NRJS-[a-f0-9]{19}/.source,

  // --- Code Repositories & SaaS ---
  // GitHub Tokens (Personal, OAuth, App, Server, Refresh)
  /(?:ghp|gho|ghu|ghs|ghr)_[0-9a-zA-Z]{36,76}/.source,
  // GitHub Fine-Grained PAT
  /github_pat_[0-9a-zA-Z_]{82}/.source,
  // GitLab PAT
  /glpat-[0-9a-zA-Z\-]{20}/.source,
  // GitLab Pipeline Trigger
  /glptt-[0-9a-f]{40}/.source,
  // NPM Access Token
  /npm_[a-zA-Z0-9]{36}/.source,
  // Postman API Key
  /PMAK-[a-fA-F0-9]{24}-[a-fA-F0-9]{34}/.source,
  // Typeform API Key
  /tfp_[a-z0-9_\.=\-]{59}/.source,
  
  // --- AI & Data Services ---
  // OpenAI API Key (sk-...)
  /sk-[A-Za-z0-9]{48}/.source,
  // HuggingFace (hf_...)
  /hf_[a-zA-Z0-9]{34}/.source,
  
  // --- Social & Messaging ---
  // Slack Token (User, Bot, Workspace)
  /xox[baprs]-[0-9a-zA-Z]{10,48}/.source,
  // Slack Webhook
  /https:\/\/hooks\.slack\.com\/services\/T[a-zA-Z0-9_]{10}\/B[a-zA-Z0-9_]{10}\/[a-zA-Z0-9_]{24}/.source,
  // Microsoft Teams Webhook
  /https:\/\/[a-z0-9]+\.webhook\.office\.com\/webhookb2\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}@[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/IncomingWebhook\/[0-9a-f]{32}\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/.source,
  // Facebook Access Token
  /EAACEdEose0cBA[0-9A-Za-z]+/.source,
  // Twitter/X OAuth/Secret
  /[tT][wW][iI][tT][tT][eE][rR](?:.{0,20})?['"][0-9a-z]{35,44}/.source,
  // Discord Token (approx: id.time.hmac)
  /[0-9a-zA-Z]{24}\.[0-9a-zA-Z]{6}\.[0-9a-zA-Z_-]{27}/.source,
  // Telegram Bot Token
  /[0-9]+:AA[0-9A-Za-z\\-_]{33}/.source,

  // --- Payment & Services ---
  // Stripe (Standard, Restricted, Live/Test)
  // Matches sk_live, sk_test, pk_live, pk_test, rk_live, rk_test
  /(?:sk|pk|rk)_(?:test|live)_[0-9a-zA-Z]{20,100}/.source,
  // Stripe Webhook Secret
  /whsec_[0-9a-zA-Z]{32,}/.source,
  
  // Square (Access Token, OAuth, API Key)
  /sq0csp-[ 0-9A-Za-z_\-]{43}|sqOatp-[0-9A-Za-z_\-]{22}|EAAAE[a-zA-Z0-9_-]{59}/.source,
  // PayPal Braintree
  /access_token\$production\$[0-9a-z]{16}\$[0-9a-f]{32}/.source,
  // Mailgun API Key
  /key-[0-9a-zA-Z]{32}/.source,
  // Mailchimp API Key
  /[0-9a-f]{32}-us[0-9]{1,2}/.source,
  // SendGrid API Key
  /SG\.[a-zA-Z0-9_\.\-]{66}/.source,
  // Sendinblue API Key
  /xkeysib-[a-f0-9]{64}-[a-zA-Z0-9]{16}/.source,
  
  // Twilio Account SID (AC...) & API Key (SK...)
  // Matches AC (Account), SK (Key), AP (App), MG (Messaging) followed by 32 hex chars
  /\b(?:AC|SK|AP|MG)[0-9a-fA-F]{32}\b/.source,
  
  // --- Cryptography & Security ---
  // Private Keys (RSA, DSA, EC, PGP, OpenSSH)
  /-----BEGIN (?:RSA|DSA|EC|PGP|OPENSSH) PRIVATE KEY/.source,
  // Bcrypt/Blowfish Hashes
  /\$2[abxyz]?\$[0-9]{2}\$[a-zA-Z0-9_/\.]*/.source,
  // JSON Web Token (JWT) - High confidence checks (header must be eyJ...)
  /eyJ[a-zA-Z0-9_\\-]{10,}\.eyJ[a-zA-Z0-9_\\-]{10,}\.[a-zA-Z0-9_\\-]{10,}/.source,
  // Basic Auth in URLs
  /:\/\/[a-zA-Z0-9]+:[a-zA-Z0-9]+@[a-zA-Z0-9]+\.[a-zA-Z]+/.source,
  
  // --- Generic Heuristics (Context-Aware) ---
  // 1. Quoted Assignments with HIGH-RISK keywords
  // Replaces broad "contains key" logic with specific keyword matching (snake_case or CamelCase)
  // Avoids matching 'keyboard', 'button_id' etc.
  // Matches: api_key, clientSecret, access_token, password, pwd, credential
  /(?:["']?\b(?:[aA][pP][iI][_\-]?[kK][eE][yY]|(?:[cC][lL][iI][eE][nN][tT]|[aA][pP][iI])[_\-]?[sS][eE][cC][rR][eE][tT]|(?:[aA][cC][cC][eE][sS][sS]|[rR][eE][fF][rR][eE][sS][hH]|[aA][uU][tT][hH]|[iI][dD])[_\-]?[tT][oO][kK][eE][nN]|[pP][aA][sS][sS][wW][oO][rR][dD]|[pP][wW][dD]|[cC][rR][eE][dD][eE][nN][tT][iI][aA][lL][sS]?)\b["']?)\s*[:=]\s*["'][A-Za-z0-9_\-\.\/=]{8,128}["']/.source,
  
  // 2. Unquoted assignments (stricter length and value requirements)
  // Ensures value is at least 20 chars and contains no spaces (to avoid natural language)
  /(?:["']?\b(?:[aA][pP][iI][_\-]?[kK][eE][yY]|(?:[cC][lL][iI][eE][nN][tT]|[aA][pP][iI])[_\-]?[sS][eE][cC][rR][eE][tT]|(?:[aA][cC][cC][eE][sS][sS]|[rR][eE][fF][rR][eE][sS][hH]|[aA][uU][tT][hH]|[iI][dD])[_\-]?[tT][oO][kK][eE][nN]|[pP][aA][sS][sS][wW][oO][rR][dD]|[pP][wW][dD]|[cC][rR][eE][dD][eE][nN][tT][iI][aA][lL][sS]?)\b["']?)\s*[:=]\s*(?!true\b|false\b|null\b|undefined\b|[0-9]+\b)[A-Za-z0-9_\-\.\/=]{20,128}\b/.source,

  // 3. Authorization Headers
  // Authorization: Bearer <token>
  /Authorization:\s*(?:Bearer|Basic|Digest|Token)\s+[A-Za-z0-9_\-\.\/=]{10,}/.source,
];

const PATTERNS: Partial<Record<PiiType, RegExp>> = {
  [PiiType.EMAIL]: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  
  // Enhanced Phone Regex
  // 1. NANP (North America): Covers (555) 123-4567, 555-123-4567, 1-555-123-4567, +1-555-123-4567
  // 2. International (E.164): Starts with + or 00. Supports variable country code and groupings (e.g. +44 20 1234 5678).
  // 3. UK/Domestic Mobile: Covers common non-international formats like 07xxx xxxxxx.
  [PiiType.PHONE]: /(?:\b(?:\+?1[-.\s]?)?\(?[2-9]\d{2}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b)|(?:\b(?:\+|00)[1-9]\d{0,3}[-.\s]?(?:(?:\d{1,4}|\(\d{1,4}\))[-.\s]?){2,}\d{2,}\b)|(?:\b07\d{3}[-.\s]?\d{6}\b)/g,
  
  [PiiType.SSN]: /\b\d{3}-\d{2}-\d{4}\b/g,
  
  // Enhanced Credit Card Regex
  // Covers: 
  // - Visa (4xxx)
  // - MasterCard (51-55, 2221-2720)
  // - Amex (34, 37)
  // - Discover (6011, 65, 644-649)
  // - Diners Club (300-305, 36, 38)
  // - JCB (35xx, 2131, 1800)
  // Robustly handles spaces and dashes between digits.
  [PiiType.CREDIT_CARD]: /\b(?:4\d{3}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{1,4}|(?:5[1-5]\d{2}|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}|3[47]\d{2}[\s-]?\d{6}[\s-]?\d{5}|3(?:0[0-5]|[68]\d)\d[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{2}|6(?:011|5\d{2}|4[4-9]\d)[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}|(?:2131|1800|35\d{3})[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4})\b/g,

  [PiiType.OTHER]: new RegExp(SECRET_PATTERNS_SOURCES.join('|'), 'g'),
};

const getConfidence = (type: PiiType): number => {
  // Regex matches are deterministic, but patterns vary in specificity.
  // We assign high confidence to specific formats and slightly lower to generic ones.
  switch(type) {
    case PiiType.CREDIT_CARD: return 0.98; // High, but Luhn check not in regex
    case PiiType.EMAIL: return 0.99;
    case PiiType.SSN: return 0.95;
    case PiiType.PHONE: return 0.85; // Phone formats are messy
    case PiiType.OTHER: return 0.90; // Secret patterns are fairly specific
    default: return 0.90;
  }
};

export const HighlightTextarea: React.FC<Props> = ({ 
  value, 
  onChange, 
  settings, 
  className = '', 
  placeholder,
  ...props 
}) => {
  const backdropRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const handleScroll = () => {
    if (backdropRef.current && textareaRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!textareaRef.current) return;

    // Hit-testing trick:
    // The textarea is on top (z-10) and blocks mouse events to the backdrop (z-0).
    // To detect which highlighted span is under the mouse, we momentarily
    // disable pointer events on the textarea, check the element at the mouse point,
    // and then restore pointer events.
    const prevPointerEvents = textareaRef.current.style.pointerEvents;
    textareaRef.current.style.pointerEvents = 'none';
    
    const element = document.elementFromPoint(e.clientX, e.clientY);
    
    textareaRef.current.style.pointerEvents = prevPointerEvents;

    if (element instanceof HTMLElement && element.hasAttribute('data-pii-type')) {
      const type = element.getAttribute('data-pii-type') as PiiType;
      const confidence = parseFloat(element.getAttribute('data-pii-confidence') || '0');
      
      // Position tooltip relative to the element to avoid jitter
      const rect = element.getBoundingClientRect();
      
      // Only update if we moved to a different element to minimize re-renders
      setTooltip(prev => {
        // Update position if the element moved (e.g. scroll), but keep stable if mouse just moves inside
        if (prev && prev.x === rect.left + rect.width / 2 && prev.y === rect.top) {
          return prev;
        }
        return {
          x: rect.left + rect.width / 2,
          y: rect.top,
          type,
          confidence,
          text: element.textContent || ''
        };
      });
    } else {
      setTooltip(null);
    }
  }, []);

  const handleMouseLeave = () => {
    setTooltip(null);
  };

  const renderHighlights = () => {
    if (!value) return <span className="text-slate-400 pointer-events-none select-none">{placeholder}</span>;

    type Match = { start: number; end: number; type: PiiType };
    let matches: Match[] = [];

    (Object.keys(PATTERNS) as PiiType[]).forEach(type => {
      if (!settings[type]) return;
      const regex = PATTERNS[type];
      if (!regex) return;

      // Ensure we create a new RegExp with global flag for stateful iteration
      const re = new RegExp(regex.source, 'g');
      let match;
      while ((match = re.exec(value)) !== null) {
        matches.push({
          start: match.index,
          end: match.index + match[0].length,
          type: type
        });
      }
    });

    matches.sort((a, b) => a.start - b.start);

    // Remove overlaps
    const filteredMatches: Match[] = [];
    let lastEnd = 0;
    matches.forEach(m => {
      if (m.start >= lastEnd) {
        filteredMatches.push(m);
        lastEnd = m.end;
      }
    });

    const nodes = [];
    let cursor = 0;

    filteredMatches.forEach((m, i) => {
      if (m.start > cursor) {
        nodes.push(value.slice(cursor, m.start));
      }

      let colorClass = 'bg-slate-200/50';
      switch(m.type) {
          case PiiType.EMAIL: colorClass = 'bg-blue-100/60 text-blue-800/70 border-b border-blue-200'; break;
          case PiiType.PHONE: colorClass = 'bg-green-100/60 text-green-800/70 border-b border-green-200'; break;
          case PiiType.CREDIT_CARD: colorClass = 'bg-pink-100/60 text-pink-800/70 border-b border-pink-200'; break;
          case PiiType.SSN: colorClass = 'bg-purple-100/60 text-purple-800/70 border-b border-purple-200'; break;
          case PiiType.OTHER: colorClass = 'bg-red-100/60 text-red-800/70 border-b border-red-300/50'; break;
          default: colorClass = 'bg-yellow-100/60 border-b border-yellow-200';
      }

      const confidence = getConfidence(m.type);

      nodes.push(
        <span 
          key={`${m.start}-${i}`} 
          className={`${colorClass} rounded-sm pointer-events-auto cursor-help transition-colors hover:bg-opacity-100`}
          data-pii-type={m.type}
          data-pii-confidence={confidence}
        >
          {value.slice(m.start, m.end)}
        </span>
      );
      cursor = m.end;
    });

    if (cursor < value.length) {
      nodes.push(value.slice(cursor));
    }

    if (value.endsWith('\n')) {
       nodes.push(<br key="newline" />);
    }

    return nodes;
  };

  return (
    <div 
      className={`relative w-full h-full overflow-hidden ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Minimalist "Pill" Tooltip */}
      {tooltip && (
        <div 
          className="fixed z-50 flex items-center gap-2 px-2.5 py-1 bg-slate-900/95 backdrop-blur-sm text-white rounded shadow-xl pointer-events-none transform -translate-x-1/2 -translate-y-full mt-[-6px] border border-slate-700/50 animate-fade-in"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold text-[10px] tracking-wider uppercase text-slate-300">
              {PII_LABELS[tooltip.type]}
            </span>
            <span className={`text-[10px] font-mono font-semibold ${
              tooltip.confidence >= 0.9 ? 'text-emerald-400' : 
              tooltip.confidence >= 0.8 ? 'text-amber-400' : 'text-slate-400'
            }`}>
              {Math.floor(tooltip.confidence * 100)}%
            </span>
          </div>
          
          {/* Arrow */}
          <div className="absolute bottom-[-4px] left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4px] border-t-slate-900/95"></div>
        </div>
      )}

      {/* Backdrop Layer */}
      <div 
        ref={backdropRef}
        className="absolute inset-0 pointer-events-none p-6 whitespace-pre-wrap break-words text-slate-800 leading-relaxed font-sans text-base overflow-hidden"
        style={{ paddingRight: '24px' }} // Compensate for scrollbar roughly
      >
        {renderHighlights()}
      </div>

      {/* Input Layer */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={onChange}
        onScroll={handleScroll}
        placeholder={placeholder}
        className="relative z-10 w-full h-full bg-transparent text-transparent caret-indigo-600 resize-none focus:outline-none p-6 whitespace-pre-wrap break-words leading-relaxed font-sans text-base placeholder:text-slate-400 placeholder:font-normal transition-colors"
        spellCheck={false}
        {...props}
      />
    </div>
  );
};
