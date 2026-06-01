const https = require('https');

async function notify({ report, slackWebhook, issueRepo, token, alertThreshold }) {
  const promises = [];

  if (slackWebhook && report.budgetPct >= alertThreshold) {
    promises.push(sendSlack(slackWebhook, report));
  }

  if (issueRepo && token) {
    promises.push(createIssueComment(issueRepo, token, report));
  }

  await Promise.all(promises);
}

function sendSlack(webhookUrl, report) {
  const payload = JSON.stringify({
    text: `Copilot AI Credits Alert: projected monthly spend is ${report.projectedMonthly.toLocaleString()} credits (${report.budgetPct}% of budget). Top feature: ${report.topFeature}.`,
  });

  const url = new URL(webhookUrl);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: url.hostname,
        path: url.pathname,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        res.on('data', () => {});
        res.on('end', resolve);
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function createIssueComment(issueRepo, token, report) {
  const [owner, repo] = issueRepo.split('/');
  const body = JSON.stringify({
    title: `Copilot Credits Report - ${new Date().toISOString().split('T')[0]}`,
    body: report.markdown,
    labels: ['copilot-credits'],
  });

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: 'api.github.com',
        path: `/repos/${owner}/${repo}/issues`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'copilot-credits-report',
          'Content-Type': 'application/json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
      },
      (res) => {
        res.on('data', () => {});
        res.on('end', resolve);
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

module.exports = { notify };
