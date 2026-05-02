import { useEffect, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  AudioLines,
  BadgeIndianRupee,
  Bot,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Code2,
  Database,
  FileAudio,
  Lock,
  Mic2,
  Play,
  RefreshCcw,
  Search,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UsersRound
} from "lucide-react";

import GooeyNav from "./components/GooeyNav";
import LocalApp from "./components/LocalApp";
import { API_BASE_URL, getHealth } from "./lib/api";

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } }
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } }
};

const waveHeights = [18, 34, 48, 26, 58, 42, 30, 62, 36, 52, 24, 44, 68, 38, 22, 54, 46, 28];

const features = [
  {
    icon: Mic2,
    title: "Local transcription",
    text: "faster-whisper runs on your machine. No per-minute charge, no billing account, no audio leaving your dev box."
  },
  {
    icon: UsersRound,
    title: "Speaker-aware segments",
    text: "Optional diarization adds speaker labels when configured, while the pipeline still works cleanly without it."
  },
  {
    icon: BrainCircuit,
    title: "Ollama summaries",
    text: "Summaries, actions, decisions, and meeting chat use a local model instead of paid hosted inference."
  },
  {
    icon: Search,
    title: "Semantic recall",
    text: "Local embeddings make transcripts searchable by meaning, not just exact keyword matches."
  },
  {
    icon: RefreshCcw,
    title: "Retryable failures",
    text: "If processing fails, the original file stays available so the user can retry after fixing the local setup."
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    text: "The MVP is designed for local development first, with Docker and hosted deployment left for later."
  }
];

const pipeline = [
  ["01", "Upload", "Save MP3, WAV, MP4, or M4A locally and create a user-scoped meeting record.", UploadCloud],
  ["02", "Transcribe", "Run local faster-whisper and persist speaker-ready transcript segments.", AudioLines],
  ["03", "Summarize", "Ask Ollama for structured JSON: summary, action items, and key decisions.", Bot],
  ["04", "Embed", "Chunk transcript text and store local semantic vectors for retrieval.", Database],
  ["05", "Ask", "Chat with one meeting or search across history using grounded local context.", Sparkles]
];

const endpoints = [
  ["POST", "/auth/register", "Create a local account"],
  ["POST", "/auth/login", "Get a JWT"],
  ["POST", "/meetings/upload", "Upload recording"],
  ["GET", "/meetings", "List meetings"],
  ["DELETE", "/meetings/{id}", "Delete data and files"],
  ["SOON", "/meetings/{id}/retry", "Retry failed processing"],
  ["SOON", "/search", "Semantic search"],
  ["SOON", "/chat", "Ask a meeting"]
];

const navItems = [
  { label: "Features", href: "#features" },
  { label: "Pipeline", href: "#pipeline" },
  { label: "API", href: "#api" },
  { label: "Rs 0 Stack", href: "#cost" }
];

function App() {
  const { scrollYProgress } = useScroll();
  const glowY = useTransform(scrollYProgress, [0, 1], ["0%", "24%"]);
  const backendHealth = useBackendHealth();
  const [route, setRoute] = useState(() => window.location.hash);

  useEffect(() => {
    const updateRoute = () => setRoute(window.location.hash);
    window.addEventListener("hashchange", updateRoute);
    return () => window.removeEventListener("hashchange", updateRoute);
  }, []);

  if (route === "#app") {
    return (
      <div className="site-shell">
        <motion.div className="ambient ambient-one" style={{ y: glowY }} />
        <motion.div className="ambient ambient-two" style={{ y: glowY }} />
        <LocalApp health={backendHealth} />
      </div>
    );
  }

  return (
    <div className="site-shell">
      <motion.div className="ambient ambient-one" style={{ y: glowY }} />
      <motion.div className="ambient ambient-two" style={{ y: glowY }} />
      <Navigation health={backendHealth} />
      <main>
        <Hero />
        <SignalStrip />
        <Features />
        <Pipeline />
        <BackendBridge health={backendHealth} />
        <ApiSection />
        <ZeroCost />
      </main>
      <Footer />
    </div>
  );
}

function useBackendHealth() {
  const [state, setState] = useState({
    status: "checking",
    payload: null,
    error: ""
  });

  useEffect(() => {
    let cancelled = false;

    async function checkHealth() {
      try {
        const payload = await getHealth();
        if (!cancelled) {
          setState({ status: "online", payload, error: "" });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "offline",
            payload: null,
            error: error instanceof Error ? error.message : "Unable to reach backend"
          });
        }
      }
    }

    checkHealth();
    const interval = window.setInterval(checkHealth, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  return state;
}

function Navigation({ health }) {
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    const update = () => setHasScrolled(window.scrollY > 18);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className={hasScrolled ? "nav nav-scrolled" : "nav"}>
      <a href="#top" className="brand" aria-label="MeetMind home">
        <span className={hasScrolled ? "brand-mark visible" : "brand-mark"}>
          <BrainCircuit size={19} strokeWidth={2.4} />
        </span>
        MeetMind
      </a>
      <GooeyNav
        items={navItems}
        particleCount={14}
        particleDistances={[76, 10]}
        particleR={96}
        animationTime={560}
        timeVariance={260}
      />
      <a className="nav-cta" href="http://127.0.0.1:8000/docs">
        <span className={`status-dot ${health.status}`} />
        API docs
        <ArrowRight size={15} />
      </a>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero section-frame" id="top">
      <motion.div className="hero-copy" variants={stagger} initial="hidden" animate="show">
        <motion.div className="eyebrow" variants={fadeUp}>
          <span className="live-dot" />
          Local-first meeting intelligence
        </motion.div>
        <motion.h1 variants={fadeUp}>
          Meetings become searchable memory, without spending a rupee.
        </motion.h1>
        <motion.p variants={fadeUp}>
          Upload a recording, transcribe it locally, label speakers when available, summarize
          with Ollama, and search the whole conversation from your own machine.
        </motion.p>
        <motion.div className="hero-actions" variants={fadeUp}>
          <a className="button primary" href="#app">
            <Play size={17} fill="currentColor" />
            Open local app
          </a>
          <a className="button ghost" href="http://127.0.0.1:8000/docs">
            <Code2 size={17} />
            Test API
          </a>
        </motion.div>
        <motion.div className="hero-assurance" variants={fadeUp}>
          <span>
            <Lock size={14} /> Local files
          </span>
          <span>
            <BadgeIndianRupee size={14} /> Zero required cloud spend
          </span>
          <span>
            <Clock3 size={14} /> Retry failed jobs
          </span>
        </motion.div>
      </motion.div>
      <HeroPanel />
    </section>
  );
}

function HeroPanel() {
  return (
    <motion.div
      className="hero-panel"
      initial={{ opacity: 0, y: 24, rotateX: 6 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ delay: 0.25, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="panel-top">
        <div className="window-dots">
          <span />
          <span />
          <span />
        </div>
        <span>standup-demo.m4a</span>
        <strong>processing</strong>
      </div>
      <div className="wave-card">
        <div className="wave-label">
          <FileAudio size={16} />
          00:14:22
        </div>
        <div className="wave-bars" aria-hidden="true">
          {waveHeights.map((height, index) => (
            <motion.span
              key={`${height}-${index}`}
              style={{ height }}
              animate={{ scaleY: [0.78, 1.12, 0.9] }}
              transition={{
                duration: 1.5 + index * 0.03,
                repeat: Infinity,
                repeatType: "mirror",
                delay: index * 0.04
              }}
            />
          ))}
        </div>
      </div>
      <div className="transcript-feed">
        <TranscriptLine time="14:22" speaker="Speaker A" text="The demo should run locally first. No billing keys, no surprise usage." />
        <TranscriptLine time="14:41" speaker="Speaker B" text="Agreed. If transcription fails, keep the audio and let me retry later." />
        <TranscriptLine time="15:03" speaker="MeetMind" text="Action item captured: add retry endpoint and local startup script." accent />
      </div>
      <div className="summary-chips">
        <span>3 action items</span>
        <span>2 decisions</span>
        <span>Local search ready</span>
      </div>
    </motion.div>
  );
}

function TranscriptLine({ time, speaker, text, accent = false }) {
  return (
    <div className={accent ? "transcript-line accent" : "transcript-line"}>
      <span className="time">[{time}]</span>
      <span className="speaker">{speaker}</span>
      <p>{text}</p>
    </div>
  );
}

function SignalStrip() {
  return (
    <section className="signal-strip">
      {[
        ["Rs 0", "required paid APIs"],
        ["100%", "local dev path"],
        ["500MB", "upload guardrail"],
        ["JWT", "user-scoped data"]
      ].map(([metric, label]) => (
        <div className="signal" key={label}>
          <strong>{metric}</strong>
          <span>{label}</span>
        </div>
      ))}
    </section>
  );
}

function Features() {
  return (
    <section className="section-frame split-section" id="features">
      <motion.div className="section-heading" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
        <span className="kicker">Core product</span>
        <h2>Designed for the practical magic of local AI.</h2>
        <p>
          The product is not pretending a free tier is the same as free. Every core path is
          designed to run from your machine.
        </p>
      </motion.div>
      <motion.div className="feature-grid" variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }}>
        {features.map((feature) => (
          <motion.article className="feature-card" variants={fadeUp} key={feature.title}>
            <feature.icon size={24} />
            <h3>{feature.title}</h3>
            <p>{feature.text}</p>
          </motion.article>
        ))}
      </motion.div>
    </section>
  );
}

function Pipeline() {
  return (
    <section className="section-frame pipeline-section" id="pipeline">
      <div className="section-heading centered">
        <span className="kicker">Processing flow</span>
        <h2>One recording becomes structured, searchable knowledge.</h2>
      </div>
      <div className="pipeline">
        {pipeline.map(([num, title, text, Icon]) => (
          <motion.article
            className="pipeline-step"
            key={title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.55 }}
          >
            <span className="step-number">{num}</span>
            <Icon size={24} />
            <h3>{title}</h3>
            <p>{text}</p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

function BackendBridge({ health }) {
  const isOnline = health.status === "online";

  return (
    <section className="section-frame console-section">
      <div className="console-copy">
        <span className="kicker">Connected locally</span>
        <h2>The frontend is talking to FastAPI now.</h2>
        <p>
          This panel reads from the running backend health endpoint through the browser, with CORS
          enabled only for local development origins.
        </p>
        <div className={isOnline ? "backend-health online" : "backend-health offline"}>
          <span className="health-pulse" />
          <strong>{isOnline ? "Backend online" : "Backend unavailable"}</strong>
          <small>{isOnline ? `${health.payload?.app} / ${health.payload?.cost_mode}` : health.error}</small>
        </div>
      </div>
      <motion.div
        className="console"
        initial={{ opacity: 0, x: 24 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.65 }}
      >
        <div className="console-title">
          <span />
          live backend response
        </div>
        <pre>{`GET ${API_BASE_URL}/health

${JSON.stringify(
  health.payload ?? {
    status: health.status,
    error: health.error || "Waiting for backend..."
  },
  null,
  2
)}`}</pre>
      </motion.div>
    </section>
  );
}

function ApiSection() {
  return (
    <section className="section-frame api-section" id="api">
      <div className="section-heading">
        <span className="kicker">API surface</span>
        <h2>Backend-first, frontend-friendly.</h2>
        <p>
          The landing page points to the same local FastAPI backend you are building and testing.
        </p>
      </div>
      <div className="endpoint-grid">
        {endpoints.map(([method, path, description]) => (
          <div className="endpoint-row" key={path}>
            <span className={`method method-${method.toLowerCase()}`}>{method}</span>
            <code>{path}</code>
            <p>{description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function ZeroCost() {
  return (
    <section className="section-frame zero-card" id="cost">
      <div>
        <span className="kicker">The rule</span>
        <h2>No rupee leaks.</h2>
        <p>
          MeetMind will not require OpenAI, Google Cloud, or any paid deployment service for
          development and testing. Paid integrations can exist later only as explicit opt-ins.
        </p>
      </div>
      <div className="zero-list">
        {[
          "Local SQLite for first-run development",
          "faster-whisper instead of hosted STT",
          "Ollama instead of hosted chat completions",
          "Local fonts and static assets",
          "Free local server startup scripts"
        ].map((item) => (
          <span key={item}>
            <CheckCircle2 size={17} />
            {item}
          </span>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <span className="brand small">
        <span className="brand-mark">
          <BrainCircuit size={16} />
        </span>
        MeetMind
      </span>
      <p>Local-first AI meeting intelligence. Built to test without spending money.</p>
    </footer>
  );
}

export default App;
