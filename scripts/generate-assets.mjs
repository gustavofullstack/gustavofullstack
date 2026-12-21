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

// High-contrast WCAG AA+/AAA palettes
const THEMES = {
  dark: {
    canvas: "#080C14",
    surface: "#0F172A",
    surfaceEnd: "#0B1120",
    rowCard: "#0A101D",
    border: "#263449",
    borderStrong: "#3B4F6B",
    grid: "#18243A",
    text: "#FFFFFF",
    textSoft: "#F1F5F9",
    textMuted: "#CBD5E1",
    emerald: "#34D399",
    emeraldFill: "#10B981",
    emeraldSoft: "rgba(16, 185, 129, 0.16)",
    emeraldBorder: "rgba(52, 211, 153, 0.45)",
    sky: "#38BDF8",
    skySoft: "rgba(56, 189, 248, 0.15)",
    skyBorder: "rgba(56, 189, 248, 0.42)",
    indigo: "#A5B4FC",
    indigoSoft: "rgba(129, 140, 248, 0.15)",
    indigoBorder: "rgba(165, 180, 252, 0.40)",
    amber: "#FBBF24",
    amberSoft: "rgba(245, 158, 11, 0.15)",
    amberBorder: "rgba(251, 191, 36, 0.42)",
    track: "#1E293B",
    heat: ["#182234", "#065F46", "#059669", "#10B981", "#34D399"],
    barDefTop: "#60A5FA",
    barDefBot: "#2563EB",
    barPeakTop: "#34D399",
    barPeakBot: "#059669",
    barZero: "#334155",
  },
  light: {
    canvas: "#FFFFFF",
    surface: "#F8FAFC",
    surfaceEnd: "#F1F5F9",
    rowCard: "#FFFFFF",
    border: "#CBD5E1",
    borderStrong: "#94A3B8",
    grid: "#E2E8F0",
    text: "#0F172A",
    textSoft: "#1E293B",
    textMuted: "#334155",
    emerald: "#047857",
    emeraldFill: "#059669",
    emeraldSoft: "rgba(5, 150, 105, 0.10)",
    emeraldBorder: "rgba(4, 120, 87, 0.35)",
    sky: "#0369A1",
    skySoft: "rgba(2, 132, 199, 0.10)",
    skyBorder: "rgba(3, 105, 161, 0.32)",
    indigo: "#4338CA",
    indigoSoft: "rgba(79, 70, 229, 0.10)",
    indigoBorder: "rgba(67, 56, 202, 0.32)",
    amber: "#B45309",
    amberSoft: "rgba(217, 119, 6, 0.10)",
    amberBorder: "rgba(180, 83, 9, 0.34)",
    track: "#E2E8F0",
    heat: ["#E2E8F0", "#A7F3D0", "#34D399", "#059669", "#065F46"],
    barDefTop: "#3B82F6",
    barDefBot: "#1D4ED8",
    barPeakTop: "#10B981",
    barPeakBot: "#047857",
    barZero: "#94A3B8",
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

function fmtCompact(n) {
  const v = Number(n || 0);
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

function fmtShortDate(iso) {
  if (!iso || iso.length < 10) return "";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const m = Number(iso.slice(5, 7)) - 1;
  const d = Number(iso.slice(8, 10));
  return `${months[m] || ""} ${d}`;
}

function svgWrapper({ width, height, title, defs, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
  </style>
  <defs>
    ${defs || ""}
  </defs>
  ${body}
</svg>
`;
}

// ---------------------------------------------------------------------------
// 1. HERO (840 x 252) — 1-column mobile-first ultra-legible
// ---------------------------------------------------------------------------
function renderHero(m, mode) {
  const t = THEMES[mode];
  const c = m.contributions;

  return svgWrapper({
    width: 840,
    height: 252,
    title: `Gustavo Mendes — Executive Profile (${mode})`,
    defs: `
      <linearGradient id="hBg-${mode}" x1="0" y1="0" x2="840" y2="252" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceEnd}"/>
      </linearGradient>
      <linearGradient id="hBar-${mode}" x1="0" y1="0" x2="840" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.emeraldFill}"/>
        <stop offset="55%" stop-color="${t.sky}"/>
        <stop offset="100%" stop-color="${t.indigo}"/>
      </linearGradient>
      <clipPath id="hClip-${mode}">
        <rect x="1" y="1" width="838" height="250" rx="18"/>
      </clipPath>
    `,
    body: `
      <g clip-path="url(#hClip-${mode})">
        <rect x="0" y="0" width="840" height="252" fill="url(#hBg-${mode})"/>
        <rect x="0" y="0" width="840" height="4" fill="url(#hBar-${mode})"/>

        <!-- Eyebrow -->
        <rect x="32" y="28" width="440" height="28" rx="7" fill="${t.emeraldSoft}" stroke="${t.emeraldBorder}" stroke-width="1"/>
        <text x="48" y="46.5" class="mono" font-size="12.5" font-weight="700" letter-spacing="0.6" fill="${t.emerald}">EXECUTIVE PROFILE · UBERLÂNDIA, MG — BR</text>

        <!-- Display Name -->
        <text x="32" y="110" class="sans" font-size="48" font-weight="800" letter-spacing="-1.4" fill="${t.text}">Gustavo Mendes</text>

        <!-- Handle and Engineer -->
        <text x="32" y="139" class="mono" font-size="16" font-weight="700" fill="${t.sky}">@gustavofullstack</text>
        <text x="210" y="139" class="sans" font-size="16" font-weight="600" fill="${t.textMuted}">· Computer &amp; Software Engineer</text>

        <!-- Role and Focus -->
        <text x="32" y="172" class="sans" font-size="20" font-weight="700" fill="${t.textSoft}">Founder &amp; Principal Systems Architect @ TriQHub</text>

        <!-- Highlight Strip -->
        <line x1="32" y1="194" x2="808" y2="194" stroke="${t.border}" stroke-width="1.2"/>
        <circle cx="40" cy="221" r="4.5" fill="${t.emeraldFill}"/>
        <text x="54" y="226" class="sans" font-size="15" font-weight="700" fill="${t.text}">${fmtNum(c.total)}+ Contribs (${m.year})</text>

        <circle cx="292" cy="221" r="4.5" fill="${t.sky}"/>
        <text x="306" y="226" class="sans" font-size="15" font-weight="700" fill="${t.text}">${c.maxStreak}d Max Streak</text>

        <circle cx="472" cy="221" r="4.5" fill="${t.amber}"/>
        <text x="486" y="226" class="sans" font-size="15" font-weight="700" fill="${t.text}">NASA Space Apps 2026 (@Braspace)</text>
      </g>
      <rect x="1" y="1" width="838" height="250" rx="18" stroke="${t.borderStrong}" stroke-width="1.3"/>
    `,
  });
}

// ---------------------------------------------------------------------------
// 2. ANNUAL KPIs 3x2 GRID (840 x 304) — big, crisp numbers
// ---------------------------------------------------------------------------
function renderAnnualKpis(m, mode) {
  const t = THEMES[mode];
  const c = m.contributions;
  const reviews = Number(c.reviews || 0);
  const codeContribs = Number(c.publicCommits || 0) + Number(c.restricted || 0);
  const issuesAndReviews = Number(c.issues || 0) + reviews;

  const cards = [
    { label: "TOTAL CONTRIBUTIONS", val: fmtNum(c.total), sub: `FY ${m.year} YTD`, color: t.emerald },
    { label: "COMMITS & CODE", val: fmtNum(codeContribs), sub: `${fmtNum(c.publicCommits)} pub · ${fmtCompact(c.restricted)} priv`, color: t.text },
    { label: "PULL REQUESTS", val: fmtNum(c.pullRequests), sub: "Created & merged", color: t.sky },
    { label: "ISSUES & REVIEWS", val: fmtNum(issuesAndReviews), sub: `${fmtNum(c.issues)} issues · ${reviews} rev`, color: t.indigo },
    { label: "LONGEST STREAK", val: `${c.maxStreak}d`, sub: `Current: ${c.currentStreak}d`, color: t.emerald },
    { label: "PEAK SINGLE DAY", val: fmtNum(c.peakDay?.count || 0), sub: `${fmtShortDate(c.peakDay?.date)} · ${c.activeDays}d active`, color: t.amber },
  ];

  const cardW = 268;
  const cardH = 116;
  const gapX = 16;
  const gapY = 16;

  const nodes = cards
    .map((k, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 2 + col * (cardW + gapX);
      const y = 46 + row * (cardH + gapY);
      return `
      <g transform="translate(${x}, ${y})">
        <rect x="0" y="0" width="${cardW}" height="${cardH}" rx="14" fill="url(#kBg-${mode})" stroke="${t.borderStrong}" stroke-width="1.2"/>
        <rect x="20" y="16" width="32" height="4" rx="2" fill="${k.color}"/>
        <text x="20" y="39" class="mono" font-size="12" font-weight="700" letter-spacing="0.4" fill="${t.textMuted}">${esc(k.label)}</text>
        <text x="20" y="79" class="sans" font-size="38" font-weight="800" letter-spacing="-1.2" fill="${k.color}">${esc(k.val)}</text>
        <text x="20" y="102" class="sans" font-size="13.5" font-weight="600" fill="${t.textSoft}">${esc(k.sub)}</text>
      </g>`;
    })
    .join("");

  return svgWrapper({
    width: 840,
    height: 298,
    title: `Annual Engineering Report KPIs ${m.year} (${mode})`,
    defs: `
      <linearGradient id="kBg-${mode}" x1="0" y1="0" x2="0" y2="${cardH}" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceEnd}"/>
      </linearGradient>
    `,
    body: `
      <text x="4" y="25" class="mono" font-size="14" font-weight="700" letter-spacing="0.8" fill="${t.textSoft}">01 // ANNUAL REPORT (${m.year})</text>
      <rect x="598" y="6" width="240" height="28" rx="7" fill="${t.emeraldSoft}" stroke="${t.emeraldBorder}" stroke-width="1"/>
      <text x="718" y="24.5" text-anchor="middle" class="mono" font-size="11.8" font-weight="700" fill="${t.emerald}">PUBLIC + PRIVATE VERIFIED</text>
      ${nodes}
    `,
  });
}

// ---------------------------------------------------------------------------
// 3. ANNUAL CHARTS: MONTHLY BARS + 53x7 HEATMAP (840 x 458)
// ---------------------------------------------------------------------------
function renderAnnualCharts(m, mode) {
  const t = THEMES[mode];
  const monthly = m.monthly || [];
  const peakMonth = monthly.reduce((best, cur) => (cur.total > best.total ? cur : best), {
    month: "—",
    total: 0,
  });

  // Monthly Bar Chart (y=1..218)
  const maxMonthVal = Math.max(...monthly.map((x) => x.total), 1);
  const chartX = 24;
  const chartBaseY = 178;
  const maxBarH = 92;
  const slotW = (840 - 48) / 12; // 66px
  const barW = 38;

  const barsSvg = monthly
    .map((mo, i) => {
      const cx = chartX + i * slotW + slotW / 2;
      const bx = cx - barW / 2;
      const isPeak = mo.total > 0 && mo.month === peakMonth.month;
      const h = mo.total > 0 ? Math.max(6, Math.round((mo.total / maxMonthVal) * maxBarH)) : 4;
      const by = chartBaseY - h;
      const fill =
        mo.total === 0
          ? t.barZero
          : isPeak
            ? `url(#acPeak-${mode})`
            : `url(#acDef-${mode})`;
      const valLabel = mo.total === 0 ? "0" : fmtCompact(mo.total);
      const valColor = isPeak ? t.emerald : mo.total === 0 ? t.textMuted : t.textSoft;

      return `
      <g>
        <rect x="${bx.toFixed(1)}" y="${by}" width="${barW}" height="${h}" rx="5" fill="${fill}"/>
        <text x="${cx.toFixed(1)}" y="${by - 8}" text-anchor="middle" class="mono" font-size="12.5" font-weight="700" fill="${valColor}">${esc(valLabel)}</text>
        <text x="${cx.toFixed(1)}" y="${chartBaseY + 23}" text-anchor="middle" class="mono" font-size="12.5" font-weight="${isPeak ? "700" : "600"}" fill="${isPeak ? t.text : t.textMuted}">${esc(mo.month)}</text>
      </g>`;
    })
    .join("");

  // Annual Heatmap 53x7 (y=236..456, height=220)
  const weeks = m.calendarDays || [];
  const cell = 11.4;
  const gap = 2.8;
  const step = cell + gap; // 14.2px
  const gridW = weeks.length * step - gap;
  const gridStartX = Math.round((840 - gridW) / 2) + 18;
  const gridStartY = 306;

  const monthNamesShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const seenMonths = new Set();
  const monthLabels = [];
  weeks.forEach((week, wi) => {
    const firstOfMonth = week.find((d) => d.date && d.date.endsWith("-01")) || (wi === 0 ? week[0] : null);
    if (firstOfMonth && firstOfMonth.date) {
      const mKey = firstOfMonth.date.slice(0, 7);
      if (Number(firstOfMonth.date.slice(0, 4)) === m.year && !seenMonths.has(mKey)) {
        seenMonths.add(mKey);
        const mIdx = Number(firstOfMonth.date.slice(5, 7)) - 1;
        monthLabels.push({ x: gridStartX + wi * step, label: monthNamesShort[mIdx] || "" });
      }
    }
  });

  const heatMonthsSvg = monthLabels
    .map((ml) => `<text x="${ml.x.toFixed(1)}" y="${gridStartY - 10}" class="mono" font-size="11.5" font-weight="600" fill="${t.textMuted}">${esc(ml.label)}</text>`)
    .join("");

  const dayLabelsSvg = [
    { row: 1, text: "Mon" },
    { row: 3, text: "Wed" },
    { row: 5, text: "Fri" },
  ]
    .map((dl) => `<text x="${gridStartX - 8}" y="${(gridStartY + dl.row * step + 9.5).toFixed(1)}" text-anchor="end" class="mono" font-size="11.5" font-weight="600" fill="${t.textMuted}">${dl.text}</text>`)
    .join("");

  const heatCellsSvg = weeks
    .map((week, wi) =>
      week
        .map((day, di) => {
          const x = gridStartX + wi * step;
          const y = gridStartY + di * step;
          const lv = Math.max(0, Math.min(4, Number(day.level || 0)));
          return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2.5" fill="${t.heat[lv]}"/>`;
        })
        .join(""),
    )
    .join("");

  const legendBoxes = t.heat
    .map((col, idx) => `<rect x="${694 + idx * 16}" y="255" width="13" height="13" rx="3" fill="${col}"/>`)
    .join("");

  const yh = m.yearlyHistory || {};
  const histStr = Object.keys(yh)
    .sort()
    .map((yr) => `${yr}: ${fmtNum(yh[yr])}`)
    .join("  ·  ");

  return svgWrapper({
    width: 840,
    height: 456,
    title: `Monthly Delivery & Annual Contribution Heatmap ${m.year} (${mode})`,
    defs: `
      <linearGradient id="acBg-${mode}" x1="0" y1="0" x2="0" y2="100%" gradientUnits="objectBoundingBox">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceEnd}"/>
      </linearGradient>
      <linearGradient id="acDef-${mode}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0%" stop-color="${t.barDefTop}"/>
        <stop offset="100%" stop-color="${t.barDefBot}"/>
      </linearGradient>
      <linearGradient id="acPeak-${mode}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0%" stop-color="${t.barPeakTop}"/>
        <stop offset="100%" stop-color="${t.barPeakBot}"/>
      </linearGradient>
    `,
    body: `
      <!-- Monthly Delivery Volume Card -->
      <rect x="1" y="1" width="838" height="218" rx="16" fill="url(#acBg-${mode})" stroke="${t.borderStrong}" stroke-width="1.2"/>
      <text x="26" y="34" class="mono" font-size="13.5" font-weight="700" letter-spacing="0.6" fill="${t.sky}">MONTHLY DELIVERY VOLUME (${m.year})</text>
      <text x="814" y="34" text-anchor="end" class="sans" font-size="14" font-weight="700" fill="${t.emerald}">Peak: ${esc(peakMonth.month)} (${fmtNum(peakMonth.total)})</text>
      <line x1="24" y1="${chartBaseY}" x2="816" y2="${chartBaseY}" stroke="${t.borderStrong}" stroke-width="1.2"/>
      ${barsSvg}

      <!-- Annual Contribution Matrix Card -->
      <rect x="1" y="236" width="838" height="218" rx="16" fill="url(#acBg-${mode})" stroke="${t.borderStrong}" stroke-width="1.2"/>
      <text x="26" y="267" class="mono" font-size="13.5" font-weight="700" letter-spacing="0.6" fill="${t.emerald}">ANNUAL MATRIX (${weeks.length} WEEKS · 365 DAYS)</text>
      <text x="684" y="266" text-anchor="end" class="mono" font-size="12" font-weight="600" fill="${t.textMuted}">Less</text>
      ${legendBoxes}
      <text x="780" y="266" class="mono" font-size="12" font-weight="600" fill="${t.textMuted}">More</text>

      ${heatMonthsSvg}
      ${dayLabelsSvg}
      ${heatCellsSvg}

      <text x="26" y="434" class="mono" font-size="12.2" font-weight="600" fill="${t.textSoft}">${esc(histStr)}</text>
      <text x="814" y="434" text-anchor="end" class="mono" font-size="12" font-weight="500" fill="${t.textMuted}">Updated ${esc(m.updatedAt)}</text>
    `,
  });
}

// ---------------------------------------------------------------------------
// 4. RESPONSIVE CARD: CODEBASE LANGUAGES (420 x 326) -> width="400"
// ---------------------------------------------------------------------------
function renderCardLanguages(m, mode) {
  const t = THEMES[mode];
  const langs = m.languages || [];
  const barX = 24;
  const barY = 66;
  const barW = 372;

  let cur = 0;
  const segs = langs
    .map((l, idx) => {
      const segW = idx === langs.length - 1
        ? Math.max(0, barW - cur)
        : Number(((l.percentage / 100) * barW).toFixed(2));
      const r = `<rect x="${(barX + cur).toFixed(2)}" y="${barY}" width="${Math.max(segW, 3).toFixed(2)}" height="14" fill="${l.color}"/>`;
      cur += segW;
      return r;
    })
    .join("");

  const rows = langs
    .map((l, idx) => {
      const y = 104 + idx * 31;
      const trackW = 186;
      const fillW = Math.max(6, Number(((l.percentage / 100) * trackW).toFixed(1)));
      return `
      <g transform="translate(24, ${y})">
        <circle cx="6" cy="9" r="5" fill="${l.color}"/>
        <text x="20" y="14" class="sans" font-size="14.5" font-weight="700" fill="${t.textSoft}">${esc(l.name)}</text>
        <rect x="130" y="4" width="${trackW}" height="10" rx="5" fill="${t.track}"/>
        <rect x="130" y="4" width="${fillW}" height="10" rx="5" fill="${l.color}"/>
        <text x="372" y="14" text-anchor="end" class="mono" font-size="14" font-weight="700" fill="${t.text}">${l.percentage.toFixed(1)}%</text>
      </g>`;
    })
    .join("");

  return svgWrapper({
    width: 420,
    height: 326,
    title: `Codebase Languages (${mode})`,
    defs: `
      <linearGradient id="clBg-${mode}" x1="0" y1="0" x2="0" y2="326" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceEnd}"/>
      </linearGradient>
      <clipPath id="clStack-${mode}">
        <rect x="${barX}" y="${barY}" width="${barW}" height="14" rx="7"/>
      </clipPath>
    `,
    body: `
      <rect x="1" y="1" width="418" height="324" rx="16" fill="url(#clBg-${mode})" stroke="${t.borderStrong}" stroke-width="1.3"/>
      <text x="24" y="38" class="mono" font-size="13.5" font-weight="700" letter-spacing="0.4" fill="${t.sky}">02 // LANGUAGES</text>
      <rect x="304" y="19" width="92" height="26" rx="7" fill="${t.skySoft}" stroke="${t.skyBorder}" stroke-width="1"/>
      <text x="350" y="36" text-anchor="middle" class="mono" font-size="11.5" font-weight="700" fill="${t.sky}">${m.reposAnalyzed} REPOS</text>

      <rect x="${barX}" y="${barY}" width="${barW}" height="14" rx="7" fill="${t.track}"/>
      <g clip-path="url(#clStack-${mode})">${segs}</g>

      ${rows}

      <line x1="24" y1="288" x2="396" y2="288" stroke="${t.border}" stroke-width="1"/>
      <text x="24" y="309" class="mono" font-size="11.8" font-weight="500" fill="${t.textMuted}">Byte-weighted · GitHub GraphQL API</text>
    `,
  });
}

// ---------------------------------------------------------------------------
// 5. RESPONSIVE CARD: PRACTICE AREAS (420 x 326) -> width="400"
// ---------------------------------------------------------------------------
function renderCardPractice(mode) {
  const t = THEMES[mode];
  const areas = [
    { title: "Enterprise SaaS Architecture", desc: "Multi-tenant backends & PG18 RLS", color: t.emerald },
    { title: "Applied AI & Automation", desc: "Production LLMs, MCP/ACP & agents", color: t.indigo },
    { title: "GovTech & Regulated Systems", desc: "Auditable pipelines & queues", color: t.sky },
    { title: "Aerospace & Geospatial", desc: "3D lunar modeling (NASA 2026)", color: t.amber },
  ];

  const blocks = areas
    .map((a, i) => {
      const y = 60 + i * 62;
      return `
      <g transform="translate(24, ${y})">
        <rect x="0" y="0" width="372" height="52" rx="10" fill="${t.rowCard}" stroke="${t.border}" stroke-width="1"/>
        <rect x="0" y="10" width="4" height="32" rx="2" fill="${a.color}"/>
        <text x="16" y="23" class="sans" font-size="14.5" font-weight="700" fill="${t.text}">${esc(a.title)}</text>
        <text x="16" y="42" class="sans" font-size="13" font-weight="500" fill="${t.textMuted}">${esc(a.desc)}</text>
      </g>`;
    })
    .join("");

  return svgWrapper({
    width: 420,
    height: 326,
    title: `Executive Practice Areas (${mode})`,
    defs: `
      <linearGradient id="cpBg-${mode}" x1="0" y1="0" x2="0" y2="326" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceEnd}"/>
      </linearGradient>
    `,
    body: `
      <rect x="1" y="1" width="418" height="324" rx="16" fill="url(#cpBg-${mode})" stroke="${t.borderStrong}" stroke-width="1.3"/>
      <text x="24" y="38" class="mono" font-size="13.5" font-weight="700" letter-spacing="0.4" fill="${t.emerald}">03 // PRACTICE AREAS</text>
      ${blocks}
    `,
  });
}

// ---------------------------------------------------------------------------
// 6 & 7. RESPONSIVE STACK CARDS (420 x 296) -> width="400"
// ---------------------------------------------------------------------------
function renderStackCard({ title, color, soft, border, badge, items, mode }) {
  const t = THEMES[mode];
  const rows = items
    .map((item, i) => {
      const y = 78 + i * 34;
      return `
      <g transform="translate(24, ${y})">
        <rect x="0" y="3" width="8" height="8" rx="2" fill="${color}"/>
        <text x="20" y="12" class="sans" font-size="15.5" font-weight="600" fill="${t.textSoft}">${esc(item)}</text>
      </g>`;
    })
    .join("");

  return svgWrapper({
    width: 420,
    height: 296,
    title: `${title} (${mode})`,
    defs: `
      <linearGradient id="stBg-${badge}-${mode}" x1="0" y1="0" x2="0" y2="296" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceEnd}"/>
      </linearGradient>
    `,
    body: `
      <rect x="1" y="1" width="418" height="294" rx="16" fill="url(#stBg-${badge}-${mode})" stroke="${t.borderStrong}" stroke-width="1.3"/>
      <rect x="24" y="20" width="38" height="26" rx="7" fill="${soft}" stroke="${border}" stroke-width="1"/>
      <text x="43" y="37.5" text-anchor="middle" class="mono" font-size="12.5" font-weight="700" fill="${color}">${esc(badge)}</text>
      <text x="74" y="38" class="mono" font-size="14" font-weight="700" letter-spacing="0.4" fill="${t.text}">${esc(title)}</text>
      <line x1="24" y1="60" x2="396" y2="60" stroke="${t.border}" stroke-width="1.2"/>
      ${rows}
    `,
  });
}

// ---------------------------------------------------------------------------
// 8. FOOTER (840 x 96)
// ---------------------------------------------------------------------------
function renderFooter(mode) {
  const t = THEMES[mode];
  return svgWrapper({
    width: 840,
    height: 96,
    title: `Executive Profile Footer (${mode})`,
    defs: `
      <linearGradient id="fBar-${mode}" x1="0" y1="0" x2="840" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.emeraldFill}"/>
        <stop offset="50%" stop-color="${t.sky}"/>
        <stop offset="100%" stop-color="${t.indigo}"/>
      </linearGradient>
      <clipPath id="fClip-${mode}">
        <rect x="1" y="1" width="838" height="94" rx="16"/>
      </clipPath>
    `,
    body: `
      <g clip-path="url(#fClip-${mode})">
        <rect x="0" y="0" width="840" height="96" fill="${t.surface}"/>
        <rect x="0" y="0" width="840" height="3" fill="url(#fBar-${mode})"/>
        <text x="420" y="42" text-anchor="middle" class="sans" font-size="16" font-weight="700" fill="${t.text}">Gustavo Mendes · Founder &amp; Principal Systems Architect · Brazil</text>
        <text x="420" y="68" text-anchor="middle" class="sans" font-size="13.5" font-weight="500" fill="${t.textMuted}">Strategic partnerships · Enterprise architecture · High-impact engineering</text>
      </g>
      <rect x="1" y="1" width="838" height="94" rx="16" stroke="${t.borderStrong}" stroke-width="1.2"/>
    `,
  });
}

// ---------------------------------------------------------------------------
// VALIDATION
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

  const badAmp = content.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g);
  if (badAmp) errors.push(`unescaped '&' found (${badAmp.length}x)`);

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
    ["annual-kpis-dark.svg", renderAnnualKpis(metrics, "dark")],
    ["annual-kpis-light.svg", renderAnnualKpis(metrics, "light")],
    ["annual-charts-dark.svg", renderAnnualCharts(metrics, "dark")],
    ["annual-charts-light.svg", renderAnnualCharts(metrics, "light")],
    ["card-languages-dark.svg", renderCardLanguages(metrics, "dark")],
    ["card-languages-light.svg", renderCardLanguages(metrics, "light")],
    ["card-practice-dark.svg", renderCardPractice("dark")],
    ["card-practice-light.svg", renderCardPractice("light")],
    [
      "card-stack-core-dark.svg",
      renderStackCard({
        mode: "dark",
        badge: "04",
        title: "LANGUAGES & AI",
        color: THEMES.dark.indigo,
        soft: THEMES.dark.indigoSoft,
        border: THEMES.dark.indigoBorder,
        items: [
          "TypeScript & Node 24",
          "Rust 2024 & Go 1.26",
          "Python 3.13 & SQL / PLpgSQL",
          "LLM Orchestration & MCP / ACP",
          "Multi-Agent Systems & RAG",
          "PyTorch, Burn & Analytics",
        ],
      }),
    ],
    [
      "card-stack-core-light.svg",
      renderStackCard({
        mode: "light",
        badge: "04",
        title: "LANGUAGES & AI",
        color: THEMES.light.indigo,
        soft: THEMES.light.indigoSoft,
        border: THEMES.light.indigoBorder,
        items: [
          "TypeScript & Node 24",
          "Rust 2024 & Go 1.26",
          "Python 3.13 & SQL / PLpgSQL",
          "LLM Orchestration & MCP / ACP",
          "Multi-Agent Systems & RAG",
          "PyTorch, Burn & Analytics",
        ],
      }),
    ],
    [
      "card-stack-infra-dark.svg",
      renderStackCard({
        mode: "dark",
        badge: "05",
        title: "CLOUD, DATA & WEB",
        color: THEMES.dark.amber,
        soft: THEMES.dark.amberSoft,
        border: THEMES.dark.amberBorder,
        items: [
          "PostgreSQL 18 · PostGIS · RLS",
          "Valkey & Redis",
          "Docker & Kubernetes",
          "Cloudflare Workers & CI/CD",
          "React, Next.js & Astro",
          "Three.js, WebGL & Design Systems",
        ],
      }),
    ],
    [
      "card-stack-infra-light.svg",
      renderStackCard({
        mode: "light",
        badge: "05",
        title: "CLOUD, DATA & WEB",
        color: THEMES.light.amber,
        soft: THEMES.light.amberSoft,
        border: THEMES.light.amberBorder,
        items: [
          "PostgreSQL 18 · PostGIS · RLS",
          "Valkey & Redis",
          "Docker & Kubernetes",
          "Cloudflare Workers & CI/CD",
          "React, Next.js & Astro",
          "Three.js, WebGL & Design Systems",
        ],
      }),
    ],
    ["footer-dark.svg", renderFooter("dark")],
    ["footer-light.svg", renderFooter("light")],
  ];

  for (const [filename, svg] of outputs) {
    validateSvg(filename, svg);
    fs.writeFileSync(path.join(ASSETS_DIR, filename), svg, "utf8");
  }

  console.log(`[generate-assets] Generated and validated ${outputs.length} mobile-first executive SVGs in assets/.`);
}

main();
