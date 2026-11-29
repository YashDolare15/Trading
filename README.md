# AI Trading Terminal V1

A full-stack starter project for a multi-market AI-assisted trading terminal.

## What works in this starter
- Dark trading-terminal dashboard inspired by the supplied screenshot.
- Candlestick chart with entry, stop-loss and three target overlays.
- BUY / SELL / WAIT / EXIT signal states.
- RSI, EMA trend, MACD-style momentum and volume analysis.
- Bullish/bearish probability meter and short-/long-horizon summaries.
- WebSocket market feed with a clearly labelled **demo mode**.
- News intelligence panel with a provider interface and sample headlines.
- Market/timeframe selectors.

## Important data limitations
This project starts in demo mode. Demo prices and news are simulated/sample data and must not be used to trade.
For live use, configure a market-data provider and a licensed news provider. A TradingView chart widget is not automatically a source of underlying data for your backend; use a supported broker/exchange API for data and order routing. TradingView integration can be added separately where its product/licensing terms allow it.

The included Binance public WebSocket adapter is an example for supported crypto symbols only. It is not a universal feed for equities, indices, forex, CFDs or every broker symbol. Other markets need their own provider adapters and symbol mapping.

## Run locally

### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Configure live crypto data
Set environment variables before starting the backend:
```bash
# Example only: Binance public market stream
export DATA_MODE=binance
export BINANCE_SYMBOL=btcusdt
```
Windows PowerShell:
```powershell
$env:DATA_MODE="binance"
$env:BINANCE_SYMBOL="btcusdt"
```
The sample adapter streams BTCUSDT only. Add symbols and provider-specific adapters in `backend/market_data.py`.

## API
- `GET /api/health`
- `GET /api/markets`
- `GET /api/candles?symbol=BTCUSDT&timeframe=1m&limit=250`
- `GET /api/analysis?symbol=BTCUSDT&timeframe=1m`
- `GET /api/news?symbol=BTCUSDT`
- `WS /ws/market?symbol=BTCUSDT&timeframe=1m`

## Safety and validation before real trading
1. Connect a licensed, reliable feed and verify timestamps, symbol mapping and missing candles.
2. Backtest signals with fees, spread, slippage and out-of-sample periods.
3. Paper trade for a meaningful period and log every signal.
4. Add hard risk limits, stale-data detection and kill switches.
5. Keep broker execution disabled until separately implemented and explicitly tested.

The probability meter is a model score, not a calibrated probability of profit. No system can reliably know the next price move.

## GitHub Actions CI/CD

A workflow is included at `.github/workflows/ci-cd.yml`. It validates the backend and builds the frontend for pushes and pull requests to `main`; pushes to `main` can automatically deploy to Render and Vercel after you add the required repository secrets. See `.github/workflows/README.md` for setup instructions.
