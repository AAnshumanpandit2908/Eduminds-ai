import React, { useState, useEffect, useContext } from 'react';
import { ThemeContext } from './App.jsx';
import { HeroGeometric } from '@/components/ui/shape-landing-hero';
import { SignInCard } from '@/components/ui/sign-in-card-2';

/* ── Animated floating particle ── */
function Particle({ style }) {
  return <div className="welcome-particle" style={style} />;
}

/* ── Google Icon SVG ── */
const IconGoogle = () => (
  <svg viewBox="0 0 48 48" className="w-5 h-5">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.35-8.16 2.35-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    <path fill="none" d="M0 0h48v48H0z"/>
  </svg>
);

const IconEmail = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5">
    <rect x="2" y="4" width="20" height="16" rx="3" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M2 7l10 7 10-7" />
  </svg>
);

const IconX = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const IconArrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5-5 5M6 12h12" />
  </svg>
);

const IconCheck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const IconSun = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
    <circle cx="12" cy="12" r="4" />
    <path strokeLinecap="round" d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

const IconMoon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────────
   AUTH MODAL  (sign-up / login + Google / Email)
───────────────────────────────────────────────────────────────── */
function AuthModal({ onClose, onAuth }) {
  const { theme } = useContext(ThemeContext);
  const [mode, setMode] = useState('choose');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const fakeAuth = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      setTimeout(onAuth, 900);
    }, 1600);
  };

  const handleBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const modalBg = theme === 'light'
    ? 'bg-white border-black/10 text-gray-900'
    : 'border-white/10 text-white';
  const modalStyle = theme === 'dark' ? { background: 'rgba(14,14,22,0.98)' } : {};
  const labelColor = theme === 'light' ? 'text-gray-500' : 'text-gray-400';
  const inputClass = theme === 'light'
    ? 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-[#00D4FF]/60'
    : 'bg-white/5 border-white/10 text-gray-200 placeholder-gray-600 focus:border-[#00D4FF]/40';
  const backBtn = theme === 'light' ? 'text-gray-400 hover:text-gray-700' : 'text-gray-500 hover:text-gray-300';
  const providerBtn = theme === 'light'
    ? 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 hover:border-gray-300'
    : 'bg-white/5 border-white/9 text-gray-200 hover:bg-white/9 hover:border-white/18';

  return (
    <div id="auth-modal-backdrop" className="welcome-modal-backdrop" onClick={handleBackdrop}>
      <div className={`welcome-modal fade-up border ${modalBg}`} style={modalStyle}>
        {/* Glow line */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-px"
          style={{ background: 'linear-gradient(90deg,transparent,rgba(0,212,255,0.5),transparent)' }} />

        <button id="auth-modal-close" onClick={onClose} className={`welcome-modal-close ${theme === 'light' ? 'text-gray-400 hover:text-gray-700 hover:bg-gray-100' : ''}`} aria-label="Close">
          <IconX />
        </button>

        <div className="flex flex-col items-center mb-7">
          <div className="welcome-logo-icon mb-3">E</div>
          <h2 className={`text-2xl font-black tracking-tight ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>
            Welcome to <span className="gradient-text">EduMind.ai</span>
          </h2>
          <p className={`text-sm mt-1 text-center ${labelColor}`}>
            {mode === 'choose' ? 'Choose how you want to continue'
              : mode === 'email-signup' ? 'Create your free account'
              : 'Sign in to your account'}
          </p>
        </div>

        {success ? (
          <div className="flex flex-col items-center gap-4 py-6 fade-in">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#00D4FF] to-[#7C3AED] flex items-center justify-center text-white shadow-lg scale-in">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-8 h-8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className={`font-semibold text-lg ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>You're in! 🚀</p>
            <p className={labelColor + ' text-sm'}>Loading your workspace…</p>
          </div>
        ) : mode === 'choose' ? (
          <div className="space-y-3">
            <button id="auth-google-btn"
              onClick={() => { setLoading(true); setTimeout(() => { setLoading(false); setSuccess(true); setTimeout(onAuth, 900); }, 1600); }}
              className={`auth-provider-btn ${providerBtn}`} disabled={loading}>
              <IconGoogle />
              <span>Continue with Google</span>
              {loading && <div className="auth-spinner ml-auto" />}
            </button>

            <button id="auth-email-signup-btn"
              onClick={() => setMode('email-signup')}
              className={`auth-provider-btn ${providerBtn}`} disabled={loading}>
              <IconEmail />
              <span>Sign up with Email</span>
              <span className="ml-auto"><IconArrow /></span>
            </button>

            <div className={`auth-divider ${labelColor}`}>
              <span>Already have an account?</span>
            </div>

            <button id="auth-login-btn"
              onClick={() => setMode('email-login')}
              className="auth-outline-btn" disabled={loading}>
              Log in
            </button>
          </div>
        ) : (
          <form onSubmit={fakeAuth} className="space-y-3">
            {mode === 'email-signup' && (
              <div>
                <label className={`auth-label ${labelColor}`}>Full Name</label>
                <input id="auth-name-input" type="text" required placeholder="Jane Smith"
                  value={name} onChange={e => setName(e.target.value)}
                  className={`auth-input ${inputClass}`} />
              </div>
            )}
            <div>
              <label className={`auth-label ${labelColor}`}>Email Address</label>
              <input id="auth-email-input" type="email" required placeholder="you@university.edu"
                value={email} onChange={e => setEmail(e.target.value)}
                className={`auth-input ${inputClass}`} />
            </div>
            <div>
              <label className={`auth-label ${labelColor}`}>Password</label>
              <input id="auth-password-input" type="password" required placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)}
                className={`auth-input ${inputClass}`} />
            </div>

            <button id="auth-submit-btn" type="submit" disabled={loading} className="auth-submit-btn">
              {loading ? <div className="auth-spinner" />
                : mode === 'email-signup' ? 'Create Account' : 'Log In'}
            </button>

            <button type="button" onClick={() => setMode('choose')}
              className={`w-full text-center text-sm transition-colors pt-1 ${backBtn}`}>
              ← Back
            </button>
          </form>
        )}

        {mode === 'choose' && !success && (
          <p className={`text-center text-[11px] mt-5 leading-relaxed ${theme === 'light' ? 'text-gray-400' : 'text-gray-600'}`}>
            By continuing, you agree to our{' '}
            <span className="text-gray-400 cursor-pointer hover:text-[#00D4FF] transition-colors">Terms</span>{' '}
            and{' '}
            <span className="text-gray-400 cursor-pointer hover:text-[#00D4FF] transition-colors">Privacy Policy</span>.
          </p>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   WELCOME / LANDING PAGE
───────────────────────────────────────────────────────────────── */
export default function WelcomePage({ onEnter }) {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [showAuth, setShowAuth] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const particles = Array.from({ length: 18 }, (_, i) => ({
    width:  `${Math.random() * 4 + 1}px`,
    height: `${Math.random() * 4 + 1}px`,
    left:   `${Math.random() * 100}%`,
    top:    `${Math.random() * 100}%`,
    animationDelay:    `${Math.random() * 6}s`,
    animationDuration: `${Math.random() * 8 + 6}s`,
    opacity: Math.random() * 0.5 + 0.1,
  }));

  const features = [
    { icon: '🔍', title: 'Deep Analysis',   desc: 'AI reads your paper and extracts key topics, difficulty level, and structure automatically.',               color: '#00D4FF' },
    { icon: '💬', title: 'Ask Anything',    desc: 'Chat with your document. Ask questions, get explanations, and clarify concepts instantly.',                color: '#7C3AED' },
    { icon: '📋', title: 'Smart Summary',   desc: 'Get concise, readable summaries so you can grasp the core ideas in minutes, not hours.',                  color: '#00FF88' },
    { icon: '🎯', title: 'Key Insights',    desc: 'Highlights the most important findings, methods, and conclusions for exam-ready revision.',               color: '#FF9F43' },
    { icon: '📊', title: 'Topic Coverage',  desc: 'Visual breakdown of how much each topic is covered so you know where to focus.',                          color: '#FF4D6D' },
    { icon: '⚡', title: 'Instant Results', desc: 'Upload any PDF or document and get AI-powered insights in seconds — no waiting.',                         color: '#A78BFA' },
  ];

  const steps = [
    { num: '01', title: 'Upload your paper', desc: 'Drag & drop or browse — PDF, DOCX, TXT all supported.' },
    { num: '02', title: 'AI analyses it',    desc: 'Our AI reads, understands, and structures the entire document.' },
    { num: '03', title: 'Learn smarter',     desc: 'Explore summaries, ask questions, and master content faster.' },
  ];

  const stats = [
    { value: '10K+', label: 'Papers Analysed' },
    { value: '98%',  label: 'Accuracy Rate'   },
    { value: '< 3s', label: 'Analysis Time'   },
    { value: '4.9★', label: 'Student Rating'  },
  ];

  // Light-mode variants
  const isLight = theme === 'light';
  const rootBg   = isLight ? '#f1f5f9' : undefined;
  const textMain = isLight ? '#0f172a' : '#ffffff';
  const textMute = isLight ? '#64748b' : '#9ca3af';
  const navScrolledBg = isLight ? 'rgba(241,245,249,0.92)' : 'rgba(10,10,15,0.85)';
  const statBg   = isLight ? '#f1f5f9' : '#0a0a0f';
  const howBg    = isLight ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.015)';
  const ctaBg    = isLight ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.025)';
  const ctaBorder= isLight ? 'rgba(0,212,255,0.2)'   : 'rgba(0,212,255,0.15)';
  const featureBg= isLight ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.03)';
  const featureBorder = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)';
  const previewBg = isLight ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.04)';

  return (
    <div className="welcome-root" style={rootBg ? { background: rootBg } : {}}>
      {/* Floating particles */}
      <div className="welcome-particles" aria-hidden>
        {particles.map((p, i) => <Particle key={i} style={p} />)}
      </div>

      {/* Background glows */}
      <div className="welcome-bg-glows" aria-hidden>
        <div className="welcome-glow glow-1" style={{ background: isLight ? 'rgba(0,212,255,0.05)' : undefined }} />
        <div className="welcome-glow glow-2" style={{ background: isLight ? 'rgba(124,58,237,0.05)' : undefined }} />
        <div className="welcome-glow glow-3" style={{ background: isLight ? 'rgba(0,255,136,0.03)' : undefined }} />
      </div>

      {/* ── Navbar ── */}
      <nav className={`welcome-nav ${scrolled ? 'welcome-nav-scrolled' : ''}`}
        style={scrolled ? { background: navScrolledBg, borderColor: isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.06)' } : {}}>
        <div className="welcome-nav-inner">
          <div className="flex items-center gap-2.5">
            <div className="welcome-logo-icon text-sm">E</div>
            <span className="font-bold text-base tracking-tight gradient-text">EduMind.ai</span>
          </div>
          <div className="flex items-center gap-2">
            {/* Theme toggle */}
            <button
              id="welcome-theme-toggle"
              onClick={toggleTheme}
              title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all border ${
                isLight
                  ? 'text-gray-500 hover:text-gray-800 hover:bg-gray-100 border-gray-200'
                  : 'text-[#00D4FF] hover:bg-[#00D4FF]/10 border-white/10'
              }`}
            >
              {isLight ? <IconMoon /> : <IconSun />}
            </button>

            <button id="nav-login-btn" onClick={() => setShowAuth(true)}
              className={`welcome-nav-link ${isLight ? 'text-gray-600 hover:text-gray-900' : ''}`}>
              Log in
            </button>
            <button id="nav-signup-btn" onClick={() => setShowAuth(true)} className="welcome-cta-sm">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <HeroGeometric 
        badge="AI-Powered Learning · Trusted by 10,000+ Students"
        title1="Study Smarter with"
        title2="AI-Powered Insights"
        description="Upload any academic paper, textbook chapter, or study doc — and let EduMind.ai instantly summarise it, reveal key insights, and answer all your questions. Your personal AI study assistant, available 24/7."
      >
        <div className="welcome-hero-actions fade-up mt-8" style={{ animationDelay: '0.3s' }}>
          <button id="hero-get-started-btn" onClick={() => setShowAuth(true)} className="welcome-cta-primary">
            <span>Get Started Free</span>
            <IconArrow />
          </button>
          <button id="hero-learn-more-btn"
            onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
            className="welcome-cta-ghost"
            style={isLight ? { background: 'rgba(0,0,0,0.04)', borderColor: 'rgba(0,0,0,0.12)', color: '#475569' } : {}}>
            Learn More
          </button>
        </div>

        {/* Trust chips */}
        <div className="welcome-trust-chips fade-up" style={{ animationDelay: '0.4s' }}>
          {['No credit card needed', 'Free forever plan', 'Instant setup'].map(t => (
            <div key={t} className="welcome-trust-chip" style={{ color: isLight ? '#94a3b8' : '#6b7280' }}>
              <span className="text-[#00FF88]"><IconCheck /></span>
              <span>{t}</span>
            </div>
          ))}
        </div>

        {/* Hero card preview */}
        <div className="welcome-hero-preview fade-up mt-12 mx-auto" style={{ animationDelay: '0.5s' }}>
          <div className="welcome-preview-card"
            style={{ background: previewBg, borderColor: isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#00D4FF]/20 to-[#7C3AED]/20 border border-[#00D4FF]/20 flex items-center justify-center text-lg">📄</div>
              <div className="text-left">
                <p className="text-sm font-semibold" style={{ color: textMain }}>Research Paper.pdf</p>
                <p className="text-xs" style={{ color: textMute }}>Analysed in 2.4 seconds</p>
              </div>
              <span className="ml-auto px-2.5 py-1 text-[10px] font-bold rounded-full bg-[#00FF88]/10 border border-[#00FF88]/25 text-[#00FF88]">✓ Done</span>
            </div>
            <div className="space-y-2.5">
              {[
                { label: 'Core Concepts', pct: 92, color: '#00D4FF' },
                { label: 'Methodology',   pct: 78, color: '#7C3AED' },
                { label: 'Conclusions',   pct: 88, color: '#00FF88' },
              ].map(s => (
                <div key={s.label}>
                  <div className="flex justify-between text-xs font-semibold mb-1" style={{ color: textMute }}>
                    <span>{s.label}</span>
                    <span style={{ color: s.color }}>{s.pct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)' }}>
                    <div className="h-full rounded-full" style={{ width: `${s.pct}%`, background: s.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </HeroGeometric>

      {/* ── Stats ── */}
      <section className="welcome-stats" style={{ background: isLight ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.05)' }}>
        {stats.map(s => (
          <div key={s.label} className="welcome-stat-item" style={{ background: statBg }}>
            <div className="welcome-stat-value gradient-text">{s.value}</div>
            <div className="welcome-stat-label" style={{ color: textMute }}>{s.label}</div>
          </div>
        ))}
      </section>

      {/* ── Features ── */}
      <section id="features" className="welcome-section">
        <div className="welcome-section-header">
          <div className="welcome-section-badge">✨ Features</div>
          <h2 className="welcome-section-title" style={{ color: textMain }}>
            Everything You Need to <span className="gradient-text">Ace Your Studies</span>
          </h2>
          <p className="welcome-section-sub" style={{ color: textMute }}>
            Powered by state-of-the-art AI to transform how you engage with academic content.
          </p>
        </div>

        <div className="welcome-features-grid">
          {features.map((f, i) => (
            <div key={f.title} id={`feature-card-${i}`} className="welcome-feature-card"
              style={{ '--accent': f.color, background: featureBg, borderColor: featureBorder }}>
              <div className="welcome-feature-icon" style={{ background: `${f.color}18`, border: `1px solid ${f.color}30` }}>
                <span className="text-2xl">{f.icon}</span>
              </div>
              <h3 className="font-bold text-lg mt-4 mb-2" style={{ color: textMain }}>{f.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: textMute }}>{f.desc}</p>
              <div className="welcome-feature-glow" style={{ background: f.color }} />
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="welcome-section welcome-how" style={{ background: howBg }}>
        <div className="welcome-section-header">
          <div className="welcome-section-badge">🚀 How It Works</div>
          <h2 className="welcome-section-title" style={{ color: textMain }}>
            From Upload to <span className="gradient-text">Insight</span> in Seconds
          </h2>
        </div>

        <div className="welcome-steps">
          {steps.map((s, i) => (
            <div key={s.num} className="welcome-step">
              <div className="welcome-step-num">{s.num}</div>
              {i < steps.length - 1 && <div className="welcome-step-line" />}
              <h3 className="font-bold text-lg mt-4 mb-2" style={{ color: textMain }}>{s.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: textMute }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="welcome-cta-banner" style={{ background: ctaBg, borderColor: ctaBorder }}>
        <div className="welcome-cta-banner-glow" />
        <div className="relative z-10 text-center">
          <h2 className="text-3xl sm:text-4xl font-black mb-3" style={{ color: textMain }}>
            Ready to Study <span className="gradient-text">Smarter?</span>
          </h2>
          <p className="mb-8 max-w-md mx-auto" style={{ color: textMute }}>
            Join thousands of students already using EduMind.ai to save time and get better grades.
          </p>
          <button id="cta-final-btn" onClick={() => setShowAuth(true)} className="welcome-cta-primary">
            <span>Start for Free</span>
            <IconArrow />
          </button>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="welcome-footer" style={isLight ? { borderColor: 'rgba(0,0,0,0.07)' } : {}}>
        <div className="flex items-center gap-2">
          <div className="welcome-logo-icon text-xs" style={{ width: 28, height: 28 }}>E</div>
          <span className="font-semibold text-sm" style={{ color: textMute }}>EduMind.ai</span>
        </div>
        <p className="text-xs mt-2" style={{ color: isLight ? '#94a3b8' : '#4b5563' }}>© 2025 EduMind.ai · All rights reserved</p>
      </footer>

      {/* ── Auth Modal ── */}
      {showAuth && (
        <SignInCard onClose={() => setShowAuth(false)} onAuth={onEnter} />
      )}
    </div>
  );
}
