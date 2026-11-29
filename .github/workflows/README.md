# GitHub Actions deployment

The `ci-cd.yml` workflow validates the Python backend and builds the React frontend on pushes and pull requests targeting `main`. On pushes to `main`, it deploys the backend to Render and the frontend to Vercel when the relevant GitHub Actions secrets are configured.

## Required repository secrets

Open GitHub repository → Settings → Secrets and variables → Actions → New repository secret.

| Secret | Value / where to get it |
|---|---|
| `RENDER_DEPLOY_HOOK_URL` | Create/copy a Deploy Hook from the Render web service settings. |
| `VERCEL_TOKEN` | Create a token in Vercel Account Settings → Tokens. |
| `VERCEL_ORG_ID` | Vercel team/user org ID from project settings or `.vercel/project.json` after `vercel link`. |
| `VERCEL_PROJECT_ID` | Vercel project ID from project settings or `.vercel/project.json`. |
| `VITE_API_URL` | Optional for CI build validation; use the public Render backend URL, e.g. `https://your-api.onrender.com`. Also configure this variable in Vercel Project Settings → Environment Variables for Production, then redeploy. |

## One-time setup

1. Push this repository to GitHub with the default branch named `main`.
2. Create the Render backend service from `render.yaml` (Blueprint) and copy its Deploy Hook URL.
3. Import `frontend/` into Vercel once, set its Root Directory to `frontend`, and configure `VITE_API_URL` to the Render backend URL.
4. Link the Vercel project locally from the `frontend` directory using `vercel link`, then obtain the org and project IDs from `.vercel/project.json` (or the Vercel dashboard).
5. Add the secrets listed above to GitHub.
6. Push a commit to `main`, or run the workflow manually from the Actions tab.

## Notes

- Pull requests run validation/build jobs only; they do not deploy.
- GitHub Actions orchestrates deployment. Render and Vercel still host/run the application.
- Do not put API keys, broker credentials, deploy-hook URLs, or Vercel tokens in source files. Store them as GitHub Actions secrets or provider environment variables.
- Render deployment is triggered by its deploy hook; it may take a few minutes to finish after the workflow succeeds.
- Keep `DATA_MODE=demo` until a real provider is configured and its feed verified. The demo feed is not real market data.
