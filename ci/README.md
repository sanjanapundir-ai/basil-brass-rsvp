# GitHub Actions workflows (inactive copies)

These are the project's CI, uptime and deploy workflows. GitHub only runs workflows from `.github/workflows/`,
and this repo's command-line sign-in could not write there (it lacks the `workflow` permission), so they are kept here.

To turn them on, move each file into `.github/workflows/`. The GitHub website can do this without any extra permission:
open the file, click the pencil (Edit), change the path at the top from `ci/workflows/` to `.github/workflows/`,
and commit. Or, after `gh auth refresh -h github.com -s workflow`, run:

    git mv ci/workflows/*.yml .github/workflows/ && git commit -m "Activate workflows" && git push

- `ci.yml`: typecheck, unit tests, build and browser tests on every push
- `uptime.yml`: checks the live site's health endpoint every 30 minutes
- `deploy.yml`: deploys to Vercel after tests pass (needs VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID secrets)
