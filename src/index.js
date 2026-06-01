const core = require('@actions/core');
const { fetchUsage } = require('./api');
const { buildReport } = require('./report');
const { notify } = require('./notify');

async function run() {
  try {
    const token = core.getInput('github-token', { required: true });
    const org = core.getInput('org', { required: true });
    const budgetMonthly = parseInt(core.getInput('budget-monthly')) || 0;
    const alertThreshold = parseInt(core.getInput('alert-threshold')) || 80;
    const slackWebhook = core.getInput('slack-webhook');
    const issueRepo = core.getInput('issue-repo');
    const lookbackDays = parseInt(core.getInput('lookback-days')) || 7;

    core.info(`Fetching AI Credits usage for ${org} (last ${lookbackDays} days)`);

    const usage = await fetchUsage({ token, org, lookbackDays });
    const report = buildReport(usage, { budgetMonthly, lookbackDays });

    core.setOutput('total-credits', report.totalCredits);
    core.setOutput('projected-monthly', report.projectedMonthly);
    core.setOutput('top-feature', report.topFeature);
    core.setOutput('report-md', report.markdown);

    core.info(report.markdown);

    if (report.overBudget && (slackWebhook || issueRepo)) {
      await notify({ report, slackWebhook, issueRepo, token, alertThreshold });
    }
  } catch (error) {
    core.setFailed(error.message);
  }
}

run();
