const FEATURE_CATEGORIES = {
  chat: 'Chat',
  agent: 'Agent Mode',
  code_review: 'Code Review',
  cli: 'CLI',
  spaces: 'Spaces',
  completions: 'Completions',
  other: 'Other',
};

function categorizeFeature(feature) {
  const f = (feature || '').toLowerCase();
  if (f.includes('agent')) return 'agent';
  if (f.includes('chat')) return 'chat';
  if (f.includes('review')) return 'code_review';
  if (f.includes('cli')) return 'cli';
  if (f.includes('space')) return 'spaces';
  if (f.includes('completion') || f.includes('suggest')) return 'completions';
  return 'other';
}

function buildReport(usage, { budgetMonthly, lookbackDays }) {
  const days = Array.isArray(usage) ? usage : usage.days || [];

  const byFeature = {};
  const byUser = {};
  let totalCredits = 0;

  for (const day of days) {
    const entries = day.breakdown || day.entries || [];
    for (const entry of entries) {
      const cat = categorizeFeature(entry.feature || entry.name);
      const credits = entry.credits_consumed || entry.total_credits || 0;
      byFeature[cat] = (byFeature[cat] || 0) + credits;
      totalCredits += credits;

      if (entry.user || entry.login) {
        const user = entry.user || entry.login;
        byUser[user] = (byUser[user] || 0) + credits;
      }
    }
  }

  const dailyAvg = lookbackDays > 0 ? totalCredits / lookbackDays : 0;
  const projectedMonthly = Math.round(dailyAvg * 30);

  const overBudget = budgetMonthly > 0 && projectedMonthly > budgetMonthly;
  const budgetPct = budgetMonthly > 0
    ? Math.round((projectedMonthly / budgetMonthly) * 100)
    : 0;

  const sortedFeatures = Object.entries(byFeature)
    .sort(([, a], [, b]) => b - a);
  const topFeature = sortedFeatures.length > 0
    ? FEATURE_CATEGORIES[sortedFeatures[0][0]] || sortedFeatures[0][0]
    : 'N/A';

  const sortedUsers = Object.entries(byUser)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const since = new Date();
  since.setDate(since.getDate() - lookbackDays);
  const sinceStr = since.toISOString().split('T')[0];
  const untilStr = new Date().toISOString().split('T')[0];

  let md = `## Copilot AI Credits Report (${sinceStr} to ${untilStr})\n\n`;
  md += `| Metric | Value |\n|--------|-------|\n`;
  md += `| Total consumed | ${totalCredits.toLocaleString()} credits |\n`;
  md += `| Daily average | ${Math.round(dailyAvg).toLocaleString()} credits |\n`;
  md += `| Projected monthly | ${projectedMonthly.toLocaleString()} credits |\n`;

  if (budgetMonthly > 0) {
    const flag = overBudget ? ' **OVER BUDGET**' : '';
    md += `| Budget utilization | ${budgetPct}%${flag} |\n`;
  }

  md += `\n### Breakdown by Feature\n\n`;
  md += `| Feature | Credits | Share |\n|---------|---------|-------|\n`;
  for (const [cat, credits] of sortedFeatures) {
    const pct = totalCredits > 0 ? ((credits / totalCredits) * 100).toFixed(1) : '0.0';
    md += `| ${FEATURE_CATEGORIES[cat] || cat} | ${credits.toLocaleString()} | ${pct}% |\n`;
  }

  if (sortedUsers.length > 0) {
    md += `\n### Top Consumers\n\n`;
    md += `| User | Credits |\n|------|--------|\n`;
    for (const [user, credits] of sortedUsers) {
      md += `| @${user} | ${credits.toLocaleString()} |\n`;
    }
  }

  return {
    totalCredits,
    projectedMonthly,
    topFeature,
    overBudget,
    budgetPct,
    markdown: md,
    byFeature,
    byUser: sortedUsers,
  };
}

module.exports = { buildReport };
