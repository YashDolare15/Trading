# Deploy with GitHub + Render + Vercel

## 1. Push project to GitHub
1. Create a new GitHub repository.
2. Extract this project ZIP.
3. In the project folder run:
   ```bash
   git init
   git add .
   git commit -m "Initial AI Trading Terminal"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
   git push -u origin main
   ```

## 2. Deploy backend on Render
1. Sign in to Render and choose **New → Blueprint**.
2. Connect the GitHub repository containing `render.yaml`.
3. Create the service. It will use `backend/` as its root directory.
4. In the service environment settings, set `FRONTEND_ORIGINS` to your Vercel URL, for example `https://your-app.vercel.app`.
5. Keep `DATA_MODE=demo` until a real market-data provider is configured and verified.
6. Test `https://YOUR-RENDER-SERVICE.onrender.com/api/health`.

## 3. Deploy frontend on Vercel
1. Sign in to Vercel and import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
4. Add environment variable `VITE_API_URL` with the Render backend URL, e.g. `https://YOUR-RENDER-SERVICE.onrender.com` (no trailing slash).
5. Deploy.
6. Copy the deployed Vercel URL and set it as `FRONTEND_ORIGINS` on Render. Redeploy/restart the backend after changing it.

## 4. Verify
- Open the Vercel URL.
- Check the browser console/network tab for API and WebSocket errors.
- The dashboard should show DEMO DATA until you connect and verify a real provider.
- Render free instances may sleep when idle, causing a delay on the first request and interrupting WebSockets. Check current plan limits.

## Important
- Do not commit API keys, `.env` files, passwords or broker credentials to GitHub. Store secrets in Render environment variables.
- GitHub stores source code; it does not itself run the Python backend or provide market data.
- The starter's default feed is demo. The Binance example supports limited crypto data only; other instruments require suitable providers. News panel is sample content until a licensed news provider is added.
- Do not enable real-money order execution without backtesting, paper trading, risk controls and explicit broker integration.
