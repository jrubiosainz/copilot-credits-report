# copilot-credits-report

GitHub Action that generates daily AI Credits consumption reports for your organization, broken down by feature.

Today (June 1, 2026) GitHub Copilot moved to usage-based billing with AI Credits. This Action helps teams understand where their credits go and avoid surprises.

## What it does

- Pulls AI Credits usage from GitHub's Copilot Usage Metrics API
- Breaks down consumption by feature: Chat, Agent Mode, Code Review, CLI, Spaces
- Calculates daily/weekly trends and burn rate
- Posts a summary as an issue comment or Slack webhook
- Alerts when projected spend exceeds your configured budget threshold

## Usage

```yaml
name: Copilot Credits Report
on:
  schedule:
    - cron: '0 8 * * 1-5'  # Weekdays at 8am
  workflow_dispatch:

jobs:
  report:
    runs-on: ubuntu-latest
    steps:
      - uses: jrubiosainz/copilot-credits-report@v1
        with:
          github-token: ${{ secrets.ORG_ADMIN_TOKEN }}
          org: my-org
          budget-monthly: 10000
          alert-threshold: 80
          slack-webhook: ${{ secrets.SLACK_WEBHOOK }}  # optional
```

## Inputs

| Input | Required | Description |
|-------|----------|-------------|
| `github-token` | Yes | PAT with `manage_billing:copilot` and `read:org` scopes |
| `org` | Yes | GitHub organization name |
| `budget-monthly` | No | Monthly credits budget (alerts when projected to exceed) |
| `alert-threshold` | No | Percentage of budget that triggers alert (default: 80) |
| `slack-webhook` | No | Slack incoming webhook URL for alerts |
| `issue-repo` | No | Repo where weekly summary issues are created |
| `lookback-days` | No | Days of history to include (default: 7) |

## Outputs

| Output | Description |
|--------|-------------|
| `total-credits` | Total credits consumed in lookback period |
| `projected-monthly` | Projected monthly spend at current rate |
| `top-feature` | Feature consuming most credits |
| `report-md` | Full markdown report |

## Report Example

```
Copilot AI Credits Report (2026-06-01 to 2026-06-07)

Total consumed:     2,340 credits
Daily average:      334 credits
Projected monthly:  10,020 credits  [!] OVER BUDGET

Breakdown by feature:
  Agent Mode        1,050 (44.9%)
  Chat              620 (26.5%)
  Code Review       410 (17.5%)
  CLI               180 (7.7%)
  Spaces            80 (3.4%)

Trend: +12% vs previous week
Top consumers: @dev1 (380), @dev2 (290), @dev3 (215)
```

## How it works

1. Calls `GET /orgs/{org}/copilot/usage` with date range
2. Aggregates by feature category using the `feature` field
3. Computes burn rate and projects monthly total
4. Compares against budget threshold
5. Posts report to configured destinations

## Local testing

```bash
node src/report.js --org my-org --token ghp_xxx --days 7
```

## Requirements

- GitHub org with Copilot Business or Enterprise
- PAT with billing read access
- Node.js 20+

## License

MIT
