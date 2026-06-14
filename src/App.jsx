import { useState, useCallback } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import Papa from "papaparse";

// ── Sentiment Engine ──────────────────────────────────────────────────────────
const POSITIVE_WORDS = new Set([
  "good", "great", "excellent", "amazing", "wonderful", "fantastic", "love", "loved", "loves",
  "best", "happy", "joy", "joyful", "awesome", "superb", "brilliant", "perfect",
  "outstanding", "incredible", "positive", "nice", "beautiful", "delightful", "enjoy",
  "enjoyed", "enjoying", "pleased", "pleasure", "recommend", "recommended", "impressive",
  "glad", "satisfied", "satisfaction", "helpful", "friendly", "clean", "fast",
  "quick", "efficient", "reliable", "fresh", "tasty", "delicious", "polite", "kind",
  "comfortable", "smooth", "easy", "affordable", "worth", "valuable", "innovative", "creative",
  "professional", "fun", "exciting", "refreshing", "charming", "honest", "transparent",
]);
const NEGATIVE_WORDS = new Set([
  "bad", "terrible", "horrible", "awful", "hate", "hated", "worst", "poor", "disappointing",
  "disappointed", "disappointment", "unhappy", "sad", "ugly", "disgusting", "disgusted",
  "rude", "slow", "broken", "useless", "waste", "wasted", "expensive", "overpriced",
  "boring", "dull", "annoying", "frustrated", "frustrating", "frustration", "angry", "anger",
  "problem", "problems", "issue", "issues", "failure", "fail", "failed", "error", "errors",
  "dirty", "cold", "stale", "bland", "tasteless", "unfriendly", "unhelpful", "unreliable",
  "difficult", "confusing", "confused", "misleading", "dishonest", "scam", "fraud", "fake",
  "wrong", "incorrect", "inaccurate", "delayed", "delay", "late", "missing", "lost", "damaged",
]);
const NEGATIONS = new Set(["not", "no", "never", "neither", "nor", "cannot", "can't", "won't", "isn't", "wasn't", "doesn't", "didn't", "don't", "shouldn't", "couldn't", "wouldn't", "hardly", "barely", "scarcely"]);
const INTENSIFIERS = { very: 1.4, extremely: 1.6, absolutely: 1.5, really: 1.3, quite: 1.2, totally: 1.4, completely: 1.5, utterly: 1.5, super: 1.3, so: 1.2, incredibly: 1.5, terribly: 1.4, awfully: 1.4, highly: 1.3 };

function analyzeSentiment(text) {
  if (!text?.trim()) return { score: 0, label: "Neutral", emoji: "😐" };
  const tokens = text.toLowerCase().replace(/[^a-z\s']/g, " ").split(/\s+/).filter(Boolean);
  let score = 0;
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i], prev = tokens[i - 1] || "", prev2 = tokens[i - 2] || "";
    const negated = NEGATIONS.has(prev) || NEGATIONS.has(prev2);
    const intensifier = INTENSIFIERS[prev] || INTENSIFIERS[prev2] || 1;
    if (POSITIVE_WORDS.has(word)) score += negated ? -1 * intensifier : 1 * intensifier;
    if (NEGATIVE_WORDS.has(word)) score += negated ? 1 * intensifier : -1 * intensifier;
  }
  const norm = Math.max(-1, Math.min(1, score / Math.max(tokens.length * 0.3, 1)));
  if (norm > 0.1) return { score: norm, label: "Positive", emoji: "😊" };
  if (norm < -0.1) return { score: norm, label: "Negative", emoji: "😞" };
  return { score: norm, label: "Neutral", emoji: "😐" };
}

function getWordFreq(texts) {
  const stopWords = new Set(["the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with", "is", "was", "are", "were", "be", "been", "being", "have", "has", "had", "do", "does", "did", "will", "would", "could", "should", "may", "might", "shall", "can", "this", "that", "these", "those", "it", "its", "i", "you", "he", "she", "we", "they", "my", "your", "his", "her", "our", "their", "me", "him", "us", "them", "from", "by", "as", "so", "if", "not", "no", "up", "out", "about", "what", "which", "who", "how", "when", "where", "all", "just", "more", "also", "than", "then", "there", "some", "any", "each", "every", "into", "over", "after", "before", "through", "during", "while", "because", "since", "though", "although", "however", "therefore"]);
  const freq = {};
  texts.forEach(t => {
    t.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).forEach(w => {
      if (w.length > 2 && !stopWords.has(w)) freq[w] = (freq[w] || 0) + 1;
    });
  });
  return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 30);
}

// ── Design Tokens ─────────────────────────────────────────────────────────────
const C = {
  pos: "#4ade80", neg: "#f87171", neu: "#94a3b8",
  bg: "#0a0f1e", card: "#111827", border: "#1e293b",
  accent: "#f472b6", text: "#e2e8f0", muted: "#64748b"
};

// ── Global Styles ─────────────────────────────────────────────────────────────
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Space+Grotesk:wght@500;700&display=swap');

  * { box-sizing: border-box; }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes scaleIn {
    from { opacity: 0; transform: scale(0.92); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes slideDown {
    from { opacity: 0; transform: translateY(-10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes pulse-glow {
    0%, 100% { box-shadow: 0 0 0 0 rgba(244,114,182,0); }
    50%       { box-shadow: 0 0 18px 4px rgba(244,114,182,0.18); }
  }
  @keyframes float {
    0%, 100% { transform: translateY(0px); }
    50%       { transform: translateY(-5px); }
  }
  @keyframes barGrow {
    from { transform: scaleY(0); transform-origin: bottom; }
    to   { transform: scaleY(1); transform-origin: bottom; }
  }
  @keyframes wordPop {
    from { opacity: 0; transform: scale(0.7); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes shimmer {
    0%   { background-position: -200% center; }
    100% { background-position: 200% center; }
  }

  .viberr-btn-primary {
    transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease !important;
  }
  .viberr-btn-primary:hover:not(:disabled) {
    transform: translateY(-2px) scale(1.03);
    box-shadow: 0 6px 24px rgba(244,114,182,0.35);
  }
  .viberr-btn-primary:active:not(:disabled) {
    transform: scale(0.97);
  }

  .viberr-tab {
    transition: all 0.22s ease !important;
  }
  .viberr-tab:hover {
    border-color: rgba(244,114,182,0.5) !important;
    color: #e2e8f0 !important;
  }

  .viberr-card {
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  .viberr-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 32px rgba(0,0,0,0.3);
  }

  .viberr-stat-card {
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  .viberr-stat-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 24px rgba(0,0,0,0.4);
  }

  .viberr-word {
    transition: opacity 0.2s ease, transform 0.2s ease !important;
    display: inline-block;
  }
  .viberr-word:hover {
    transform: scale(1.18) !important;
    opacity: 1 !important;
  }

  .viberr-textarea {
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .viberr-textarea:focus {
    border-color: rgba(244,114,182,0.5) !important;
    box-shadow: 0 0 0 3px rgba(244,114,182,0.08);
    outline: none;
  }

  .viberr-row {
    transition: background 0.15s ease;
  }
  .viberr-row:hover {
    background: rgba(255,255,255,0.03);
    border-radius: 6px;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
`;

// ── Word Cloud ────────────────────────────────────────────────────────────────
function WordCloud({ words }) {
  if (!words.length) return (
    <p style={{ color: C.muted, fontSize: 13, textAlign: "center", marginTop: 24 }}>
      Analyze some text to see word cloud
    </p>
  );
  const max = words[0][1];
  const colors = ["#f472b6", "#4ade80", "#818cf8", "#fb923c", "#a78bfa", "#34d399", "#fbbf24"];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", padding: "8px 0" }}>
      {words.map(([word, count], i) => {
        const size = 11 + Math.round((count / max) * 20);
        const delay = `${i * 0.03}s`;
        return (
          <span
            key={word}
            className="viberr-word"
            style={{
              fontSize: size,
              color: colors[i % colors.length],
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: count === max ? 700 : 500,
              opacity: 0.7 + (count / max) * 0.3,
              cursor: "default",
              animation: `wordPop 0.4s ease ${delay} both`,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
}

// ── Animated Stat Card ────────────────────────────────────────────────────────
function StatCard({ label, val, color, delay }) {
  return (
    <div
      className="viberr-stat-card"
      style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: 12,
        padding: "16px 12px",
        textAlign: "center",
        animation: `fadeUp 0.5s ease ${delay} both`,
      }}
    >
      <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 24, fontWeight: 700, color }}>{val}</div>
      <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{label}</div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function Viberr() {
  const [tab, setTab] = useState("single");
  const [inputText, setInputText] = useState("");
  const [result, setResult] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [csvError, setCsvError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const handleAnalyze = () => {
    if (!inputText.trim()) return;
    setAnalyzing(true);
    setResult(null);
    setTimeout(() => {
      setResult(analyzeSentiment(inputText));
      setAnalyzing(false);
    }, 500);
  };

  const processCSV = (file) => {
    setCsvError("");
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const textCol = res.meta.fields?.find(f =>
          ["text", "review", "comment", "feedback", "content", "message", "tweet"].includes(f.toLowerCase())
        );
        if (!textCol) { setCsvError("CSV mein 'text', 'review', ya 'comment' column honi chahiye."); return; }
        const rows = res.data.map(r => ({ text: r[textCol], ...analyzeSentiment(r[textCol]) })).filter(r => r.text);
        setReviews(rows);
      },
      error: () => setCsvError("CSV parse karne mein error aaya."),
    });
  };

  const onDrop = useCallback((e) => {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file?.name.endsWith(".csv")) processCSV(file);
    else setCsvError("Sirf .csv files allowed hain.");
  }, []);

  const pos = reviews.filter(r => r.label === "Positive").length;
  const neg = reviews.filter(r => r.label === "Negative").length;
  const neu = reviews.filter(r => r.label === "Neutral").length;
  const pieData = [{ name: "Positive", value: pos }, { name: "Negative", value: neg }, { name: "Neutral", value: neu }].filter(d => d.value > 0);
  const PIE_COLORS = [C.pos, C.neg, C.neu];
  const barData = [
    { range: "-1 to -0.6", count: reviews.filter(r => r.score <= -0.6).length, fill: "#ef4444" },
    { range: "-0.6 to -0.1", count: reviews.filter(r => r.score > -0.6 && r.score <= -0.1).length, fill: "#f87171" },
    { range: "-0.1 to 0.1", count: reviews.filter(r => r.score > -0.1 && r.score <= 0.1).length, fill: C.neu },
    { range: "0.1 to 0.6", count: reviews.filter(r => r.score > 0.1 && r.score <= 0.6).length, fill: "#86efac" },
    { range: "0.6 to 1", count: reviews.filter(r => r.score > 0.6).length, fill: C.pos },
  ];
  const wordFreq = getWordFreq(reviews.map(r => r.text));
  const scoreColor = result ? (result.label === "Positive" ? C.pos : result.label === "Negative" ? C.neg : C.neu) : C.muted;

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "'DM Sans',sans-serif", padding: "24px 16px" }}>
      <style>{GLOBAL_CSS}</style>

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 32, animation: "fadeUp 0.6s ease both" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg,#f472b6,#818cf8)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18,
            animation: "float 3s ease-in-out infinite",
          }}>🎵</div>
          <h1 style={{
            fontFamily: "'Space Grotesk',sans-serif", fontSize: 28, fontWeight: 700,
            margin: 0,
            background: "linear-gradient(90deg,#f472b6,#818cf8,#f472b6)",
            backgroundSize: "200% auto",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            animation: "shimmer 3s linear infinite",
          }}>Viberr</h1>
        </div>
        <p style={{ color: C.muted, fontSize: 14, margin: 0, animation: "fadeIn 0.8s ease 0.3s both" }}>
          Feel the vibe behind every word ✨
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 28, animation: "fadeDown 0.5s ease 0.2s both" }}>
        {["single", "bulk"].map((t, i) => (
          <button
            key={t}
            className="viberr-tab"
            onClick={() => setTab(t)}
            style={{
              padding: "8px 20px", borderRadius: 8, border: "1px solid",
              borderColor: tab === t ? C.accent : C.border,
              background: tab === t ? "rgba(244,114,182,0.1)" : "transparent",
              color: tab === t ? C.accent : C.muted,
              fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 500,
              cursor: "pointer",
              animation: `fadeUp 0.5s ease ${0.1 + i * 0.1}s both`,
            }}
          >
            {t === "single" ? "✏ Single Text" : "📂 Bulk CSV"}
          </button>
        ))}
      </div>

      {/* Single Tab */}
      {tab === "single" && (
        <div style={{ maxWidth: 640, margin: "0 auto", animation: "fadeUp 0.4s ease both" }}>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24, marginBottom: 20 }}>
            <textarea
              className="viberr-textarea"
              value={inputText}
              onChange={e => { setInputText(e.target.value); setResult(null); }}
              placeholder="Type a review or tweet here... e.g. 'This product is absolutely amazing, I loved it!'"
              style={{
                width: "100%", minHeight: 120,
                background: "rgba(255,255,255,0.03)",
                border: `1px solid ${C.border}`, borderRadius: 10,
                padding: 14, color: C.text, fontSize: 15,
                fontFamily: "'DM Sans',sans-serif",
                resize: "vertical", boxSizing: "border-box", lineHeight: 1.6,
              }}
              onKeyDown={e => e.key === "Enter" && e.ctrlKey && handleAnalyze()}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
              <span style={{ fontSize: 12, color: C.muted }}>{inputText.length} characters · Ctrl+Enter to analyze</span>
              <button
                className="viberr-btn-primary"
                onClick={handleAnalyze}
                disabled={!inputText.trim() || analyzing}
                style={{
                  padding: "9px 22px", borderRadius: 8, border: "none",
                  background: inputText.trim()
                    ? "linear-gradient(135deg,#f472b6,#818cf8)"
                    : C.border,
                  color: inputText.trim() ? "#0a0f1e" : C.muted,
                  fontFamily: "'Space Grotesk',sans-serif", fontWeight: 600,
                  fontSize: 14, cursor: inputText.trim() ? "pointer" : "default",
                  animation: inputText.trim() ? "pulse-glow 2.5s ease-in-out infinite" : "none",
                }}
              >
                {analyzing ? "Analyzing..." : "Analyze →"}
              </button>
            </div>
          </div>

          {/* Result */}
          {result && (
            <div style={{
              background: C.card,
              border: `1px solid ${scoreColor}44`,
              borderRadius: 16, padding: 28, textAlign: "center",
              animation: "scaleIn 0.4s ease both",
            }}>
              <div style={{ fontSize: 52, marginBottom: 8, animation: "float 3s ease-in-out infinite" }}>
                {result.emoji}
              </div>
              <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 26, fontWeight: 700, color: scoreColor, marginBottom: 6 }}>
                {result.label}
              </div>
              <div style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>Sentiment Score</div>
              <div style={{ position: "relative", height: 10, background: "#1e293b", borderRadius: 99, overflow: "hidden", maxWidth: 320, margin: "0 auto 12px" }}>
                <div style={{
                  position: "absolute", left: "50%", top: 0, height: "100%",
                  width: `${Math.abs(result.score) * 50}%`,
                  background: scoreColor, borderRadius: 99,
                  transform: result.score >= 0 ? "translateX(0)" : "translateX(-100%)",
                  transition: "width 0.8s cubic-bezier(0.34,1.56,0.64,1)",
                }} />
                <div style={{ position: "absolute", left: "50%", top: 0, height: "100%", width: 2, background: "#334155", transform: "translateX(-50%)" }} />
              </div>
              <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 15, color: C.muted }}>
                {result.score.toFixed(3)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bulk Tab */}
      {tab === "bulk" && (
        <div style={{ maxWidth: 900, margin: "0 auto", animation: "fadeUp 0.4s ease both" }}>

          {!reviews.length && (
            <div
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              style={{
                border: `2px dashed ${dragging ? C.accent : C.border}`,
                borderRadius: 16, padding: "48px 24px", textAlign: "center",
                background: dragging ? "rgba(244,114,182,0.05)" : "transparent",
                transition: "all 0.25s ease", marginBottom: 16,
              }}
            >
              <div style={{ fontSize: 40, marginBottom: 12, animation: "float 3s ease-in-out infinite" }}>📊</div>
              <p style={{ color: C.text, fontWeight: 500, marginBottom: 6 }}>Drop your CSV file here</p>
              <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>
                CSV mein{" "}
                <code style={{ background: "#1e293b", padding: "2px 6px", borderRadius: 4 }}>text</code>,{" "}
                <code style={{ background: "#1e293b", padding: "2px 6px", borderRadius: 4 }}>review</code>, ya{" "}
                <code style={{ background: "#1e293b", padding: "2px 6px", borderRadius: 4 }}>comment</code> column honi chahiye
              </p>
              <label style={{ padding: "9px 22px", borderRadius: 8, background: "linear-gradient(135deg,#f472b6,#818cf8)", color: "#0a0f1e", fontFamily: "'Space Grotesk',sans-serif", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
                Browse File
                <input type="file" accept=".csv" style={{ display: "none" }} onChange={e => e.target.files[0] && processCSV(e.target.files[0])} />
              </label>
              {csvError && <p style={{ color: C.neg, fontSize: 13, marginTop: 12 }}>{csvError}</p>}
            </div>
          )}

          {reviews.length > 0 && (
            <>
              {/* Stat Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
                {[
                  { label: "Total", val: reviews.length, color: C.accent, delay: "0s" },
                  { label: "Positive", val: pos, color: C.pos, delay: "0.08s" },
                  { label: "Negative", val: neg, color: C.neg, delay: "0.16s" },
                  { label: "Neutral", val: neu, color: C.neu, delay: "0.24s" },
                ].map(s => <StatCard key={s.label} {...s} />)}
              </div>

              {/* Charts */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
                <div className="viberr-card" style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20, animation: "fadeUp 0.5s ease 0.1s both" }}>
                  <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 14, color: C.muted, marginBottom: 16, marginTop: 0 }}>DISTRIBUTION</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={3}>
                        {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 13 }} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: C.muted }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="viberr-card" style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20, animation: "fadeUp 0.5s ease 0.2s both" }}>
                  <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 14, color: C.muted, marginBottom: 16, marginTop: 0 }}>SCORE RANGES</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={barData} barSize={18}>
                      <XAxis dataKey="range" tick={{ fontSize: 9, fill: C.muted }} />
                      <YAxis tick={{ fontSize: 10, fill: C.muted }} allowDecimals={false} />
                      <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 13 }} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {barData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Word Cloud */}
              <div className="viberr-card" style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20, marginBottom: 20, animation: "fadeUp 0.5s ease 0.3s both" }}>
                <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 14, color: C.muted, marginBottom: 16, marginTop: 0 }}>WORD CLOUD</h3>
                <WordCloud words={wordFreq} />
              </div>

              {/* Table */}
              <div className="viberr-card" style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20, animation: "fadeUp 0.5s ease 0.4s both" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 14, color: C.muted, margin: 0 }}>RESULTS ({reviews.length} entries)</h3>
                  <button onClick={() => { setReviews([]); setCsvError(""); }} style={{ fontSize: 12, color: C.muted, background: "none", border: "none", cursor: "pointer", padding: "4px 8px" }}>Clear ✕</button>
                </div>
                <div style={{ maxHeight: 280, overflowY: "auto" }}>
                  {reviews.slice(0, 100).map((r, i) => (
                    <div
                      key={i}
                      className="viberr-row"
                      style={{
                        display: "flex", alignItems: "flex-start", gap: 12,
                        padding: "10px 6px",
                        borderBottom: i < reviews.length - 1 ? `1px solid ${C.border}` : "none",
                        animation: `fadeIn 0.3s ease ${Math.min(i * 0.02, 0.5)}s both`,
                      }}
                    >
                      <span style={{ fontSize: 18, flexShrink: 0 }}>{r.emoji}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ margin: 0, fontSize: 13, color: C.text, lineHeight: 1.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.text}</p>
                      </div>
                      <span style={{ fontSize: 12, color: r.label === "Positive" ? C.pos : r.label === "Negative" ? C.neg : C.neu, flexShrink: 0, fontFamily: "'Space Grotesk',sans-serif", fontWeight: 600 }}>{r.label}</span>
                      <span style={{ fontSize: 11, color: C.muted, flexShrink: 0, width: 40, textAlign: "right" }}>{r.score.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <p style={{ textAlign: "center", color: C.muted, fontSize: 11, marginTop: 32, animation: "fadeIn 1s ease 0.5s both" }}>
        Viberr · Built with React + Recharts
      </p>
    </div>
  );
}
