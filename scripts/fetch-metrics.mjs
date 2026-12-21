import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data", "profile-metrics.json");
const USERNAME = process.env.PROFILE_USERNAME || "gustavofullstack";
const TARGET_YEAR = Number(process.env.PROFILE_YEAR || new Date().getUTCFullYear());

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

function computeStreakAndSparkline(weeks) {
  const days = [];
  for (const w of weeks || []) {
    for (const d of w.contributionDays || []) {
      days.push({ date: d.date, count: Number(d.contributionCount || 0) });
    }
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

  // Current streak ending at last non-future day (allowing today=0 if yesterday>0)
  const todayIso = new Date().toISOString().slice(0, 10);
  const pastDays = days.filter((d) => d.date <= todayIso);
  let currentStreak = 0;
  let idx = pastDays.length - 1;
  if (idx >= 0 && pastDays[idx].count === 0) idx -= 1;
  while (idx >= 0 && pastDays[idx].count > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  // Aggregate weekly totals (up to 52 weeks)
  const weeklyTotals = (weeks || []).map((w) =>
    (w.contributionDays || []).reduce((sum, d) => sum + Number(d.contributionCount || 0), 0),
  );
  const sparkline = weeklyTotals.slice(-52);
  while (sparkline.length < 52) sparkline.unshift(0);

  return { activeDays, maxStreak, currentStreak, peakDay, sparkline };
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
      // Markup/notebooks (HTML, CSS, Jupyter Notebook, Mermaid) excluded from code telemetry bar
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

  // Compute percentages summing neatly to 100.0
  const items = ordered.map(([name, bytes]) => {
    const pct = Number(((bytes / totalBytes) * 100).toFixed(1));
    return {
      name,
      bytes,
      percentage: pct,
      color: name === "SQL & Infra" ? "#10B981" : LANGUAGE_COLORS[name] || "#64748B",
    };
  });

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
        location
        followers { totalCount }
        following { totalCount }
        publicRepos: repositories(privacy: PUBLIC, isFork: false) { totalCount }
        yearStats: contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalPullRequestContributions
          totalIssueContributions
          totalRepositoryContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
        recentStats: contributionsCollection {
          contributionCalendar {
            totalContributions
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

  const computed = computeStreakAndSparkline(ys?.contributionCalendar?.weeks);
  const freshLangs = aggregateLanguages(freshRepos);

  // Preserve verified private-inclusive baseline when running under public-only token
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
        issues: Math.max(
          Number(ys?.totalIssueContributions || 0),
          Number(baseline.contributions.issues || 0),
        ),
        restricted: Number(baseline.contributions.restricted || 0),
        activeDays: Math.max(computed.activeDays, Number(baseline.contributions.activeDays || 0)),
        maxStreak: Math.max(computed.maxStreak, Number(baseline.contributions.maxStreak || 0)),
        currentStreak: Math.max(
          computed.currentStreak,
          Number(baseline.contributions.currentStreak || 0),
        ),
        peakDay:
          computed.peakDay.count >= Number(baseline.contributions.peakDay?.count || 0)
            ? computed.peakDay
            : baseline.contributions.peakDay,
      }
    : {
        total: freshTotal,
        publicCommits: Number(ys?.totalCommitContributions || 0),
        pullRequests: Number(ys?.totalPullRequestContributions || 0),
        issues: Number(ys?.totalIssueContributions || 0),
        restricted: freshRestricted,
        activeDays: computed.activeDays,
        maxStreak: computed.maxStreak,
        currentStreak: computed.currentStreak,
        peakDay: computed.peakDay,
      };

  const sparkline = preservePrivateBaseline
    ? baseline.weeklySparkline
    : computed.sparkline;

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
    weeklySparkline: sparkline,
    languages,
    scope: hasPrivateRepoAccess || preservePrivateBaseline ? "public+private-verified" : "public-only",
  };

  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");

  console.log(
    `[fetch-metrics] Saved snapshot (${snapshot.scope}): ${contributions.total.toLocaleString("en-US")} contribs | ` +
      `${contributions.activeDays} active days | ${contributions.maxStreak}d max streak | ` +
      `peak ${contributions.peakDay.count} (${contributions.peakDay.date}) | ` +
      `${languages.length} language buckets across ${reposAnalyzed} repos`,
  );
}

main().catch((err) => {
  console.error("[fetch-metrics] Error:", err.message);
  process.exit(1);
});
