import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data", "profile-metrics.json");
const USERNAME = process.env.PROFILE_USERNAME || "gustavofullstack";
const TARGET_YEAR = Number(process.env.PROFILE_YEAR || new Date().getUTCFullYear());

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const LANGUAGE_COLORS = {
  TypeScript: "#3178C6",
  Python: "#3572A5",
  Go: "#00ADD8",
  JavaScript: "#F1E05A",
  Rust: "#DEA584",
  PLpgSQL: "#336790",
  SQL: "#336790",
  Shell: "#89E051",
  Dockerfile: "#384D54",
  PowerShell: "#012456",
  Swift: "#F05138",
  Astro: "#FF5A03",
  PHP: "#4F5D95",
};

const CORE_LANGUAGES = new Set([
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Swift",
  "Astro",
  "PHP",
]);

const INFRA_LANGUAGES = new Set([
  "PLpgSQL",
  "SQL",
  "Shell",
  "Dockerfile",
  "PowerShell",
  "Makefile",
]);

function resolveToken() {
  const envToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (envToken && envToken.trim()) return envToken.trim();
  try {
    const token = execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (token) return token;
  } catch {
    // No gh CLI token available
  }
  return null;
}

async function graphql(query, variables, token) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "gustavofullstack-profile-engine",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    const messages = json.errors.map((e) => e.message).join("; ");
    throw new Error(`GitHub GraphQL errors: ${messages}`);
  }
  return json.data;
}

function loadExistingBaseline() {
  try {
    if (fs.existsSync(DATA_PATH)) {
      return JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
    }
  } catch {
    // Ignore malformed baseline
  }
  return null;
}

function processCalendar(weeks, year) {
  const days = [];
  const calendarWeeks = [];

  for (const w of weeks || []) {
    const weekDays = [];
    for (const d of w.contributionDays || []) {
      const date = d.date;
      const count = Number(d.contributionCount || 0);
      const level = LEVEL_MAP[d.contributionLevel] ?? (count > 0 ? 1 : 0);
      const entry = { date, count, level };
      days.push(entry);
      weekDays.push(entry);
    }
    calendarWeeks.push(weekDays);
  }

  days.sort((a, b) => a.date.localeCompare(b.date));

  let activeDays = 0;
  let maxStreak = 0;
  let run = 0;
  let peakDay = { date: "", count: 0 };

  for (const d of days) {
    if (d.count > 0) {
      activeDays += 1;
      run += 1;
      if (run > maxStreak) maxStreak = run;
      if (d.count > peakDay.count) peakDay = { date: d.date, count: d.count };
    } else {
      run = 0;
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const pastDays = days.filter((d) => d.date <= todayIso);
  let currentStreak = 0;
  let idx = pastDays.length - 1;
  if (idx >= 0 && pastDays[idx].count === 0) idx -= 1;
  while (idx >= 0 && pastDays[idx].count > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  // Monthly breakdown (Jan - Dec of TARGET_YEAR)
  const monthly = MONTH_NAMES.map((month, i) => {
    const mm = String(i + 1).padStart(2, "0");
    const key = `${year}-${mm}`;
    const mDays = days.filter((d) => d.date.startsWith(key));
    const total = mDays.reduce((s, d) => s + d.count, 0);
    const mActive = mDays.filter((d) => d.count > 0).length;
    return { month, key, total, activeDays: mActive };
  });

  // 52-week compact sparkline totals
  const weeklyTotals = calendarWeeks.map((w) => w.reduce((s, d) => s + d.count, 0));
  const sparkline = weeklyTotals.slice(-52);
  while (sparkline.length < 52) sparkline.unshift(0);

  return {
    activeDays,
    maxStreak,
    currentStreak,
    peakDay,
    monthly,
    calendarDays: calendarWeeks.slice(-53),
    sparkline,
  };
}

function aggregateLanguages(repoNodes) {
  const rawBytes = new Map();
  let infraBytes = 0;
  let reposAnalyzed = 0;

  for (const repo of repoNodes || []) {
    if (!repo) continue;
    const edges = repo.languages?.edges || [];
    if (edges.length > 0) reposAnalyzed += 1;
    for (const edge of edges) {
      const name = edge?.node?.name;
      const size = Number(edge?.size || 0);
      if (!name || size <= 0) continue;
      if (CORE_LANGUAGES.has(name)) {
        rawBytes.set(name, (rawBytes.get(name) || 0) + size);
      } else if (INFRA_LANGUAGES.has(name)) {
        infraBytes += size;
      }
    }
  }

  if (infraBytes > 0) {
    rawBytes.set("SQL & Infra", infraBytes);
  }

  const ordered = Array.from(rawBytes.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const totalBytes = ordered.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (totalBytes <= 0) return { languages: [], totalCodeBytes: 0, reposAnalyzed: 0 };

  const items = ordered.map(([name, bytes]) => ({
    name,
    bytes,
    percentage: Number(((bytes / totalBytes) * 100).toFixed(1)),
    color: name === "SQL & Infra" ? "#10B981" : LANGUAGE_COLORS[name] || "#64748B",
  }));

  const sumPct = items.reduce((s, x) => s + x.percentage, 0);
  const diff = Number((100 - sumPct).toFixed(1));
  if (items.length > 0 && Math.abs(diff) <= 0.5) {
    items[0].percentage = Number((items[0].percentage + diff).toFixed(1));
  }

  return { languages: items, totalCodeBytes: totalBytes, reposAnalyzed };
}

async function main() {
  const baseline = loadExistingBaseline();
  const token = resolveToken();

  if (!token) {
    if (baseline) {
      console.log("[fetch-metrics] No token found; preserving existing baseline snapshot.");
      return;
    }
    throw new Error("No GitHub token available (set GITHUB_TOKEN or authenticate with gh auth login).");
  }

  const fromIso = `${TARGET_YEAR}-01-01T00:00:00Z`;
  const toIso = `${TARGET_YEAR}-12-31T23:59:59Z`;

  const query = `
    query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        login
        name
        followers { totalCount }
        following { totalCount }
        publicRepos: repositories(privacy: PUBLIC, isFork: false) { totalCount }
        y2023: contributionsCollection(from: "2023-01-01T00:00:00Z", to: "2023-12-31T23:59:59Z") {
          contributionCalendar { totalContributions }
        }
        y2024: contributionsCollection(from: "2024-01-01T00:00:00Z", to: "2024-12-31T23:59:59Z") {
          contributionCalendar { totalContributions }
        }
        y2025: contributionsCollection(from: "2025-01-01T00:00:00Z", to: "2025-12-31T23:59:59Z") {
          contributionCalendar { totalContributions }
        }
        yearStats: contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          totalIssueContributions
          totalRepositoryContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
        repositories(first: 100, ownerAffiliations: [OWNER, ORGANIZATION_MEMBER], isFork: false) {
          nodes {
            isPrivate
            languages(first: 12, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name color }
              }
            }
          }
        }
      }
    }
  `;

  const data = await graphql(query, { login: USERNAME, from: fromIso, to: toIso }, token);
  const user = data?.user;
  if (!user) throw new Error(`User ${USERNAME} not found.`);

  const ys = user.yearStats;
  const freshRestricted = Number(ys?.restrictedContributionsCount || 0);
  const freshTotal = Number(ys?.contributionCalendar?.totalContributions || 0);
  const freshRepos = user.repositories?.nodes || [];
  const hasPrivateRepoAccess = freshRestricted > 0 || freshRepos.some((r) => r?.isPrivate);

  const cal = processCalendar(ys?.contributionCalendar?.weeks, TARGET_YEAR);
  const freshLangs = aggregateLanguages(freshRepos);

  const preservePrivateBaseline =
    baseline &&
    freshRestricted === 0 &&
    Number(baseline.contributions?.restricted || 0) > 0 &&
    baseline.year === TARGET_YEAR;

  const contributions = preservePrivateBaseline
    ? {
        total: Math.max(freshTotal, Number(baseline.contributions.total || 0)),
        publicCommits: Math.max(
          Number(ys?.totalCommitContributions || 0),
          Number(baseline.contributions.publicCommits || 0),
        ),
        pullRequests: Math.max(
          Number(ys?.totalPullRequestContributions || 0),
          Number(baseline.contributions.pullRequests || 0),
        ),
        reviews: Math.max(
          Number(ys?.totalPullRequestReviewContributions || 0),
          Number(baseline.contributions.reviews || 0),
        ),
        issues: Math.max(
          Number(ys?.totalIssueContributions || 0),
          Number(baseline.contributions.issues || 0),
        ),
        restricted: Number(baseline.contributions.restricted || 0),
        activeDays: Math.max(cal.activeDays, Number(baseline.contributions.activeDays || 0)),
        maxStreak: Math.max(cal.maxStreak, Number(baseline.contributions.maxStreak || 0)),
        currentStreak: Math.max(
          cal.currentStreak,
          Number(baseline.contributions.currentStreak || 0),
        ),
        peakDay:
          cal.peakDay.count >= Number(baseline.contributions.peakDay?.count || 0)
            ? cal.peakDay
            : baseline.contributions.peakDay,
      }
    : {
        total: freshTotal,
        publicCommits: Number(ys?.totalCommitContributions || 0),
        pullRequests: Number(ys?.totalPullRequestContributions || 0),
        reviews: Number(ys?.totalPullRequestReviewContributions || 0),
        issues: Number(ys?.totalIssueContributions || 0),
        restricted: freshRestricted,
        activeDays: cal.activeDays,
        maxStreak: cal.maxStreak,
        currentStreak: cal.currentStreak,
        peakDay: cal.peakDay,
      };

  const monthly = preservePrivateBaseline && baseline.monthly?.length === 12
    ? baseline.monthly
    : cal.monthly;

  const calendarDays = preservePrivateBaseline && baseline.calendarDays?.length >= 50
    ? baseline.calendarDays
    : cal.calendarDays;

  const weeklySparkline = preservePrivateBaseline && baseline.weeklySparkline?.length
    ? baseline.weeklySparkline
    : cal.sparkline;

  const yearlyHistory = {
    2023: Math.max(
      Number(user.y2023?.contributionCalendar?.totalContributions || 0),
      Number(baseline?.yearlyHistory?.["2023"] || 0),
    ),
    2024: Math.max(
      Number(user.y2024?.contributionCalendar?.totalContributions || 0),
      Number(baseline?.yearlyHistory?.["2024"] || 0),
    ),
    2025: Math.max(
      Number(user.y2025?.contributionCalendar?.totalContributions || 0),
      Number(baseline?.yearlyHistory?.["2025"] || 0),
    ),
    [String(TARGET_YEAR)]: contributions.total,
  };

  const useFreshLangs = hasPrivateRepoAccess && freshLangs.languages.length >= 4;
  const languages = useFreshLangs
    ? freshLangs.languages
    : baseline?.languages?.length
      ? baseline.languages
      : freshLangs.languages;

  const reposAnalyzed = useFreshLangs
    ? freshLangs.reposAnalyzed
    : Number(baseline?.reposAnalyzed || freshLangs.reposAnalyzed);

  const snapshot = {
    username: user.login,
    name: user.name || "Gustavo Mendes",
    location: "Uberlândia, MG · Brazil",
    year: TARGET_YEAR,
    updatedAt: new Date().toISOString().slice(0, 10),
    publicRepos: Number(user.publicRepos?.totalCount || 0),
    followers: Number(user.followers?.totalCount || 0),
    following: Number(user.following?.totalCount || 0),
    reposAnalyzed,
    contributions,
    monthly,
    yearlyHistory,
    calendarDays,
    weeklySparkline,
    languages,
    scope: hasPrivateRepoAccess || preservePrivateBaseline ? "public+private-verified" : "public-only",
  };

  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");

  console.log(
    `[fetch-metrics] Saved (${snapshot.scope}): ${contributions.total.toLocaleString("en-US")} contribs | ` +
      `${monthly.length} months | ${calendarDays.length} weeks | ` +
      `${contributions.activeDays} active days | ${contributions.maxStreak}d streak | ` +
      `${languages.length} langs across ${reposAnalyzed} repos`,
  );
}

main().catch((err) => {
  console.error("[fetch-metrics] Error:", err.message);
  process.exit(1);
});
