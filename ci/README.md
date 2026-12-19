# Deploy workflow (inactive copy)

`ci.yml` (tests on every push) and `uptime.yml` (health check, plus reminders every 30 minutes) are live in
`.github/workflows/`.

`deploy.yml` stays here because production is deployed with the Vercel CLI. To deploy from GitHub instead, add
VERCEL_TOKEN, VERCEL_ORG_ID and VERCEL_PROJECT_ID as repository secrets and move it to `.github/workflows/`.
