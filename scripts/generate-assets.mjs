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
    canvas: "#080C14",
    surface: "#0D131F",
    surfaceAlt: "#111927",
    surfaceGradEnd: "#0A0F1A",
    border: "#1E293B",
    borderStrong: "#334155",
    grid: "#152033",
    text: "#F8FAFC",
    textSoft: "#CBD5E1",
    textMuted: "#94A3B8",
    textDim: "#64748B",
    emerald: "#10B981",
    emeraldSoft: "rgba(16, 185, 129, 0.12)",
    emeraldBorder: "rgba(16, 185, 129, 0.30)",
    steel: "#38BDF8",
    steelSoft: "rgba(56, 189, 248, 0.11)",
    steelBorder: "rgba(56, 189, 248, 0.28)",
    indigo: "#818CF8",
    indigoSoft: "rgba(129, 140, 248, 0.11)",
    indigoBorder: "rgba(129, 140, 248, 0.28)",
    amber: "#F59E0B",
    amberSoft: "rgba(245, 158, 11, 0.11)",
    amberBorder: "rgba(245, 158, 11, 0.30)",
    track: "#172133",
    rowCard: "#0B111C",
    heat: ["#151D2B", "#064E3B", "#047857", "#10B981", "#34D399"],
    barDefault: "#2563EB",
    barDefaultEnd: "#38BDF8",
    barPeak: "#10B981",
    barPeakEnd: "#34D399",
    barZero: "#1E293B",
    glowOp1: "0.10",
    glowOp2: "0.08",
  },
  light: {
    canvas: "#FFFFFF",
    surface: "#F8FAFC",
    surfaceAlt: "#F1F5F9",
    surfaceGradEnd: "#F3F6FA",
    border: "#E2E8F0",
    borderStrong: "#CBD5E1",
    grid: "#E8EEF5",
    text: "#0F172A",
    textSoft: "#334155",
    textMuted: "#475569",
    textDim: "#64748B",
    emerald: "#059669",
    emeraldSoft: "rgba(5, 150, 105, 0.08)",
    emeraldBorder: "rgba(5, 150, 105, 0.24)",
    steel: "#0284C7",
    steelSoft: "rgba(2, 132, 199, 0.08)",
    steelBorder: "rgba(2, 132, 199, 0.24)",
    indigo: "#4F46E5",
    indigoSoft: "rgba(79, 70, 229, 0.08)",
    indigoBorder: "rgba(79, 70, 229, 0.24)",
    amber: "#D97706",
    amberSoft: "rgba(217, 119, 6, 0.08)",
    amberBorder: "rgba(217, 119, 6, 0.24)",
    track: "#E2E8F0",
    rowCard: "#FFFFFF",
    heat: ["#E8EEF5", "#A7F3D0", "#34D399", "#059669", "#065F46"],
    barDefault: "#1D4ED8",
    barDefaultEnd: "#38BDF8",
    barPeak: "#059669",
    barPeakEnd: "#10B981",
    barZero: "#CBD5E1",
    glowOp1: "0.06",
    glowOp2: "0.05",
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
// 1. EXECUTIVE HERO BANNER (1200 x 268)
// ---------------------------------------------------------------------------
function renderHero(m, mode) {
  const t = THEMES[mode];
  const c = m.contributions;

  const summaryRows = [
    { k: `${m.year} Output`, v: `${fmtNum(c.total)} contributions`, color: t.emerald },
    { k: "Consistency", v: `${c.maxStreak}d streak · ${c.activeDays} active days`, color: t.text },
    { k: "Core Stack", v: "TypeScript · Go · Rust · Python", color: t.textSoft },
    { k: "Recognition", v: "NASA Space Apps 2026 (@Braspace)", color: t.steel },
  ];

  const rowsSvg = summaryRows
    .map((r, i) => {
      const y = 66 + i * 38;
      const divider =
        i < summaryRows.length - 1
          ? `<line x1="22" y1="${y + 16}" x2="366" y2="${y + 16}" stroke="${t.border}" stroke-width="1"/>`
          : "";
      return `
      <text x="22" y="${y}" class="mono" font-size="10.8" font-weight="600" fill="${t.textMuted}">${esc(r.k)}</text>
      <text x="366" y="${y}" text-anchor="end" class="sans" font-size="12.5" font-weight="600" fill="${r.color}">${esc(r.v)}</text>
      ${divider}`;
    })
    .join("");

  return svgWrapper({
    width: 1200,
    height: 268,
    title: `Gustavo Mendes — Executive Engineering Profile (${mode})`,
    defs: `
      <linearGradient id="heroBg-${mode}" x1="0" y1="0" x2="1200" y2="268" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.canvas}"/>
      </linearGradient>
      <linearGradient id="heroLine-${mode}" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.emerald}"/>
        <stop offset="50%" stop-color="${t.steel}"/>
        <stop offset="100%" stop-color="${t.indigo}"/>
      </linearGradient>
      <radialGradient id="heroGlow-${mode}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(980 80) scale(360 220)">
        <stop offset="0%" stop-color="${t.emerald}" stop-opacity="${t.glowOp1}"/>
        <stop offset="100%" stop-color="${t.emerald}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="heroGlow2-${mode}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(180 220) scale(340 190)">
        <stop offset="0%" stop-color="${t.steel}" stop-opacity="${t.glowOp2}"/>
        <stop offset="100%" stop-color="${t.steel}" stop-opacity="0"/>
      </radialGradient>
      <pattern id="heroGrid-${mode}" width="44" height="44" patternUnits="userSpaceOnUse">
        <path d="M 44 0 L 0 0 0 44" fill="none" stroke="${t.grid}" stroke-width="0.8"/>
      </pattern>
      <clipPath id="heroClip-${mode}">
        <rect x="1" y="1" width="1198" height="266" rx="18"/>
      </clipPath>
    `,
    body: `
      <g clip-path="url(#heroClip-${mode})">
        <rect x="0" y="0" width="1200" height="268" fill="url(#heroBg-${mode})"/>
        <rect x="0" y="0" width="1200" height="268" fill="url(#heroGrid-${mode})" opacity="0.45"/>
        <rect x="0" y="0" width="1200" height="268" fill="url(#heroGlow-${mode})"/>
        <rect x="0" y="0" width="1200" height="268" fill="url(#heroGlow2-${mode})"/>
        <rect x="0" y="0" width="1200" height="3" fill="url(#heroLine-${mode})"/>

        <!-- Left Identity Column -->
        <g transform="translate(46, 44)">
          <rect x="0" y="0" width="444" height="26" rx="6" fill="${t.emeraldSoft}" stroke="${t.emeraldBorder}" stroke-width="0.9"/>
          <text x="14" y="17" class="mono" font-size="10.4" font-weight="700" letter-spacing="0.9" fill="${t.emerald}">EXECUTIVE PROFILE  ·  UBERLÂNDIA, MG — BRAZIL</text>

          <text x="0" y="90" class="sans" font-size="50" font-weight="800" letter-spacing="-1.6" fill="${t.text}">Gustavo Mendes</text>
          <text x="0" y="122" class="mono" font-size="14.5" font-weight="600" fill="${t.steel}">@gustavofullstack</text>
          <text x="164" y="122" class="mono" font-size="13.5" fill="${t.textDim}">·</text>
          <text x="180" y="122" class="sans" font-size="14.5" font-weight="500" fill="${t.textSoft}">Computer &amp; Software Engineer</text>

          <text x="0" y="158" class="sans" font-size="16.5" font-weight="600" fill="${t.text}">Founder &amp; Principal Systems Architect @ TriQHub</text>
          <text x="0" y="182" class="sans" font-size="13.5" fill="${t.textMuted}">Enterprise SaaS · Applied AI · GovTech &amp; Distributed Systems</text>
        </g>

        <!-- Right Executive Summary Card -->
        <g transform="translate(766, 36)">
          <rect x="0" y="0" width="388" height="196" rx="14" fill="${t.rowCard}" stroke="${t.borderStrong}" stroke-width="1"/>
          <text x="22" y="29" class="mono" font-size="10.2" font-weight="700" letter-spacing="1.1" fill="${t.textMuted}">AT A GLANCE</text>
          <rect x="282" y="15" width="84" height="20" rx="5" fill="${t.steelSoft}" stroke="${t.steelBorder}" stroke-width="0.8"/>
          <text x="324" y="28.5" text-anchor="middle" class="mono" font-size="9.2" font-weight="700" fill="${t.steel}">FY ${m.year}</text>
          <line x1="22" y1="42" x2="366" y2="42" stroke="${t.border}" stroke-width="1"/>
          ${rowsSvg}
        </g>
      </g>
      <rect x="1" y="1" width="1198" height="266" rx="18" stroke="${t.border}" stroke-width="1.2"/>
    `,
  });
}

// ---------------------------------------------------------------------------
// 2. ANNUAL ENGINEERING ACTIVITY & COMMIT REPORT (1200 x 508)
// ---------------------------------------------------------------------------
function renderAnnualReport(m, mode) {
  const t = THEMES[mode];
  const c = m.contributions;
  const reviews = Number(c.reviews || 0);
  const codeContribs = Number(c.publicCommits || 0) + Number(c.restricted || 0);
  const issuesAndReviews = Number(c.issues || 0) + reviews;
  const monthly = m.monthly || [];
  const activeMonths = monthly.filter((x) => x.total > 0);
  const avgActiveMonth = activeMonths.length
    ? Math.round(activeMonths.reduce((s, x) => s + x.total, 0) / activeMonths.length)
    : 0;
  const peakMonth = monthly.reduce((best, cur) => (cur.total > best.total ? cur : best), {
    month: "—",
    total: 0,
  });

  // 6 KPI Cards across 1200px: width=184, gap=19.2 => total=1198
  const kpis = [
    { label: "TOTAL CONTRIBUTIONS", val: fmtNum(c.total), sub: `FY ${m.year} YTD`, color: t.emerald },
    { label: "COMMITS & CODE", val: fmtNum(codeContribs), sub: `${fmtNum(c.publicCommits)} pub · ${fmtCompact(c.restricted)} priv`, color: t.text },
    { label: "PULL REQUESTS", val: fmtNum(c.pullRequests), sub: "Created & merged", color: t.steel },
    { label: "ISSUES & REVIEWS", val: fmtNum(issuesAndReviews), sub: `${fmtNum(c.issues)} issues · ${reviews} rev`, color: t.indigo },
    { label: "LONGEST STREAK", val: `${c.maxStreak}d`, sub: `Current: ${c.currentStreak}d`, color: t.emerald },
    { label: "PEAK SINGLE DAY", val: fmtNum(c.peakDay?.count || 0), sub: `${fmtShortDate(c.peakDay?.date)} · ${c.activeDays}d active`, color: t.amber },
  ];

  const kpiCards = kpis
    .map((k, i) => {
      const kx = 1 + i * 202.8;
      return `
      <g transform="translate(${kx.toFixed(1)}, 42)">
        <rect x="0" y="0" width="184" height="78" rx="12" fill="url(#arCard-${mode})" stroke="${t.border}" stroke-width="1.1"/>
        <rect x="14" y="12" width="22" height="3" rx="1.5" fill="${k.color}"/>
        <text x="14" y="30" class="mono" font-size="9.2" font-weight="700" letter-spacing="0.5" fill="${t.textMuted}">${esc(k.label)}</text>
        <text x="14" y="55" class="sans" font-size="25" font-weight="800" letter-spacing="-0.8" fill="${k.color}">${esc(k.val)}</text>
        <text x="14" y="70" class="mono" font-size="9.6" fill="${t.textSoft}">${esc(k.sub)}</text>
      </g>`;
    })
    .join("");

  // Monthly Bar Chart (12 bars, y=136..296, height=160)
  const maxMonthVal = Math.max(...monthly.map((x) => x.total), 1);
  const chartX = 34;
  const chartBaseY = 266;
  const maxBarH = 62;
  const slotW = (1198 - 68) / 12; // ~94.16px
  const barW = 46;

  const barsSvg = monthly
    .map((mo, i) => {
      const cx = chartX + i * slotW + slotW / 2;
      const bx = cx - barW / 2;
      const isPeak = mo.total > 0 && mo.month === peakMonth.month;
      const h = mo.total > 0 ? Math.max(5, Math.round((mo.total / maxMonthVal) * maxBarH)) : 3;
      const by = chartBaseY - h;
      const fill =
        mo.total === 0
          ? t.barZero
          : isPeak
            ? `url(#barPeakGrad-${mode})`
            : `url(#barDefGrad-${mode})`;
      const valLabel = mo.total === 0 ? "0" : fmtCompact(mo.total);
      const valColor = isPeak ? t.emerald : mo.total === 0 ? t.textDim : t.textSoft;

      return `
      <g>
        <rect x="${bx.toFixed(1)}" y="${by}" width="${barW}" height="${h}" rx="4" fill="${fill}"/>
        <text x="${cx.toFixed(1)}" y="${by - 6}" text-anchor="middle" class="mono" font-size="10.2" font-weight="${isPeak ? "700" : "600"}" fill="${valColor}">${esc(valLabel)}</text>
        <text x="${cx.toFixed(1)}" y="${chartBaseY + 18}" text-anchor="middle" class="mono" font-size="10.5" font-weight="${isPeak ? "700" : "500"}" fill="${isPeak ? t.text : t.textMuted}">${esc(mo.month)}</text>
      </g>`;
    })
    .join("");

  // Annual Heatmap Matrix (52-53 weeks x 7 days, card y=308..506, height=198)
  const weeks = m.calendarDays || [];
  const cell = 14;
  const gap = 4.2;
  const step = cell + gap; // 18.2px
  const totalGridW = weeks.length * step - gap;
  const gridStartX = Math.round((1200 - totalGridW) / 2) + 18;
  const gridStartY = 368;

  // Month labels above heatmap columns
  const monthNamesShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const seenMonths = new Set();
  const heatMonthLabels = [];
  weeks.forEach((week, wi) => {
    const firstOfMonth = week.find((d) => d.date && d.date.endsWith("-01")) || (wi === 0 ? week[0] : null);
    if (firstOfMonth && firstOfMonth.date) {
      const mKey = firstOfMonth.date.slice(0, 7);
      const yNum = Number(firstOfMonth.date.slice(0, 4));
      if (yNum === m.year && !seenMonths.has(mKey)) {
        seenMonths.add(mKey);
        const mIdx = Number(firstOfMonth.date.slice(5, 7)) - 1;
        heatMonthLabels.push({
          x: gridStartX + wi * step,
          label: monthNamesShort[mIdx] || "",
        });
      }
    }
  });

  const heatMonthSvg = heatMonthLabels
    .map(
      (ml) =>
        `<text x="${ml.x.toFixed(1)}" y="${gridStartY - 8}" class="mono" font-size="10" font-weight="600" fill="${t.textMuted}">${esc(ml.label)}</text>`,
    )
    .join("");

  const heatCellsSvg = weeks
    .map((week, wi) =>
      week
        .map((day, di) => {
          const x = gridStartX + wi * step;
          const y = gridStartY + di * step;
          const lv = Math.max(0, Math.min(4, Number(day.level || 0)));
          const color = t.heat[lv];
          return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="3" fill="${color}"/>`;
        })
        .join(""),
    )
    .join("");

  const legendBoxes = t.heat
    .map((col, idx) => `<rect x="${1068 + idx * 16}" y="328" width="12" height="12" rx="2.5" fill="${col}"/>`)
    .join("");

  // Day-of-week labels
  const dayLabels = [
    { row: 1, text: "Mon" },
    { row: 3, text: "Wed" },
    { row: 5, text: "Fri" },
  ]
    .map(
      (dl) =>
        `<text x="${gridStartX - 10}" y="${(gridStartY + dl.row * step + 10.5).toFixed(1)}" text-anchor="end" class="mono" font-size="9.5" fill="${t.textMuted}">${dl.text}</text>`,
    )
    .join("");

  // Yearly historical comparison string
  const yh = m.yearlyHistory || {};
  const histStr = Object.keys(yh)
    .sort()
    .map((yr) => `${yr} (${fmtNum(yh[yr])})`)
    .join("  ·  ");

  return svgWrapper({
    width: 1200,
    height: 516,
    title: `Annual Engineering Activity & Commit Report ${m.year} (${mode})`,
    defs: `
      <linearGradient id="arCard-${mode}" x1="0" y1="0" x2="0" y2="100%" gradientUnits="objectBoundingBox">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceGradEnd}"/>
      </linearGradient>
      <linearGradient id="barDefGrad-${mode}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0%" stop-color="${t.barDefaultEnd}"/>
        <stop offset="100%" stop-color="${t.barDefault}"/>
      </linearGradient>
      <linearGradient id="barPeakGrad-${mode}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0%" stop-color="${t.barPeakEnd}"/>
        <stop offset="100%" stop-color="${t.barPeak}"/>
      </linearGradient>
    `,
    body: `
      <!-- Section Header -->
      <text x="4" y="23" class="mono" font-size="11.5" font-weight="700" letter-spacing="1.3" fill="${t.textMuted}">01 // ANNUAL ENGINEERING ACTIVITY &amp; COMMIT REPORT (${m.year})</text>
      <line x1="478" y1="19" x2="998" y2="19" stroke="${t.border}" stroke-width="1"/>
      <rect x="1012" y="7" width="186" height="22" rx="6" fill="${t.emeraldSoft}" stroke="${t.emeraldBorder}" stroke-width="0.9"/>
      <text x="1105" y="21.5" text-anchor="middle" class="mono" font-size="9.4" font-weight="700" fill="${t.emerald}">VERIFIED · PUBLIC + PRIVATE</text>

      <!-- 6 KPI Cards -->
      ${kpiCards}

      <!-- Monthly Bar Chart Card -->
      <rect x="1" y="136" width="1198" height="160" rx="14" fill="url(#arCard-${mode})" stroke="${t.border}" stroke-width="1.2"/>
      <text x="26" y="162" class="mono" font-size="10.2" font-weight="700" letter-spacing="1" fill="${t.steel}">MONTHLY DELIVERY VOLUME (JAN – DEC ${m.year})</text>
      <text x="1174" y="162" text-anchor="end" class="mono" font-size="10.2" font-weight="600" fill="${t.textSoft}">Peak: ${esc(peakMonth.month)} (${fmtNum(peakMonth.total)})  ·  Avg active month: ${fmtNum(avgActiveMonth)}/mo</text>
      <line x1="34" y1="266" x2="1166" y2="266" stroke="${t.borderStrong}" stroke-width="1"/>
      ${barsSvg}

      <!-- Annual Contribution Heatmap Card -->
      <rect x="1" y="312" width="1198" height="202" rx="14" fill="url(#arCard-${mode})" stroke="${t.border}" stroke-width="1.2"/>
      <text x="26" y="338" class="mono" font-size="10.2" font-weight="700" letter-spacing="1" fill="${t.emerald}">ANNUAL CONTRIBUTION MATRIX (${weeks.length} WEEKS · PUBLIC + PRIVATE)</text>
      <text x="1058" y="338" text-anchor="end" class="mono" font-size="9.8" fill="${t.textMuted}">Less</text>
      ${legendBoxes}
      <text x="1152" y="338" class="mono" font-size="9.8" fill="${t.textMuted}">More</text>

      ${heatMonthSvg}
      ${dayLabels}
      ${heatCellsSvg}

      <text x="26" y="502" class="mono" font-size="10" fill="${t.textSoft}">Annual History:  ${esc(histStr)}</text>
      <text x="1174" y="502" text-anchor="end" class="mono" font-size="10" fill="${t.textMuted}">Source: GitHub GraphQL API  ·  Updated ${esc(m.updatedAt)}</text>
    `,
  });
}

// ---------------------------------------------------------------------------
// 3. CODEBASE TELEMETRY & PRACTICE AREAS (1200 x 320)
// ---------------------------------------------------------------------------
function renderCapabilities(m, mode) {
  const t = THEMES[mode];
  const langs = m.languages || [];

  const barX = 28;
  const barY = 114;
  const barW = 527;
  let stackCursor = 0;
  const stackedSegs = langs
    .map((l, idx) => {
      const segW =
        idx === langs.length - 1
          ? Math.max(0, barW - stackCursor)
          : Number(((l.percentage / 100) * barW).toFixed(2));
      const rect = `<rect x="${(barX + stackCursor).toFixed(2)}" y="${barY}" width="${Math.max(segW, 2).toFixed(2)}" height="12" fill="${l.color}"/>`;
      stackCursor += segW;
      return rect;
    })
    .join("");

  const langRows = langs
    .map((l, idx) => {
      const y = 144 + idx * 25;
      const trackW = 290;
      const fillW = Math.max(6, Number(((l.percentage / 100) * trackW).toFixed(1)));
      return `
      <g transform="translate(28, ${y})">
        <circle cx="5" cy="8.5" r="4.5" fill="${l.color}"/>
        <text x="18" y="12.5" class="sans" font-size="12.8" font-weight="600" fill="${t.textSoft}">${esc(l.name)}</text>
        <rect x="164" y="4.5" width="${trackW}" height="8" rx="4" fill="${t.track}"/>
        <rect x="164" y="4.5" width="${fillW}" height="8" rx="4" fill="${l.color}"/>
        <text x="527" y="12.5" text-anchor="end" class="mono" font-size="12" font-weight="700" fill="${t.text}">${l.percentage.toFixed(1)}%</text>
      </g>`;
    })
    .join("");

  const areas = [
    {
      title: "Enterprise SaaS & Multi-Tenant Architecture",
      desc: "High-availability backends, PostgreSQL 18 RLS & scalable APIs.",
      color: t.emerald,
    },
    {
      title: "Applied AI & Autonomous Operations",
      desc: "Production LLM workflows, MCP/ACP tooling & intelligent automation.",
      color: t.indigo,
    },
    {
      title: "GovTech & Regulated Systems",
      desc: "Compliance-ready data pipelines, distributed queues & auditability.",
      color: t.steel,
    },
    {
      title: "Aerospace & Geospatial Engineering",
      desc: "3D terrain modeling & lunar mission prototyping (NASA Space Apps 2026).",
      color: t.amber,
    },
  ];

  const areaNodes = areas
    .map((a, i) => {
      const y = 92 + i * 53;
      return `
      <g transform="translate(644, ${y})">
        <rect x="0" y="0" width="527" height="44" rx="10" fill="${t.rowCard}" stroke="${t.border}" stroke-width="1"/>
        <rect x="0" y="10" width="3" height="24" rx="1.5" fill="${a.color}"/>
        <text x="16" y="19" class="sans" font-size="13" font-weight="700" fill="${t.text}">${esc(a.title)}</text>
        <text x="16" y="34.5" class="sans" font-size="11.5" fill="${t.textMuted}">${esc(a.desc)}</text>
      </g>`;
    })
    .join("");

  return svgWrapper({
    width: 1200,
    height: 320,
    title: `Codebase Telemetry & Executive Practice Areas (${mode})`,
    defs: `
      <linearGradient id="capCard-${mode}" x1="0" y1="0" x2="0" y2="320" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceGradEnd}"/>
      </linearGradient>
      <clipPath id="capStack-${mode}">
        <rect x="${barX}" y="${barY}" width="${barW}" height="12" rx="6"/>
      </clipPath>
    `,
    body: `
      <!-- Left Card: Languages -->
      <rect x="1" y="42" width="583" height="276" rx="14" fill="url(#capCard-${mode})" stroke="${t.border}" stroke-width="1.2"/>
      <text x="4" y="23" class="mono" font-size="11.5" font-weight="700" letter-spacing="1.3" fill="${t.textMuted}">02 // CODEBASE TELEMETRY</text>
      <line x1="230" y1="19" x2="582" y2="19" stroke="${t.border}" stroke-width="1"/>

      <text x="28" y="72" class="mono" font-size="10.2" font-weight="700" letter-spacing="1" fill="${t.steel}">PRIMARY ENGINEERING LANGUAGES</text>
      <rect x="435" y="57" width="120" height="22" rx="6" fill="${t.steelSoft}" stroke="${t.steelBorder}" stroke-width="0.9"/>
      <text x="495" y="71.5" text-anchor="middle" class="mono" font-size="9.4" font-weight="700" fill="${t.steel}">${m.reposAnalyzed} REPOS</text>
      <text x="28" y="96" class="sans" font-size="12.2" fill="${t.textMuted}">Byte-weighted across owned &amp; organization repositories</text>

      <rect x="${barX}" y="${barY}" width="${barW}" height="12" rx="6" fill="${t.track}"/>
      <g clip-path="url(#capStack-${mode})">${stackedSegs}</g>
      ${langRows}

      <!-- Right Card: Practice Areas -->
      <rect x="616" y="42" width="583" height="276" rx="14" fill="url(#capCard-${mode})" stroke="${t.border}" stroke-width="1.2"/>
      <text x="618" y="23" class="mono" font-size="11.5" font-weight="700" letter-spacing="1.3" fill="${t.textMuted}">03 // EXECUTIVE PRACTICE AREAS</text>
      <line x1="886" y1="19" x2="1196" y2="19" stroke="${t.border}" stroke-width="1"/>

      <text x="644" y="72" class="mono" font-size="10.2" font-weight="700" letter-spacing="1" fill="${t.emerald}">DOMAINS &amp; ARCHITECTURAL FOCUS</text>
      ${areaNodes}
    `,
  });
}

// ---------------------------------------------------------------------------
// 4. EXECUTIVE TECHNICAL STACK (1200 x 292)
// ---------------------------------------------------------------------------
function renderStack(mode) {
  const t = THEMES[mode];

  const cols = [
    {
      num: "01",
      title: "LANGUAGES",
      accent: t.emerald,
      soft: t.emeraldSoft,
      border: t.emeraldBorder,
      items: ["TypeScript & Node 24", "Rust 2024", "Go 1.26", "Python 3.13", "SQL / PLpgSQL", "Swift & Astro"],
    },
    {
      num: "02",
      title: "AI & DATA",
      accent: t.indigo,
      soft: t.indigoSoft,
      border: t.indigoBorder,
      items: ["LLM Orchestration", "MCP & ACP Protocols", "Multi-Agent Systems", "RAG & pgvector", "PyTorch & Burn", "Analytics & ML"],
    },
    {
      num: "03",
      title: "INFRASTRUCTURE",
      accent: t.steel,
      soft: t.steelSoft,
      border: t.steelBorder,
      items: ["PostgreSQL 18", "PostGIS & RLS", "Valkey & Redis", "Docker & Kubernetes", "Cloudflare Workers", "CI/CD & Observability"],
    },
    {
      num: "04",
      title: "PRODUCT & WEB",
      accent: t.amber,
      soft: t.amberSoft,
      border: t.amberBorder,
      items: ["React & Next.js", "Three.js & WebGL", "Enterprise Dashboards", "API & System Design", "E-Commerce & GovTech", "Design Systems"],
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
            <text x="16" y="10" class="sans" font-size="12.8" font-weight="500" fill="${t.textSoft}">${esc(item)}</text>
          </g>`;
        })
        .join("");

      return `
      <g transform="translate(${cx}, 44)">
        <rect x="0.5" y="0.5" width="${colW - 1}" height="240" rx="14" fill="url(#stkCard-${mode})" stroke="${t.border}" stroke-width="1.2"/>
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
    title: `Executive Technical Stack Matrix (${mode})`,
    defs: `
      <linearGradient id="stkCard-${mode}" x1="0" y1="0" x2="0" y2="240" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.surface}"/>
        <stop offset="100%" stop-color="${t.surfaceGradEnd}"/>
      </linearGradient>
    `,
    body: `
      <text x="4" y="23" class="mono" font-size="11.5" font-weight="700" letter-spacing="1.3" fill="${t.textMuted}">04 // EXECUTIVE TECHNICAL STACK</text>
      <line x1="278" y1="19" x2="1010" y2="19" stroke="${t.border}" stroke-width="1"/>
      <text x="1196" y="23" text-anchor="end" class="mono" font-size="10.2" fill="${t.textMuted}">END-TO-END ARCHITECTURE</text>
      ${colNodes}
    `,
  });
}

// ---------------------------------------------------------------------------
// 5. EXECUTIVE FOOTER (1200 x 94)
// ---------------------------------------------------------------------------
function renderFooter(mode) {
  const t = THEMES[mode];
  return svgWrapper({
    width: 1200,
    height: 94,
    title: `Executive Profile Footer (${mode})`,
    defs: `
      <linearGradient id="footLine-${mode}" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${t.emerald}"/>
        <stop offset="50%" stop-color="${t.steel}"/>
        <stop offset="100%" stop-color="${t.indigo}"/>
      </linearGradient>
      <clipPath id="footClip-${mode}">
        <rect x="1" y="1" width="1198" height="92" rx="14"/>
      </clipPath>
    `,
    body: `
      <g clip-path="url(#footClip-${mode})">
        <rect x="0" y="0" width="1200" height="94" fill="${t.surface}"/>
        <rect x="0" y="0" width="1200" height="2.5" fill="url(#footLine-${mode})"/>
        <text x="600" y="40" text-anchor="middle" class="sans" font-size="14.5" font-weight="700" fill="${t.text}">Gustavo Mendes  ·  Founder &amp; Principal Systems Architect  ·  Uberlândia, MG — Brazil</text>
        <text x="600" y="64" text-anchor="middle" class="sans" font-size="12" font-weight="500" fill="${t.textSoft}">Open to strategic partnerships, enterprise architecture advisory &amp; high-impact engineering collaborations</text>
      </g>
      <rect x="1" y="1" width="1198" height="92" rx="14" stroke="${t.border}" stroke-width="1"/>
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
    ["annual-report-dark.svg", renderAnnualReport(metrics, "dark")],
    ["annual-report-light.svg", renderAnnualReport(metrics, "light")],
    ["capabilities-dark.svg", renderCapabilities(metrics, "dark")],
    ["capabilities-light.svg", renderCapabilities(metrics, "light")],
    ["stack-dark.svg", renderStack("dark")],
    ["stack-light.svg", renderStack("light")],
    ["footer-dark.svg", renderFooter("dark")],
    ["footer-light.svg", renderFooter("light")],
  ];

  for (const [filename, svg] of outputs) {
    validateSvg(filename, svg);
    fs.writeFileSync(path.join(ASSETS_DIR, filename), svg, "utf8");
  }

  console.log(`[generate-assets] Generated and validated ${outputs.length} executive pure vector SVGs in assets/.`);
}

main();
