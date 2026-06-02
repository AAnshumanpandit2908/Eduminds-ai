import React, { useState, useRef, useEffect, createContext, useContext } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import WelcomePage from './WelcomePage.jsx';
import { extractTextFromFile } from './utils/documentExtractor.js';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { NotFoundPage } from './components/ui/404-page-not-found.jsx';

/* ─────────────────────────────────────────────────────────────────
   THEME CONTEXT
───────────────────────────────────────────────────────────────── */
export const ThemeContext = createContext({ theme: 'dark', toggleTheme: () => {} });

/* ─────────────────────────────────────────────────────────────────
   GEMINI API
───────────────────────────────────────────────────────────────── */
async function callGeminiAPI(userMessage, chatHistory, analysisContext, apiKey) {
  const systemPrompt = `You are EduMind AI, a brilliant and friendly academic study assistant. 
You have deeply analyzed the following document and must answer questions about it accurately.

=== DOCUMENT ANALYSIS ===
Title: ${analysisContext.title}
Difficulty: ${analysisContext.difficulty}
Pages: ${analysisContext.pages}  |  Words: ${analysisContext.wordCount}  |  Read Time: ${analysisContext.readTime} min

Summary:
${analysisContext.summary}

Key Terms: ${analysisContext.keyTerms.join(', ')}

Topic Coverage:
${analysisContext.topics.map(t => `• ${t.label}: ${t.score}%`).join('\n')}

AI Insights:
${analysisContext.insights.map(i => `• ${i.text}`).join('\n')}
=== END OF ANALYSIS ===

=== FULL RAW DOCUMENT TEXT ===
${analysisContext.rawText}
=== END OF FULL TEXT ===

Instructions:
- Always answer based on the document context and full text above.
- Be concise, clear, and academically helpful.
- Use markdown formatting (bold, bullet points) when appropriate.
- If asked something not in the document, say so honestly and offer general guidance.`;

  // Build conversation history (skip the initial AI greeting, include rest)
  const history = chatHistory
    .slice(1) // skip initial greeting
    .map(m => ({
      role: m.role === 'ai' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

  const body = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: [
      ...history,
      { role: 'user', parts: [{ text: userMessage }] },
    ],
    generationConfig: {
      maxOutputTokens: 1024,
      temperature: 0.65,
    },
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.message || `API error ${res.status}`;
    throw new Error(msg);
  }

  const data = await res.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  const textPart = parts.find(p => !p.thought) || parts[0];
  return textPart?.text ?? '(No response received)';
}

/* ─────────────────────────────────────────────────────────────────
   MOCK AI DATA
───────────────────────────────────────────────────────────────── */
const generateMockAnalysis = (filename) => ({
  title: filename.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
  summary:
    'This paper presents a comprehensive study on the selected topic, exploring key theoretical frameworks and their practical applications. The authors examine multiple methodologies, compare empirical findings, and conclude with evidence-based recommendations for future research directions.',
  difficulty: 'Intermediate',
  pages: Math.floor(Math.random() * 20) + 8,
  wordCount: Math.floor(Math.random() * 5000) + 3000,
  readTime: Math.floor(Math.random() * 20) + 10,
  topics: [
    { label: 'Core Concepts',     score: 92 },
    { label: 'Methodology',       score: 78 },
    { label: 'Data Analysis',     score: 85 },
    { label: 'Literature Review', score: 70 },
    { label: 'Conclusions',       score: 88 },
  ],
  keyTerms: [
    'Theoretical Framework', 'Empirical Evidence', 'Research Methodology',
    'Quantitative Analysis', 'Peer Review', 'Statistical Significance',
    'Literature Review', 'Case Study',
  ],
  insights: [
    { icon: '📌', text: 'Strong theoretical foundation with 40+ cited sources.' },
    { icon: '⚠️', text: 'Section 3 uses advanced statistical models — review prerequisites first.' },
    { icon: '💡', text: 'Key finding: methodology outperforms existing baselines by 23%.' },
    { icon: '🎯', text: 'Recommended for students in Year 2+ of their program.' },
  ],
});

/* ─────────────────────────────────────────────────────────────────
   REAL AI DOCUMENT ANALYSIS
───────────────────────────────────────────────────────────────── */
async function generateRealAnalysis(file, apiKey) {
  const text = await extractTextFromFile(file);
  const truncatedText = text.slice(0, 20000);

  const prompt = `You are EduMind AI, an expert academic analyzer. Read the following document text and provide a structured analysis.
Document Text:
${truncatedText}`;

  const schema = {
    type: "OBJECT",
    properties: {
      title: { type: "STRING" },
      summary: { type: "STRING" },
      difficulty: { type: "STRING" },
      pages: { type: "INTEGER" },
      wordCount: { type: "INTEGER" },
      readTime: { type: "INTEGER" },
      keyTerms: { type: "ARRAY", items: { type: "STRING" } },
      topics: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            label: { type: "STRING" },
            score: { type: "INTEGER" }
          }
        }
      },
      insights: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            icon: { type: "STRING" },
            text: { type: "STRING" }
          }
        }
      }
    },
    required: ["title", "summary", "difficulty", "pages", "wordCount", "readTime", "keyTerms", "topics", "insights"]
  };

  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      maxOutputTokens: 4096,
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: schema
    },
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || 'Failed to analyze document');
  }

  const data = await res.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  const textPart = parts.find(p => !p.thought) || parts[0];
  let jsonString = textPart?.text || '{}';
  
  const startIndex = jsonString.indexOf('{');
  const endIndex = jsonString.lastIndexOf('}');
  if (startIndex !== -1 && endIndex !== -1) {
    jsonString = jsonString.substring(startIndex, endIndex + 1);
  }
  
  const parsedJson = JSON.parse(jsonString);
  return { ...parsedJson, rawText: truncatedText };
}

/* ─────────────────────────────────────────────────────────────────
   SVG ICONS
───────────────────────────────────────────────────────────────── */
const IconUpload = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-full h-full">
    <path strokeLinecap="round" strokeLinejoin="round"
      d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
  </svg>
);

const IconDoc = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-full h-full">
    <path strokeLinecap="round" strokeLinejoin="round"
      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
  </svg>
);

const IconSend = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
    <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
  </svg>
);

const IconSparkle = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
    <path fillRule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813A3.75 3.75 0 007.466 7.89l.813-2.846A.75.75 0 019 4.5zM18 1.5a.75.75 0 01.728.568l.258 1.036c.236.94.97 1.674 1.91 1.91l1.036.258a.75.75 0 010 1.456l-1.036.258c-.94.236-1.674.97-1.91 1.91l-.258 1.036a.75.75 0 01-1.456 0l-.258-1.036a2.625 2.625 0 00-1.91-1.91l-1.036-.258a.75.75 0 010-1.456l1.036-.258a2.625 2.625 0 001.91-1.91l.258-1.036A.75.75 0 0118 1.5z" clipRule="evenodd" />
  </svg>
);

const IconClose = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-full h-full">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const IconSun = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-full h-full">
    <circle cx="12" cy="12" r="4" />
    <path strokeLinecap="round" d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

const IconMoon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-full h-full">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
  </svg>
);

const IconKey = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-full h-full">
    <circle cx="8" cy="15" r="5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 9l9 9M18 9l3 3" />
  </svg>
);

const IconX = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────────
   API KEY MODAL
───────────────────────────────────────────────────────────────── */
function ApiKeyModal({ apiKey, onSave, onClose }) {
  const [value, setValue] = useState(apiKey || '');
  const { theme } = useContext(ThemeContext);

  const handleSave = (e) => {
    e.preventDefault();
    onSave(value.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className={`relative w-full max-w-md rounded-2xl p-6 shadow-2xl fade-up ${theme === 'light' ? 'bg-white border border-black/10' : 'border border-white/10'}`}
        style={theme === 'dark' ? { background: 'rgba(14,14,22,0.98)' } : {}}
      >
        {/* Top glow line */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-px"
          style={{ background: 'linear-gradient(90deg,transparent,rgba(0,212,255,0.6),transparent)' }} />

        <button onClick={onClose}
          className={`absolute top-3 right-3 w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${theme === 'light' ? 'text-gray-400 hover:text-gray-700 hover:bg-gray-100' : 'text-gray-500 hover:text-white hover:bg-white/10'}`}>
          <IconX />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00D4FF]/20 to-[#7C3AED]/20 border border-[#00D4FF]/20 flex items-center justify-center text-[#00D4FF]">
            <div className="w-5 h-5"><IconKey /></div>
          </div>
          <div>
            <h3 className={`font-bold text-base ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>Gemini API Key</h3>
            <p className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>Required for real AI responses</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className={`block text-xs font-semibold mb-1.5 ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`}>
              Your Gemini API Key
            </label>
            <input
              id="api-key-input"
              type="password"
              value={value}
              onChange={e => setValue(e.target.value)}
              placeholder="AIza..."
              className={`w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-colors font-mono ${
                theme === 'light'
                  ? 'bg-gray-50 border border-gray-200 focus:border-[#00D4FF]/60 text-gray-900 placeholder-gray-400'
                  : 'bg-white/5 border border-white/10 focus:border-[#00D4FF]/40 text-gray-200 placeholder-gray-600'
              }`}
            />
          </div>
          <p className={`text-xs leading-relaxed ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>
            Get a free key at{' '}
            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer"
              className="text-[#00D4FF] hover:underline">aistudio.google.com</a>.
            Your key is stored only in your browser's localStorage.
          </p>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                theme === 'light' ? 'border-gray-200 text-gray-600 hover:bg-gray-50' : 'border-white/10 text-gray-400 hover:bg-white/5'
              }`}>
              Cancel
            </button>
            <button id="api-key-save" type="submit"
              className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-all"
              style={{ background: 'linear-gradient(135deg,#00D4FF,#7C3AED)', boxShadow: '0 4px 15px rgba(0,212,255,0.3)' }}>
              Save Key
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   NAVBAR
───────────────────────────────────────────────────────────────── */
function Navbar({ hasFile, activeTab, setActiveTab, onOpenApiKey }) {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const tabs = hasFile
    ? [{ id: 'analysis', label: 'Analysis' }, { id: 'chat', label: 'AI Chat' }]
    : [];

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 border-b transition-colors ${
      theme === 'light'
        ? 'bg-white/90 border-black/[0.07] backdrop-blur-xl'
        : 'glass border-white/[0.06]'
    }`}>
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#00D4FF] to-[#7C3AED] flex items-center justify-center font-black text-white text-sm shadow-lg">
            E
          </div>
          <span className="font-bold text-base tracking-tight gradient-text hidden sm:block">
            EduMind.ai
          </span>
        </div>

        {/* Tabs */}
        {tabs.length > 0 && (
          <div className={`flex items-center gap-1 border rounded-xl p-1 ${
            theme === 'light' ? 'bg-gray-100 border-gray-200' : 'bg-white/[0.04] border-white/[0.07]'
          }`}>
            {tabs.map(t => (
              <button
                key={t.id}
                id={`tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={[
                  'px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200',
                  activeTab === t.id
                    ? 'bg-gradient-to-r from-[#00D4FF]/20 to-[#7C3AED]/20 text-[#00D4FF] border border-[#00D4FF]/30'
                    : theme === 'light' ? 'text-gray-500 hover:text-gray-800' : 'text-gray-400 hover:text-white',
                ].join(' ')}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Right controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* AI Ready badge */}
          <div className="hidden sm:flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00FF88] animate-pulse" />
            <span className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>AI Ready</span>
          </div>

          {/* API Key button (only show if not using .env) */}
          {!import.meta.env.VITE_GEMINI_API_KEY && (
            <button
              id="nav-api-key-btn"
              onClick={onOpenApiKey}
              title="Set Gemini API Key"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                theme === 'light'
                  ? 'text-gray-500 hover:text-[#00D4FF] hover:bg-[#00D4FF]/10 border border-gray-200'
                  : 'text-gray-400 hover:text-[#00D4FF] hover:bg-[#00D4FF]/10 border border-white/10'
              }`}
            >
              <div className="w-4 h-4"><IconKey /></div>
            </button>
          )}

          {/* Theme toggle */}
          <button
            id="theme-toggle-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
              theme === 'light'
                ? 'text-amber-500 hover:bg-amber-50 border border-gray-200'
                : 'text-[#00D4FF] hover:bg-[#00D4FF]/10 border border-white/10'
            }`}
          >
            <div className="w-4 h-4">
              {theme === 'dark' ? <IconSun /> : <IconMoon />}
            </div>
          </button>
        </div>
      </div>
    </nav>
  );
}

/* ─────────────────────────────────────────────────────────────────
   UPLOAD ZONE
───────────────────────────────────────────────────────────────── */
function UploadZone({ onFileLoaded }) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const { theme } = useContext(ThemeContext);

  const handleFile = (file) => {
    if (!file) return;
    onFileLoaded(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 pt-20 pb-10">
      {/* Hero text */}
      <div className="text-center mb-10 fade-up">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#00D4FF]/25 bg-[#00D4FF]/8 mb-5">
          <span className="w-4 h-4 text-[#00D4FF]"><IconSparkle /></span>
          <span className="text-xs font-semibold text-[#00D4FF] tracking-wide uppercase">AI-Powered Analysis</span>
        </div>
        <h1 className={`text-4xl sm:text-5xl md:text-6xl font-black mb-4 leading-tight ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>
          Understand Any{' '}
          <span className="gradient-text">Paper</span>
          <br />Instantly
        </h1>
        <p className={`text-base sm:text-lg max-w-md mx-auto leading-relaxed ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>
          Upload your study paper and let AI analyse, summarise, and answer
          any question about it — in seconds.
        </p>
      </div>

      {/* Drop zone */}
      <div
        className={[
          'w-full max-w-lg rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-300 border-2 border-dashed fade-up',
          theme === 'light'
            ? 'bg-white border-gray-200 hover:border-[#00D4FF]/60 shadow-lg'
            : 'glass border-white/10 hover:border-[#00D4FF]/50',
          dragging ? 'drop-active' : '',
        ].join(' ')}
        style={{ animationDelay: '0.1s' }}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept=".pdf,.txt,.doc,.docx"
          onChange={(e) => handleFile(e.target.files[0])}
        />

        {loading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-14 h-14 border-2 border-[#00D4FF]/30 border-t-[#00D4FF] rounded-full animate-spin" />
            <p className="text-[#00D4FF] font-semibold">Analysing paper…</p>
            <p className={`text-sm ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>AI is reading and extracting insights</p>
            <div className={`w-full rounded-full h-1.5 overflow-hidden mt-2 ${theme === 'light' ? 'bg-gray-100' : 'bg-white/5'}`}>
              <div className="h-full bg-gradient-to-r from-[#00D4FF] to-[#7C3AED] rounded-full shimmer w-3/4" />
            </div>
          </div>
        ) : (
          <>
            <div className={[
              'w-16 h-16 mx-auto mb-5 p-4 rounded-2xl transition-all duration-300',
              dragging
                ? 'bg-[#00D4FF]/20 text-[#00D4FF] scale-110'
                : theme === 'light' ? 'bg-gray-100 text-gray-400' : 'bg-white/5 text-gray-400',
            ].join(' ')}>
              <IconUpload />
            </div>
            <p className={`font-semibold text-lg mb-1 ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>
              {dragging ? 'Drop it here!' : 'Drop your paper here'}
            </p>
            <p className={`text-sm mb-5 ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>or click to browse files</p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {['PDF', 'TXT', 'DOC', 'DOCX'].map(fmt => (
                <span key={fmt} className={`px-2.5 py-1 text-xs font-medium rounded-lg border ${
                  theme === 'light' ? 'bg-gray-50 border-gray-200 text-gray-500' : 'bg-white/5 border-white/10 text-gray-400'
                }`}>
                  {fmt}
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Feature pills */}
      <div className="flex flex-wrap items-center justify-center gap-3 mt-8 fade-up" style={{ animationDelay: '0.2s' }}>
        {[
          { icon: '🔍', label: 'Deep Analysis' },
          { icon: '💬', label: 'Ask Questions' },
          { icon: '📋', label: 'Smart Summary' },
          { icon: '🎯', label: 'Key Insights' },
        ].map(f => (
          <div key={f.label} className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm border ${
            theme === 'light'
              ? 'bg-white border-gray-200 text-gray-500 shadow-sm'
              : 'glass border-white/[0.07] text-gray-400'
          }`}>
            <span>{f.icon}</span>
            <span>{f.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   ANALYSIS PANEL
───────────────────────────────────────────────────────────────── */
function AnalysisPanel({ file, analysis }) {
  const { theme } = useContext(ThemeContext);
  const difficultyColor = {
    Beginner: '#00FF88', Intermediate: '#00D4FF', Advanced: '#FF4D6D',
  }[analysis.difficulty] || '#00D4FF';

  const card = theme === 'light'
    ? 'bg-white border border-gray-100 shadow-sm'
    : 'glass';

  return (
    <div className="max-w-4xl mx-auto px-4 pt-6 pb-16 space-y-5">

      {/* File header */}
      <div className={`${card} rounded-2xl p-5 flex items-start gap-4 fade-up`}>
        <div className="w-12 h-12 shrink-0 p-2.5 rounded-xl bg-gradient-to-br from-[#00D4FF]/20 to-[#7C3AED]/20 text-[#00D4FF] border border-[#00D4FF]/20">
          <IconDoc />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className={`font-bold text-lg capitalize leading-snug truncate ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>
            {analysis.title}
          </h2>
          <p className={`text-sm mt-0.5 ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>{file.name} • {(file.size / 1024).toFixed(1)} KB</p>
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="px-2.5 py-1 text-xs font-semibold rounded-lg border"
              style={{ color: difficultyColor, borderColor: difficultyColor + '40', background: difficultyColor + '12' }}>
              {analysis.difficulty}
            </span>
            <span className={`px-2.5 py-1 text-xs rounded-lg border ${theme === 'light' ? 'bg-gray-50 border-gray-200 text-gray-500' : 'bg-white/5 border-white/10 text-gray-400'}`}>
              ~{analysis.readTime} min read
            </span>
            <span className={`px-2.5 py-1 text-xs rounded-lg border ${theme === 'light' ? 'bg-gray-50 border-gray-200 text-gray-500' : 'bg-white/5 border-white/10 text-gray-400'}`}>
              {analysis.wordCount.toLocaleString()} words
            </span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 fade-up" style={{ animationDelay: '0.05s' }}>
        {[
          { label: 'Pages',     value: analysis.pages,                      color: '#00D4FF' },
          { label: 'Words',     value: analysis.wordCount.toLocaleString(),  color: '#7C3AED' },
          { label: 'Read Time', value: `${analysis.readTime}m`,             color: '#00FF88' },
        ].map(s => (
          <div key={s.label} className={`${card} rounded-2xl p-4 text-center`}>
            <div className="font-black text-2xl" style={{ color: s.color }}>{s.value}</div>
            <div className={`text-xs mt-1 ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className={`${card} rounded-2xl p-5 fade-up`} style={{ animationDelay: '0.1s' }}>
        <h3 className={`text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2 ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>
          <span className="w-3.5 h-3.5 text-[#00D4FF]"><IconSparkle /></span>
          AI Summary
        </h3>
        <p className={`text-sm leading-relaxed ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>{analysis.summary}</p>
      </div>

      {/* Topic coverage */}
      <div className={`${card} rounded-2xl p-5 fade-up`} style={{ animationDelay: '0.15s' }}>
        <h3 className={`text-xs font-semibold uppercase tracking-widest mb-4 ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>Topic Coverage</h3>
        <div className="space-y-3.5">
          {analysis.topics.map(t => (
            <div key={t.label}>
              <div className="flex justify-between mb-1.5">
                <span className={`text-sm ${theme === 'light' ? 'text-gray-700' : 'text-gray-300'}`}>{t.label}</span>
                <span className="text-sm font-semibold text-[#00D4FF]">{t.score}%</span>
              </div>
              <div className={`h-1.5 w-full rounded-full overflow-hidden ${theme === 'light' ? 'bg-gray-100' : 'bg-white/5'}`}>
                <div
                  className="h-full rounded-full progress-bar"
                  style={{
                    '--fill': `${t.score}%`,
                    background: 'linear-gradient(90deg, #00D4FF, #7C3AED)',
                    width: `${t.score}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Key terms */}
      <div className={`${card} rounded-2xl p-5 fade-up`} style={{ animationDelay: '0.2s' }}>
        <h3 className={`text-xs font-semibold uppercase tracking-widest mb-4 ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>Key Terms</h3>
        <div className="flex flex-wrap gap-2">
          {analysis.keyTerms.map(term => (
            <span key={term} className="px-3 py-1.5 text-sm rounded-xl bg-[#7C3AED]/10 border border-[#7C3AED]/25 text-[#a78bfa] font-medium">
              {term}
            </span>
          ))}
        </div>
      </div>

      {/* Insights */}
      <div className={`${card} rounded-2xl p-5 fade-up`} style={{ animationDelay: '0.25s' }}>
        <h3 className={`text-xs font-semibold uppercase tracking-widest mb-4 ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>AI Insights</h3>
        <div className="space-y-3">
          {analysis.insights.map((ins, i) => (
            <div key={i} className={`flex items-start gap-3 p-3 rounded-xl border ${
              theme === 'light' ? 'bg-gray-50 border-gray-100' : 'bg-white/[0.02] border-white/5'
            }`}>
              <span className="text-lg shrink-0">{ins.icon}</span>
              <p className={`text-sm leading-relaxed ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>{ins.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   CHAT PANEL  (real Gemini API)
───────────────────────────────────────────────────────────────── */
function ChatPanel({ analysis, apiKey, onOpenApiKey }) {
  const { theme } = useContext(ThemeContext);
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: `I've finished reading **"${analysis.title}"**. Ask me anything about it — definitions, methodology, conclusions, or anything else! 🚀`,
    },
  ]);
  const [input, setInput]   = useState('');
  const [typing, setTyping] = useState(false);
  const [error, setError]   = useState('');
  const bottomRef           = useRef(null);
  const inputRef            = useRef(null);

  const scrollToBottom = () => bottomRef.current?.scrollIntoView({ behavior: 'smooth' });

  const sendMessage = async (text) => {
    if (!text.trim() || typing) return;
    setError('');

    const userMsg = { role: 'user', text };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput('');
    setTyping(true);
    setTimeout(scrollToBottom, 80);

    try {
      if (!apiKey) {
        throw new Error('NO_API_KEY');
      }
      const aiText = await callGeminiAPI(text, newHistory, analysis, apiKey);
      setMessages(prev => [...prev, { role: 'ai', text: aiText }]);
    } catch (err) {
      if (err.message === 'NO_API_KEY') {
        setError('api_key');
      } else {
        setError(`AI error: ${err.message}`);
        setMessages(prev => [...prev, {
          role: 'ai',
          text: `⚠️ Could not get a response: ${err.message}. Please check your API key.`,
        }]);
      }
    } finally {
      setTyping(false);
      setTimeout(scrollToBottom, 80);
    }
  };

  const handleSubmit = (e) => { e.preventDefault(); sendMessage(input); };

  const QUICK = [
    'What is this paper about?',
    'Summarise the key findings',
    'What methodology was used?',
    'List the main conclusions',
  ];

  const card = theme === 'light' ? 'bg-white border-gray-100 shadow-sm border' : 'glass border-white/8';

  return (
    <div className="flex flex-col h-full">
      {/* API Key missing banner */}
      {error === 'api_key' && (
        <div className="shrink-0 mx-4 mt-3 px-4 py-3 rounded-xl border flex items-center gap-3 fade-in"
          style={{ background: 'rgba(255,77,109,0.08)', borderColor: 'rgba(255,77,109,0.2)' }}>
          <span className="text-lg">🔑</span>
          <div className="flex-1 text-sm text-[#FF4D6D]">
            Please set your Gemini API key to enable AI chat.
          </div>
          <button onClick={onOpenApiKey}
            className="text-xs font-bold px-3 py-1.5 rounded-lg text-white"
            style={{ background: 'linear-gradient(135deg,#FF4D6D,#7C3AED)' }}>
            Add Key
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4 max-w-3xl mx-auto w-full">

        {/* Quick prompts */}
        {messages.length <= 1 && (
          <div className="flex flex-wrap gap-2 mb-2 fade-in">
            {QUICK.map(q => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className={`px-3 py-2 text-xs rounded-xl border transition-all ${
                  theme === 'light'
                    ? 'bg-white border-gray-200 text-gray-500 hover:text-[#00D4FF] hover:border-[#00D4FF]/40 shadow-sm'
                    : 'glass border-white/8 text-gray-400 hover:text-[#00D4FF] hover:border-[#00D4FF]/30'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 fade-up ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'ai' && (
              <div className="w-8 h-8 shrink-0 rounded-xl bg-gradient-to-br from-[#00D4FF] to-[#7C3AED] flex items-center justify-center font-black text-white text-xs shadow-lg mt-0.5">
                E
              </div>
            )}
            <div className={[
              'max-w-[80%] sm:max-w-[70%] px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-lg whitespace-pre-wrap',
              msg.role === 'user'
                ? 'bg-gradient-to-br from-[#00D4FF] to-[#0099BB] text-[#0a0a0f] font-medium rounded-tr-sm'
                : `${card} rounded-tl-sm ${theme === 'light' ? 'text-gray-700' : 'text-gray-200'}`,
            ].join(' ')}
            >
              {msg.role === 'user' ? (
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{msg.text}</ReactMarkdown>
              ) : (
                <div className="markdown-body">
                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                    {msg.text}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {typing && (
          <div className="flex gap-3 items-center fade-in">
            <div className="w-8 h-8 shrink-0 rounded-xl bg-gradient-to-br from-[#00D4FF] to-[#7C3AED] flex items-center justify-center font-black text-white text-xs shadow-lg">
              E
            </div>
            <div className={`${card} px-4 py-3 rounded-2xl rounded-tl-sm flex gap-1.5 items-center`}>
              {[0, 0.2, 0.4].map(d => (
                <span
                  key={d}
                  className="w-1.5 h-1.5 rounded-full bg-[#00D4FF] opacity-70"
                  style={{ animation: `pulse 1.2s ease-in-out ${d}s infinite` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="shrink-0 px-4 pb-6 pt-2 max-w-3xl mx-auto w-full">
        <form onSubmit={handleSubmit} className="relative">
          <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-[#00D4FF]/20 to-[#7C3AED]/20 blur opacity-0 focus-within:opacity-100 transition-opacity duration-500 pointer-events-none" />
          <div className={`relative border rounded-2xl transition-colors flex items-end gap-2 p-2 ${
            theme === 'light'
              ? 'bg-white border-gray-200 focus-within:border-[#00D4FF]/50 shadow-sm'
              : 'glass border-white/8 focus-within:border-[#00D4FF]/40'
          }`}>
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
              placeholder="Ask anything about the paper…"
              className={`flex-1 bg-transparent outline-none resize-none text-sm px-2 py-2 max-h-32 leading-relaxed ${
                theme === 'light' ? 'text-gray-800 placeholder-gray-400' : 'text-gray-200 placeholder-gray-600'
              }`}
              style={{ scrollbarWidth: 'none' }}
            />
            <button
              type="submit"
              id="chat-send-btn"
              disabled={!input.trim() || typing}
              className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-[#00D4FF] to-[#7C3AED] text-white p-2.5 flex items-center justify-center transition-all hover:scale-105 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:scale-100 shadow-lg"
            >
              <IconSend />
            </button>
          </div>
          <p className={`text-center text-[11px] mt-2 ${theme === 'light' ? 'text-gray-400' : 'text-gray-600'}`}>
            Press Enter to send · Shift+Enter for new line
          </p>
        </form>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   APP ROOT
───────────────────────────────────────────────────────────────── */
export default function App() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // ── Theme ──
  const [theme, setTheme] = useState(() => localStorage.getItem('edumind-theme') || 'dark');

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('edumind-theme', next);
      return next;
    });
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // ── API Key ──
  const [apiKey, setApiKey] = useState(() => {
    const envKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (envKey) return envKey;
    const local = localStorage.getItem('edumind-api-key');
    return local && local.trim() !== '' ? local : '';
  });
  const [showApiModal, setShowApiModal] = useState(false);

  const saveApiKey = (key) => {
    setApiKey(key);
    localStorage.setItem('edumind-api-key', key);
  };

  // ── Auth gate ──
  const [authed, setAuthed] = useState(false);

  // ── File & analysis state ──
  const [file,      setFile]      = useState(null);
  const [analysis,  setAnalysis]  = useState(null);
  const [activeTab, setActiveTab] = useState('analysis');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');

  const handleFileLoaded = async (f) => {
    if (!apiKey) {
      setShowApiModal(true);
      return;
    }
    
    setFile(f);
    setActiveTab('analysis');
    setIsAnalyzing(true);
    setAnalyzeError('');
    setAnalysis(null);
    
    try {
      const result = await generateRealAnalysis(f, apiKey);
      setAnalysis(result);
    } catch (err) {
      console.error(err);
      setAnalyzeError(err.message || 'Failed to parse the document. It might be too large or corrupted.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetFile = () => { setFile(null); setAnalysis(null); setAnalyzeError(''); };

  // ── Bg colors ──
  const bgMain = theme === 'light' ? '#f1f5f9' : '#0a0a0f';

  // ── Show welcome page ──
  if (!isOnline) {
    return (
      <ThemeContext.Provider value={{ theme, toggleTheme }}>
        <NotFoundPage 
          header="Oops!"
          title="No Internet Connection" 
          message="Please check your internet connection and try again." 
        />
      </ThemeContext.Provider>
    );
  }

  if (!authed) {
    return (
      <ThemeContext.Provider value={{ theme, toggleTheme }}>
        <WelcomePage onEnter={() => setAuthed(true)} />
      </ThemeContext.Provider>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeContext.Provider value={{ theme, toggleTheme }}>
        <div className="min-h-screen relative overflow-hidden transition-colors duration-300"
        style={{ background: bgMain }}>

        {/* Background glows */}
        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full blur-[100px]"
            style={{ background: theme === 'light' ? 'rgba(0,212,255,0.04)' : 'rgba(0,212,255,0.06)' }} />
          <div className="absolute bottom-0 right-0 w-[500px] h-[400px] rounded-full blur-[120px]"
            style={{ background: theme === 'light' ? 'rgba(124,58,237,0.04)' : 'rgba(124,58,237,0.08)' }} />
        </div>

        <Navbar
          hasFile={!!file}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenApiKey={() => setShowApiModal(true)}
        />

        {/* Main content */}
        <div className="relative z-10">
          {!file ? (
            <UploadZone onFileLoaded={handleFileLoaded} />
          ) : (
            <div className="pt-14 flex flex-col" style={{ height: '100dvh' }}>
              {/* Active file bar */}
              <div className={`border-b px-4 py-2.5 flex items-center gap-3 ${
                theme === 'light' ? 'bg-white/90 border-gray-200' : 'glass border-white/[0.06]'
              }`}>
                <div className="w-4 h-4 text-[#00D4FF] shrink-0"><IconDoc /></div>
                <span className={`text-sm truncate flex-1 font-medium ${theme === 'light' ? 'text-gray-700' : 'text-gray-300'}`}>{file.name}</span>
                <button
                  onClick={resetFile}
                  className={`w-6 h-6 transition-colors shrink-0 p-0.5 ${theme === 'light' ? 'text-gray-400 hover:text-gray-700' : 'text-gray-500 hover:text-white'}`}
                >
                  <IconClose />
                </button>
              </div>

              {/* Panel content */}
              <div className="flex-1 overflow-hidden">
                {activeTab === 'analysis' ? (
                  <div className="h-full overflow-y-auto">
                    {isAnalyzing ? (
                      <div className="flex flex-col items-center justify-center h-full text-center p-8 fade-in">
                        <div className="w-16 h-16 border-4 border-[#00D4FF]/20 border-t-[#00D4FF] rounded-full animate-spin mb-6" />
                        <h3 className={`text-xl font-bold mb-2 ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>AI is Analyzing your Paper</h3>
                        <p className={`text-sm ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>Extracting text, identifying topics, and generating a summary...</p>
                      </div>
                    ) : analyzeError ? (
                      <div className="flex flex-col items-center justify-center h-full text-center p-8 fade-in">
                        <div className="text-4xl mb-4">⚠️</div>
                        <h3 className={`text-xl font-bold mb-2 text-red-500`}>Analysis Failed</h3>
                        <p className={`text-sm ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>{analyzeError}</p>
                        <button onClick={() => handleFileLoaded(file)} className="mt-6 px-6 py-2 rounded-xl bg-gray-800 text-white font-medium hover:bg-gray-700">Try Again</button>
                      </div>
                    ) : analysis ? (
                      <AnalysisPanel file={file} analysis={analysis} />
                    ) : null}
                  </div>
                ) : (
                  <div className="h-full flex flex-col">
                    <ChatPanel
                      analysis={analysis}
                      apiKey={apiKey}
                      onOpenApiKey={() => setShowApiModal(true)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* API Key Modal */}
        {showApiModal && (
          <ApiKeyModal
            apiKey={apiKey}
            onSave={saveApiKey}
            onClose={() => setShowApiModal(false)}
          />
        )}
      </div>
    </ThemeContext.Provider>
    </ErrorBoundary>
  );
}
