import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data", "profile-metrics.json");
const ASSETS_DIR = path.join(ROOT, "assets");

const FONT_SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', 'Helvetica Neue', Arial, sans-serif";
const FONT_MONO =
  "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";

const THEMES = {
  dark: {
    canvas: "#070B12",
    surface: "#0C121E",
    surfaceAlt: "#101828",
    surfaceGradEnd: "#090E18",
    border: "#1E293B",
    borderStrong: "#2E3F5B",
    grid: "#151F30",
    text: "#F8FAFC",
    textSoft: "#CBD5E1",
    textMuted: "#94A3B8",
    textDim: "#64748B",
    emerald: "#10B981",
    emeraldSoft: "rgba(16, 185, 129, 0.14)",
    emeraldBorder: "rgba(16, 185, 129, 0.35)",
    sky: "#38BDF8",
    skySoft: "rgba(56, 189, 248, 0.13)",
    skyBorder: "rgba(56, 189, 248, 0.32)",
    violet: "#A78BFA",
    violetSoft: "rgba(167, 139, 250, 0.14)",
    violetBorder: "rgba(167, 139, 250, 0.32)",
    amber: "#F59E0B",
    amberSoft: "rgba(245, 158, 11, 0.14)",
    amberBorder: "rgba(245, 158, 11, 0.34)",
    track: "#172033",
    pillBg: "#111A2C",
    pillBorder: "#24324A",
    chipBg: "#0D1524",
    termBar: "#0B111C",
    glow1: "#10B981",
    glow1Op: "0.20",
    glow2: "#38BDF8",
    glow2Op: "0.14",
    glow3: "#A78BFA",
    glow3Op: "0.12",
    waveOp1: "0.18",
    waveOp2: "0.11",
    outerRadius: "20",
    dotShadow: "0.4",
    goldAccent: "#FBBF24",
  },
  light: {
    canvas: "#FFFFFF",
    surface: "#F8FAFC",
    surfaceAlt: "#F1F5F9",
    surfaceGradEnd: "#F1F5F9",
    border: "#E2E8F0",
    borderStrong: "#CBD5E1",
    grid: "#E8EEF5",
    text: "#0F172A",
    textSoft: "#334155",
    textMuted: "#475569",
    textDim: "#64748B",
    emerald: "#059669",
    emeraldSoft: "rgba(5, 150, 105, 0.10)",
    emeraldBorder: "rgba(5, 150, 105, 0.28)",
    sky: "#0284C7",
    skySoft: "rgba(2, 132, 199, 0.10)",
    skyBorder: "rgba(2, 132, 199, 0.28)",
    violet: "#7C3AED",
    violetSoft: "rgba(124, 58, 237, 0.10)",
    violetBorder: "rgba(124, 58, 237, 0.26)",
    amber: "#D97706",
    amberSoft: "rgba(217, 119, 6, 0.10)",
    amberBorder: "rgba(217, 119, 6, 0.28)",
    track: "#E2E8F0",
    pillBg: "#FFFFFF",
    pillBorder: "#CBD5E1",
    chipBg: "#FFFFFF",
    termBar: "#EEF2F7",
    glow1: "#10B981",
    glow1Op: "0.11",
    glow2: "#0EA5E9",
    glow2Op: "0.09",
    glow3: "#8B5CF6",
    glow3Op: "0.07",
    waveOp1: "0.13",
    waveOp2: "0.08",
    outerRadius: "20",
    dotShadow: "0.1",
    goldAccent: "#D97706",
  },
};

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function trimTrailingFutureZero(values) {
  const arr = [...(values || [])];
  while (arr.length > 12 && arr[arr.length - 1] === 0) {
    arr.pop();
  }
  return arr;
}

function buildSmoothSparklinePaths(values, x0, y0, width, height) {
  const data = values.length >= 2 ? values : [0, 1];
  const maxVal = Math.max(...data, 1);
  const stepX = width / (data.length - 1);

  const pts = data.map((v, i) => ({
    x: Number((x0 + i * stepX).toFixed(2)),
    y: Number((y0 + height - (v / maxVal) * height).toFixed(2)),
    v,
  }));

  let line = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const cx = Number(((prev.x + curr.x) / 2).toFixed(2));
    line += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
  }

  const baseY = Number((y0 + height).toFixed(2));
  const area = `${line} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`;

  let peakIdx = 0;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].v > pts[peakIdx].v) peakIdx = i;
  }

  return { line, area, pts, peak: pts[peakIdx], maxVal };
}

function svgWrapper({ width, height, title, css, defs, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
    ${css || ""}
  </style>
  <defs>
    ${defs || ""}
  </defs>
  ${body}
</svg>
`;
}

// ---------------------------------------------------------------------------
// 1. HERO BANNER (1200 x 320)
// ---------------------------------------------------------------------------
function renderHero(m, mode) {
  const t = THEMES[mode];
  const c = m.contributions;
  const totalTxt = `${fmtNum(c.total)}+`;
  const streakTxt = `${c.maxStreak}d`;
  const year = m.year;

  const chips = [
    { label: `${totalTxt} Contribs (${year})`, accent: t.emerald, w: 198 },
    { label: `${streakTxt} Max Streak`, accent: t.sky, w: 148 },
    { label: `Polyglot: Rust · Go · TS · Py`, accent: t.violet, w: 238 },
    { label: `AI Agents · GovTech · Space`, accent: t.amber, w: 226 },
  ];

  let chipX = 48;
  const chipNodes = chips
    .map((ch) => {
      const node = `
      <g transform="translate(${chipX}, 238)">
        <rect x="0" y="0" width="${ch.w}" height="38" rx="10" fill="${t.chipBg}" stroke="${t.borderStrong}" stroke-width="1"/>
        <circle cx="16" cy="19" r="3.5" fill="${ch.accent}"/>
        <text x="28" y="23.5" class="mono" font-size="11.5" font-weight="600" fill="${t.textSoft}">${esc(ch.label)}</text>
      </g>`;
      chipX += ch.w + 14;
      return node;
    })
    .join("");

  return svgWrapper({
    width: 1200,
    height: 320,
    title: `Gustavo Mendes — @gustavofullstack Hero Banner (${mode})`,
    css: `
      @keyframes pulseDot {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.35; }
      }
      @keyframes ringPulse {
        0% { transform: scale(0.96); opacity: 0.48; }
        50% { transform: scale(1.04); opacity: 0.16; }
        100% { transform: scale(0.96); opacity: 0.48; }
      }
      @keyframes orbitSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes orbitSpinRev {
        from { transform: rotate(360deg); }
        to { transform: rotate(0deg); }
      }
      .pulse { animation: pulseDot 2.2s ease-in-out infinite; }
      .orbit-a { transform-origin: 990px 158px; animation: orbitSpin 38s linear infinite; }
      .orbit-b { transform-origin: 990px 158px; animation: orbitSpinRev 54s linear infinite; }
      .ring-p { transform-origin: 990px 158px; animation: ringPulse 5.5s ease-in-out infinite; }
    `,
    defs: `
      <linearGradient id="heroBg-${mode}" x1="0" y1="0" x2="1200" y2="320" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="55%" stop-color="${t.canvas}"/>
        <stop offset="100%" stop-color="${t.surfaceGradEnd}"/>
      </linearGradient>
      <linearGradient id="heroAccent-${mode}" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.emerald}" stop-opacity="0.95"/>
        <stop offset="48%" stop-color="${t.sky}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="${t.violet}" stop-opacity="0.75"/>
      </linearGradient>
      <linearGradient id="nameGrad-${mode}" x1="0" y1="0" x2="540" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.text}"/>
        <stop offset="70%" stop-color="${t.text}"/>
        <stop offset="100%" stop-color="${t.emerald}"/>
      </linearGradient>
      <radialGradient id="glowA-${mode}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(990 140) scale(360 280)">
        <stop offset="0%" stop-color="${t.glow1}" stop-opacity="${t.glow1Op}"/>
        <stop offset="100%" stop-color="${t.glow1}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glowB-${mode}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(180 60) scale(360 240)">
        <stop offset="0%" stop-color="${t.glow2}" stop-opacity="${t.glow2Op}"/>
        <stop offset="100%" stop-color="${t.glow2}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glowC-${mode}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(720 310) scale(300 200)">
        <stop offset="0%" stop-color="${t.glow3}" stop-opacity="${t.glow3Op}"/>
        <stop offset="100%" stop-color="${t.glow3}" stop-opacity="0"/>
      </radialGradient>
      <pattern id="gridPat-${mode}" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${t.grid}" stroke-width="0.9"/>
      </pattern>
      <clipPath id="heroClip-${mode}">
        <rect x="1" y="1" width="1198" height="318" rx="20"/>
      </clipPath>
    `,
    body: `
      <g clip-path="url(#heroClip-${mode})">
        <rect x="0" y="0" width="1200" height="320" fill="url(#heroBg-${mode})"/>
        <rect x="0" y="0" width="1200" height="320" fill="url(#gridPat-${mode})" opacity="0.58"/>
        <rect x="0" y="0" width="1200" height="320" fill="url(#glowA-${mode})"/>
        <rect x="0" y="0" width="1200" height="320" fill="url(#glowB-${mode})"/>
        <rect x="0" y="0" width="1200" height="320" fill="url(#glowC-${mode})"/>

        <!-- Top hairline accent bar -->
        <rect x="0" y="0" width="1200" height="3" fill="url(#heroAccent-${mode})"/>

        <!-- Architectural Orbital Emblem (Right Side) -->
        <g opacity="0.95">
          <circle class="ring-p" cx="990" cy="158" r="142" stroke="${t.emerald}" stroke-opacity="0.18" stroke-width="1"/>
          <circle cx="990" cy="158" r="108" stroke="${t.borderStrong}" stroke-width="1" stroke-dasharray="4 6"/>
          <circle cx="990" cy="158" r="70" stroke="${t.sky}" stroke-opacity="0.28" stroke-width="1"/>
          <g class="orbit-a">
            <circle cx="990" cy="158" r="108" stroke="url(#heroAccent-${mode})" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="90 590"/>
            <circle cx="1098" cy="158" r="4.5" fill="${t.emerald}"/>
            <circle cx="1098" cy="158" r="9" fill="${t.emerald}" fill-opacity="0.22"/>
          </g>
          <g class="orbit-b">
            <circle cx="990" cy="158" r="70" stroke="${t.violet}" stroke-opacity="0.45" stroke-width="1.2" stroke-dasharray="45 395"/>
            <circle cx="990" cy="88" r="3.5" fill="${t.sky}"/>
            <circle cx="920" cy="158" r="3" fill="${t.violet}"/>
          </g>
          <!-- Center Core Hex -->
          <polygon points="990,126 1018,142 1018,174 990,190 962,174 962,142" fill="${t.surfaceAlt}" stroke="${t.emerald}" stroke-opacity="0.65" stroke-width="1.5"/>
          <text x="990" y="164" text-anchor="middle" class="mono" font-size="14" font-weight="700" fill="${t.emerald}">GM</text>

          <!-- Coordinates Tag -->
          <rect x="908" y="246" width="164" height="26" rx="6" fill="${t.chipBg}" stroke="${t.borderStrong}" stroke-width="1"/>
          <text x="990" y="263" text-anchor="middle" class="mono" font-size="10.5" font-weight="600" letter-spacing="0.6" fill="${t.textSoft}">18.9186°S · 48.2772°W</text>
        </g>

        <!-- Status Badge -->
        <g transform="translate(48, 42)">
          <rect x="0" y="0" width="468" height="30" rx="15" fill="${t.emeraldSoft}" stroke="${t.emeraldBorder}" stroke-width="1"/>
          <circle class="pulse" cx="17" cy="15" r="4" fill="${t.emerald}"/>
          <text x="30" y="19.5" class="mono" font-size="11.2" font-weight="600" letter-spacing="0.7" fill="${t.emerald}">ONLINE · ARCHITECTING AUTONOMOUS SYSTEMS · BR</text>
        </g>

        <!-- Display Name and Handle -->
        <text x="48" y="138" class="sans" font-size="52" font-weight="800" letter-spacing="-1.6" fill="url(#nameGrad-${mode})">Gustavo Mendes</text>
        <text x="48" y="170" class="mono" font-size="15.5" font-weight="600" fill="${t.sky}">@gustavofullstack</text>
        <text x="224" y="170" class="mono" font-size="14" fill="${t.textDim}">/</text>
        <text x="242" y="170" class="sans" font-size="14.5" font-weight="500" fill="${t.textMuted}">Uberlândia, MG · Brazil (UTC-3)</text>

        <!-- Value Proposition -->
        <text x="48" y="206" class="sans" font-size="16.5" font-weight="500" fill="${t.textSoft}">Founder @ TriQHub  ·  Principal Systems &amp; AI Architect  ·  NASA Space Apps 2026</text>

        <!-- Bottom Telemetry Chips -->
        ${chipNodes}
      </g>

      <rect x="1" y="1" width="1198" height="318" rx="20" stroke="${t.border}" stroke-width="1.2"/>
    `,
  });
}

// ---------------------------------------------------------------------------
// 2. TELEMETRY DASHBOARD (1200 x 310)
// ---------------------------------------------------------------------------
function renderTelemetry(m, mode) {
  const t = THEMES[mode];
  const c = m.contributions;
  const sparkData = trimTrailingFutureZero(m.weeklySparkline);
  const { line, area, peak, maxVal } = buildSmoothSparklinePaths(sparkData, 28, 178, 528, 72);

  // Stacked language bar (width 528)
  const barX = 644;
  const barY = 76;
  const barW = 528;
  const langs = m.languages || [];

  let stackCursor = 0;
  const stackedSegs = langs
    .map((l, idx) => {
      const segW = idx === langs.length - 1
        ? Math.max(0, barW - stackCursor)
        : Number(((l.percentage / 100) * barW).toFixed(2));
      const rect = `<rect x="${(barX + stackCursor).toFixed(2)}" y="${barY}" width="${Math.max(segW, 2).toFixed(2)}" height="12" fill="${l.color}"/>`;
      stackCursor += segW;
      return rect;
    })
    .join("");

  const langRows = langs
    .map((l, idx) => {
      const y = 108 + idx * 27.5;
      const trackW = 290;
      const fillW = Math.max(6, Number(((l.percentage / 100) * trackW).toFixed(1)));
      return `
      <g transform="translate(644, ${y.toFixed(1)})">
        <circle cx="5" cy="9" r="4.5" fill="${l.color}"/>
        <text x="18" y="13" class="sans" font-size="13" font-weight="600" fill="${t.textSoft}">${esc(l.name)}</text>
        <rect x="164" y="4.5" width="${trackW}" height="8" rx="4" fill="${t.track}"/>
        <rect x="164" y="4.5" width="${fillW}" height="8" rx="4" fill="${l.color}"/>
        <text x="528" y="13" text-anchor="end" class="mono" font-size="12" font-weight="700" fill="${t.text}">${l.percentage.toFixed(1)}%</text>
      </g>`;
    })
    .join("");

  const miniKpis = [
    { val: `${c.maxStreak}d`, label: "MAX STREAK", color: t.sky },
    { val: `${c.activeDays}`, label: "ACTIVE DAYS", color: t.emerald },
    { val: `${fmtNum(c.peakDay.count)}`, label: "PEAK DAY", color: t.amber },
    { val: `${fmtNum(c.pullRequests)}`, label: "PULL REQUESTS", color: t.violet },
  ];

  const miniNodes = miniKpis
    .map((k, idx) => {
      const mx = 28 + idx * 134;
      return `
      <g transform="translate(${mx}, 116)">
        <rect x="0" y="0" width="124" height="44" rx="10" fill="${t.chipBg}" stroke="${t.border}" stroke-width="1"/>
        <text x="12" y="20" class="mono" font-size="15.5" font-weight="700" fill="${k.color}">${esc(k.val)}</text>
        <text x="12" y="35" class="mono" font-size="9.5" font-weight="600" letter-spacing="0.5" fill="${t.textMuted}">${esc(k.label)}</text>
      </g>`;
    })
    .join("");

  const scopeBadge =
    m.scope === "public+private-verified"
      ? "VERIFIED · PUBLIC + PRIVATE"
      : "VERIFIED · PUBLIC SNAPSHOT";

  return svgWrapper({
    width: 1200,
    height: 310,
    title: `Engineering Velocity & Codebase Telemetry (${mode})`,
    css: `
      @keyframes sparkPulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.35; }
      }
      .sp-pulse { animation: sparkPulse 2s ease-in-out infinite; }
    `,
    defs: `
      <linearGradient id="cardBg-${mode}" x1="0" y1="0" x2="0" y2="310" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceGradEnd}"/>
      </linearGradient>
      <linearGradient id="sparkArea-${mode}" x1="0" y1="176" x2="0" y2="254" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.emerald}" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="${t.emerald}" stop-opacity="0.01"/>
      </linearGradient>
      <linearGradient id="sparkLine-${mode}" x1="28" y1="0" x2="556" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.sky}"/>
        <stop offset="55%" stop-color="${t.emerald}"/>
        <stop offset="100%" stop-color="${t.violet}"/>
      </linearGradient>
      <clipPath id="stackClip-${mode}">
        <rect x="${barX}" y="${barY}" width="${barW}" height="12" rx="6"/>
      </clipPath>
    `,
    body: `
      <!-- LEFT CARD: VELOCITY -->
      <rect x="1" y="1" width="583" height="308" rx="18" fill="url(#cardBg-${mode})" stroke="${t.border}" stroke-width="1.2"/>
      <text x="28" y="34" class="mono" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${t.emerald}">ENGINEERING VELOCITY // ${m.year}</text>
      <rect x="444" y="19" width="114" height="22" rx="6" fill="${t.emeraldSoft}" stroke="${t.emeraldBorder}" stroke-width="0.9"/>
      <text x="501" y="33.5" text-anchor="middle" class="mono" font-size="9.5" font-weight="700" fill="${t.emerald}">${c.currentStreak}d LIVE STREAK</text>

      <!-- Hero KPI -->
      <text x="28" y="92" class="sans" font-size="48" font-weight="800" letter-spacing="-1.6" fill="${t.text}">${fmtNum(c.total)}</text>
      <text x="218" y="74" class="sans" font-size="14" font-weight="600" fill="${t.text}">Total Contributions</text>
      <text x="218" y="93" class="mono" font-size="11.2" fill="${t.textSoft}">${fmtNum(c.publicCommits)} public · ${fmtNum(c.restricted)} private · ${fmtNum(c.issues)} issues</text>

      <!-- 4 Mini KPIs -->
      ${miniNodes}

      <!-- Sparkline Baseline Guides -->
      <line x1="28" y1="178" x2="556" y2="178" stroke="${t.grid}" stroke-width="1" stroke-dasharray="3 4"/>
      <line x1="28" y1="214" x2="556" y2="214" stroke="${t.grid}" stroke-width="1" stroke-dasharray="3 4"/>
      <line x1="28" y1="250" x2="556" y2="250" stroke="${t.border}" stroke-width="1"/>

      <!-- Weekly Sparkline Area + Line -->
      <path d="${area}" fill="url(#sparkArea-${mode})"/>
      <path d="${line}" fill="none" stroke="url(#sparkLine-${mode})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="sp-pulse" cx="${peak.x}" cy="${peak.y}" r="8" fill="${t.emerald}" fill-opacity="0.25"/>
      <circle cx="${peak.x}" cy="${peak.y}" r="3.6" fill="${t.emerald}" stroke="${t.canvas}" stroke-width="1.5"/>

      <text x="28" y="274" class="mono" font-size="10.5" fill="${t.textMuted}">WEEKLY ACTIVITY CURVE (${sparkData.length}w)</text>
      <text x="556" y="274" text-anchor="end" class="mono" font-size="10.5" font-weight="600" fill="${t.emerald}">Peak week: ${fmtNum(maxVal)} contribs</text>
      <text x="28" y="293" class="mono" font-size="10" fill="${t.textMuted}">${esc(scopeBadge)} · Updated ${esc(m.updatedAt)}</text>

      <!-- RIGHT CARD: CODEBASE TELEMETRY -->
      <rect x="616" y="1" width="583" height="308" rx="18" fill="url(#cardBg-${mode})" stroke="${t.border}" stroke-width="1.2"/>
      <text x="644" y="34" class="mono" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${t.sky}">PRODUCTION CODEBASE TELEMETRY</text>
      <rect x="1044" y="19" width="128" height="22" rx="6" fill="${t.skySoft}" stroke="${t.skyBorder}" stroke-width="0.9"/>
      <text x="1108" y="33.5" text-anchor="middle" class="mono" font-size="9.5" font-weight="700" fill="${t.sky}">${m.reposAnalyzed} ANALYZED</text>

      <text x="644" y="61" class="sans" font-size="13" font-weight="500" fill="${t.textSoft}">Byte-weighted primary languages across owned &amp; org repositories</text>

      <!-- Stacked Bar -->
      <rect x="${barX}" y="${barY}" width="${barW}" height="12" rx="6" fill="${t.track}"/>
      <g clip-path="url(#stackClip-${mode})">${stackedSegs}</g>

      <!-- Language Breakdown Rows -->
      ${langRows}

      <!-- Footer Note -->
      <line x1="644" y1="274" x2="1172" y2="274" stroke="${t.border}" stroke-width="1"/>
      <text x="644" y="293" class="mono" font-size="10" fill="${t.textMuted}">Excludes notebooks &amp; markup · Source: GitHub GraphQL API</text>
      <text x="1172" y="293" text-anchor="end" class="mono" font-size="10" font-weight="600" fill="${t.textSoft}">Rust · Go · TS · Python</text>
    `,
  });
}

// ---------------------------------------------------------------------------
// 3. FLAGSHIP ECOSYSTEM BENTO (1200 x 340)
// ---------------------------------------------------------------------------
function renderEcosystem(mode) {
  const t = THEMES[mode];

  const projects = [
    {
      x: 1,
      y: 44,
      badge: "SAAS PLATFORM",
      accent: t.emerald,
      soft: t.emeraldSoft,
      border: t.emeraldBorder,
      title: "TriQHub",
      desc1: "Multi-tenant enterprise core, TriQMap &amp; unified corporate",
      desc2: "infrastructure engineered for high availability and scale.",
      pills: ["Rust 2024", "Go 1.26", "TypeScript", "PG18 + PostGIS"],
      icon: `<polygon points="18,6 28,12 28,24 18,30 8,24 8,12" stroke="${t.emerald}" stroke-width="1.8" fill="none"/><circle cx="18" cy="18" r="3.5" fill="${t.emerald}"/>`,
    },
    {
      x: 616,
      y: 44,
      badge: "AGENTIC AI",
      accent: t.violet,
      soft: t.violetSoft,
      border: t.violetBorder,
      title: "KHAOS &amp; Skynet Harness",
      desc1: "Autonomous multi-agent runtime, MCP/ACP tool catalog",
      desc2: "and LLM orchestration built for zero-friction automation.",
      pills: ["Rust", "Go", "Python", "MCP / ACP", "Burn"],
      icon: `<circle cx="18" cy="18" r="10" stroke="${t.violet}" stroke-width="1.6" fill="none"/><circle cx="18" cy="18" r="3.5" fill="${t.violet}"/><line x1="18" y1="5" x2="18" y2="11" stroke="${t.violet}" stroke-width="1.6"/><line x1="18" y1="25" x2="18" y2="31" stroke="${t.violet}" stroke-width="1.6"/><line x1="5" y1="18" x2="11" y2="18" stroke="${t.violet}" stroke-width="1.6"/><line x1="25" y1="18" x2="31" y2="18" stroke="${t.violet}" stroke-width="1.6"/>`,
    },
    {
      x: 1,
      y: 200,
      badge: "GOVTECH",
      accent: t.sky,
      soft: t.skySoft,
      border: t.skyBorder,
      title: "TriQHub Bidding",
      desc1: "Public procurement intelligence &amp; school protection",
      desc2: "platform powered by row-level security and distributed queues.",
      pills: ["Go 1.26", "Rust", "PG18 RLS", "Valkey", "K8s"],
      icon: `<path d="M18 6 L28 10 V18 C28 24 23.5 28 18 30 C12.5 28 8 24 8 18 V10 Z" stroke="${t.sky}" stroke-width="1.8" fill="none"/><path d="M14 18 L17 21 L23 15" stroke="${t.sky}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    },
    {
      x: 616,
      y: 200,
      badge: "NASA SPACE APPS 2026",
      accent: t.amber,
      soft: t.amberSoft,
      border: t.amberBorder,
      title: "BRASPACE / MoonProof",
      desc1: "Lunar South Pole landing site navigator with 3D terrain,",
      desc2: "horizon masking &amp; Sun/Earth visibility windows.",
      pills: ["Three.js", "Go", "Rust", "GIS", "CF Workers"],
      icon: `<circle cx="18" cy="18" r="10" stroke="${t.amber}" stroke-width="1.8" fill="none"/><path d="M10 14 Q18 19 26 14" stroke="${t.amber}" stroke-width="1.3" fill="none"/><circle cx="24" cy="11" r="2.2" fill="${t.amber}"/>`,
    },
  ];

  const cards = projects
    .map((p) => {
      let px = 26;
      const pillNodes = p.pills
        .map((label) => {
          const pw = Math.max(54, Math.round(label.length * 6.9 + 20));
          const node = `
          <g transform="translate(${px}, 96)">
            <rect x="0" y="0" width="${pw}" height="24" rx="6" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1"/>
            <text x="${(pw / 2).toFixed(1)}" y="15.5" text-anchor="middle" class="mono" font-size="10.2" font-weight="600" fill="${t.textSoft}">${esc(label)}</text>
          </g>`;
          px += pw + 8;
          return node;
        })
        .join("");

      const badgeW = Math.max(96, Math.round(p.badge.length * 6.6 + 22));
      const badgeX = 583 - 24 - badgeW;

      return `
      <g transform="translate(${p.x}, ${p.y})">
        <rect x="0" y="0" width="583" height="136" rx="16" fill="url(#ecoCard-${mode})" stroke="${t.border}" stroke-width="1.2"/>
        <rect x="0" y="18" width="3" height="100" rx="1.5" fill="${p.accent}"/>

        <!-- Icon Box -->
        <rect x="26" y="18" width="36" height="36" rx="10" fill="${p.soft}" stroke="${p.border}" stroke-width="1"/>
        <g transform="translate(26, 18)">${p.icon}</g>

        <!-- Title and Badge -->
        <text x="74" y="34" class="sans" font-size="17" font-weight="700" fill="${t.text}">${p.title}</text>
        <text x="74" y="51" class="sans" font-size="12.2" fill="${t.textMuted}">${p.desc1}</text>
        <text x="74" y="68" class="sans" font-size="12.2" fill="${t.textMuted}">${p.desc2}</text>

        <rect x="${badgeX}" y="18" width="${badgeW}" height="22" rx="6" fill="${p.soft}" stroke="${p.border}" stroke-width="0.9"/>
        <text x="${(badgeX + badgeW / 2).toFixed(1)}" y="32.5" text-anchor="middle" class="mono" font-size="9.2" font-weight="700" letter-spacing="0.5" fill="${p.accent}">${esc(p.badge)}</text>

        <!-- Tech Pills -->
        ${pillNodes}
      </g>`;
    })
    .join("");

  return svgWrapper({
    width: 1200,
    height: 340,
    title: `Flagship Architecture & Systems Ecosystem (${mode})`,
    defs: `
      <linearGradient id="ecoCard-${mode}" x1="0" y1="0" x2="0" y2="136" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceGradEnd}"/>
      </linearGradient>
    `,
    body: `
      <text x="4" y="24" class="mono" font-size="11.5" font-weight="700" letter-spacing="1.4" fill="${t.textMuted}">01 // FLAGSHIP ARCHITECTURE &amp; SYSTEMS</text>
      <line x1="330" y1="20" x2="1196" y2="20" stroke="${t.border}" stroke-width="1"/>
      <text x="1196" y="24" text-anchor="end" class="mono" font-size="10.5" fill="${t.textDim}">PRODUCTION · 2026</text>
      ${cards}
    `,
  });
}

// ---------------------------------------------------------------------------
// 4. TECH RADAR & STACK MATRIX (1200 x 250)
// ---------------------------------------------------------------------------
function renderRadar(mode) {
  const t = THEMES[mode];

  const cols = [
    {
      num: "01",
      title: "CORE LANGUAGES",
      accent: t.emerald,
      soft: t.emeraldSoft,
      border: t.emeraldBorder,
      items: ["TypeScript & Node 24", "Rust 2024", "Go 1.26", "Python 3.13", "SQL / PLpgSQL", "Swift & Astro"],
    },
    {
      num: "02",
      title: "AI & AGENTIC",
      accent: t.violet,
      soft: t.violetSoft,
      border: t.violetBorder,
      items: ["LLM Orchestration", "MCP & ACP Protocols", "Multi-Agent Runtimes", "RAG / pgvector", "PyTorch & Burn", "Autonomous Ops"],
    },
    {
      num: "03",
      title: "INFRA & DATA",
      accent: t.sky,
      soft: t.skySoft,
      border: t.skyBorder,
      items: ["PostgreSQL 18", "PostGIS & RLS", "Valkey & Redis", "Docker & Kubernetes", "Cloudflare Workers", "GitHub Actions CI/CD"],
    },
    {
      num: "04",
      title: "PRODUCT & WEB",
      accent: t.amber,
      soft: t.amberSoft,
      border: t.amberBorder,
      items: ["React / Next.js", "Three.js & WebGL", "WebMCP & AEO/SEO", "GovTech & SaaS", "AI E-Commerce", "Design Systems"],
    },
  ];

  const colW = 282;
  const gap = 24;

  const colNodes = cols
    .map((col, idx) => {
      const cx = idx * (colW + gap);
      const itemNodes = col.items
        .map((item, j) => {
          const iy = 72 + j * 25.5;
          return `
          <g transform="translate(20, ${iy.toFixed(1)})">
            <rect x="0" y="3" width="6" height="6" rx="1.5" fill="${col.accent}"/>
            <text x="16" y="10" class="sans" font-size="13" font-weight="500" fill="${t.textSoft}">${esc(item)}</text>
          </g>`;
        })
        .join("");

      return `
      <g transform="translate(${cx}, 44)">
        <rect x="0.5" y="0.5" width="${colW - 1}" height="240" rx="16" fill="url(#radCard-${mode})" stroke="${t.border}" stroke-width="1.2"/>
        <rect x="20" y="18" width="30" height="22" rx="6" fill="${col.soft}" stroke="${col.border}" stroke-width="0.9"/>
        <text x="35" y="33" text-anchor="middle" class="mono" font-size="10.5" font-weight="700" fill="${col.accent}">${col.num}</text>
        <text x="60" y="33" class="mono" font-size="10.5" font-weight="700" letter-spacing="0.8" fill="${t.text}">${esc(col.title)}</text>
        <line x1="20" y1="54" x2="${colW - 20}" y2="54" stroke="${t.border}" stroke-width="1"/>
        ${itemNodes}
      </g>`;
    })
    .join("");

  return svgWrapper({
    width: 1200,
    height: 292,
    title: `Technical Radar & Architecture Matrix (${mode})`,
    defs: `
      <linearGradient id="radCard-${mode}" x1="0" y1="0" x2="0" y2="240" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceGradEnd}"/>
      </linearGradient>
    `,
    body: `
      <text x="4" y="24" class="mono" font-size="11.5" font-weight="700" letter-spacing="1.4" fill="${t.textMuted}">02 // TECH RADAR &amp; ARCHITECTURE STACK</text>
      <line x1="340" y1="20" x2="1196" y2="20" stroke="${t.border}" stroke-width="1"/>
      <text x="1196" y="24" text-anchor="end" class="mono" font-size="10.5" fill="${t.textDim}">FULL-STACK TO SYSTEMS</text>
      ${colNodes}
    `,
  });
}

// ---------------------------------------------------------------------------
// 5. SYSTEM SPEC TERMINAL (1200 x 235)
// ---------------------------------------------------------------------------
function renderTerminal(mode) {
  const t = THEMES[mode];

  const rows = [
    { key: "role", val: "Founder @ TriQHub  |  Principal Systems & AI Architect", color: t.emerald },
    { key: "focus", val: "Autonomous Agentic Platforms, Distributed Systems, GovTech & Space Tech", color: t.textSoft },
    { key: "domains", val: "SaaS Multi-Tenant · AI Commerce · HealthTech · LegalTech", color: t.textSoft },
    { key: "missions", val: "TriQHub Core  ·  KHAOS AI  ·  BRASPACE MoonProof (NASA Space Apps 2026)", color: t.amber },
    { key: "ethos", val: "Ship fast, engineer for scale, automate everything that repeats.", color: t.sky },
    { key: "location", val: "Uberlândia, Minas Gerais — Brazil  (UTC-3)", color: t.textSoft },
  ];

  const rowNodes = rows
    .map((r, i) => {
      const y = 92 + i * 21;
      return `
      <text x="52" y="${y}" class="mono" font-size="12.5" font-weight="600" fill="${t.violet}">${esc(r.key)}</text>
      <text x="136" y="${y}" class="mono" font-size="12.5" fill="${t.textDim}">:</text>
      <text x="156" y="${y}" class="mono" font-size="12.5" fill="${r.color}">${esc(r.val)}</text>`;
    })
    .join("");

  return svgWrapper({
    width: 1200,
    height: 235,
    title: `System Spec Terminal — gustavofullstack (${mode})`,
    css: `
      @keyframes blink {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0; }
      }
      .cursor { animation: blink 1.1s step-end infinite; }
    `,
    defs: `
      <linearGradient id="termBg-${mode}" x1="0" y1="0" x2="0" y2="235" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.canvas}"/>
      </linearGradient>
    `,
    body: `
      <rect x="1" y="1" width="1198" height="233" rx="18" fill="url(#termBg-${mode})" stroke="${t.border}" stroke-width="1.2"/>
      <!-- Titlebar -->
      <path d="M 1 19 Q 1 1 19 1 H 1181 Q 1199 1 1199 19 V 38 H 1 Z" fill="${t.termBar}"/>
      <line x1="1" y1="38" x2="1199" y2="38" stroke="${t.border}" stroke-width="1"/>
      <circle cx="24" cy="19.5" r="5.5" fill="#EF4444"/>
      <circle cx="42" cy="19.5" r="5.5" fill="#F59E0B"/>
      <circle cx="60" cy="19.5" r="5.5" fill="#10B981"/>
      <text x="600" y="23.5" text-anchor="middle" class="mono" font-size="11.5" font-weight="600" fill="${t.textMuted}">gustavo@triqhub-core:~ — zsh (profile-spec)</text>
      <text x="1172" y="23.5" text-anchor="end" class="mono" font-size="10.5" fill="${t.emerald}">● UTF-8</text>

      <!-- Prompt Line -->
      <text x="30" y="66" class="mono" font-size="13" font-weight="700" fill="${t.emerald}">❯</text>
      <text x="48" y="66" class="mono" font-size="13" font-weight="600" fill="${t.sky}">whoami</text>
      <text x="108" y="66" class="mono" font-size="13" fill="${t.textMuted}">--architect --focus --json=false</text>

      <!-- Spec Output -->
      <line x1="34" y1="79" x2="34" y2="205" stroke="${t.emerald}" stroke-opacity="0.35" stroke-width="2"/>
      ${rowNodes}

      <!-- Closing Prompt + Blinking Cursor -->
      <text x="30" y="221" class="mono" font-size="12" font-weight="700" fill="${t.emerald}">❯</text>
      <rect class="cursor" x="48" y="210" width="8" height="13" rx="1" fill="${t.emerald}"/>
    `,
  });
}

// ---------------------------------------------------------------------------
// 6. FOOTER WAVES (1200 x 112)
// ---------------------------------------------------------------------------
function renderFooter(mode) {
  const t = THEMES[mode];
  return svgWrapper({
    width: 1200,
    height: 112,
    title: `Profile Footer — Engineered in Brazil (${mode})`,
    defs: `
      <linearGradient id="wave1-${mode}" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.emerald}" stop-opacity="${t.waveOp1}"/>
        <stop offset="50%" stop-color="${t.sky}" stop-opacity="${t.waveOp1}"/>
        <stop offset="100%" stop-color="${t.violet}" stop-opacity="${t.waveOp1}"/>
      </linearGradient>
      <linearGradient id="wave2-${mode}" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.violet}" stop-opacity="${t.waveOp2}"/>
        <stop offset="50%" stop-color="${t.emerald}" stop-opacity="${t.waveOp2}"/>
        <stop offset="100%" stop-color="${t.sky}" stop-opacity="${t.waveOp2}"/>
      </linearGradient>
      <clipPath id="footClip-${mode}">
        <rect x="1" y="1" width="1198" height="110" rx="16"/>
      </clipPath>
    `,
    body: `
      <g clip-path="url(#footClip-${mode})">
        <rect x="0" y="0" width="1200" height="112" fill="${t.surface}"/>
        <path d="M0 78 Q 220 56 450 80 T 900 76 T 1200 68 V 112 H 0 Z" fill="url(#wave1-${mode})"/>
        <path d="M0 90 Q 260 72 540 90 T 1020 84 T 1200 82 V 112 H 0 Z" fill="url(#wave2-${mode})"/>
        <text x="600" y="38" text-anchor="middle" class="sans" font-size="15.5" font-weight="700" fill="${t.text}">Engineered in Brazil · Building autonomous systems from Uberlândia to the Lunar South Pole</text>
        <text x="600" y="62" text-anchor="middle" class="mono" font-size="12" font-weight="500" fill="${t.textSoft}">@gustavofullstack  ·  TriQHub  ·  BRASPACE  ·  Pure SVG Telemetry Engine</text>
      </g>
      <rect x="1" y="1" width="1198" height="110" rx="16" stroke="${t.border}" stroke-width="1"/>
    `,
  });
}

// ---------------------------------------------------------------------------
// VALIDATION (camo.githubusercontent.com & XML safety)
// ---------------------------------------------------------------------------
function validateSvg(name, content) {
  const errors = [];
  if (!content || content.length < 200) errors.push("file empty or too small");
  if (!content.trimStart().startsWith("<svg")) errors.push("missing opening <svg tag");
  if (!content.trimEnd().endsWith("</svg>")) errors.push("missing closing </svg> tag");
  if (!/viewBox="\d+ \d+ \d+ \d+"/.test(content)) errors.push("missing/invalid viewBox");
  if (/<script\b/i.test(content)) errors.push("forbidden <script> tag");
  if (/<foreignObject\b/i.test(content)) errors.push("forbidden <foreignObject> tag");
  if (/@import\b/i.test(content)) errors.push("forbidden @import rule");

  // Unescaped ampersand outside valid XML entities
  const badAmp = content.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g);
  if (badAmp) errors.push(`unescaped '&' found (${badAmp.length}x)`);

  // Ensure balanced <svg and </svg>
  const opens = (content.match(/<svg\b/g) || []).length;
  const closes = (content.match(/<\/svg>/g) || []).length;
  if (opens !== closes) errors.push(`unbalanced <svg> tags (${opens} vs ${closes})`);

  if (errors.length > 0) {
    throw new Error(`SVG validation failed for ${name}: ${errors.join(", ")}`);
  }
}

function main() {
  if (!fs.existsSync(DATA_PATH)) {
    throw new Error(`Missing metrics file at ${DATA_PATH}. Run scripts/fetch-metrics.mjs first.`);
  }

  const metrics = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const outputs = [
    ["hero-dark.svg", renderHero(metrics, "dark")],
    ["hero-light.svg", renderHero(metrics, "light")],
    ["telemetry-dark.svg", renderTelemetry(metrics, "dark")],
    ["telemetry-light.svg", renderTelemetry(metrics, "light")],
    ["ecosystem-dark.svg", renderEcosystem("dark")],
    ["ecosystem-light.svg", renderEcosystem("light")],
    ["radar-dark.svg", renderRadar("dark")],
    ["radar-light.svg", renderRadar("light")],
    ["terminal-dark.svg", renderTerminal("dark")],
    ["terminal-light.svg", renderTerminal("light")],
    ["footer-dark.svg", renderFooter("dark")],
    ["footer-light.svg", renderFooter("light")],
  ];

  for (const [filename, svg] of outputs) {
    validateSvg(filename, svg);
    const outPath = path.join(ASSETS_DIR, filename);
    fs.writeFileSync(outPath, svg, "utf8");
  }

  console.log(`[generate-assets] Generated and validated ${outputs.length} pure vector SVGs in assets/.`);
}

main();
