import asyncio, os
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from market_data import MARKETS, get_candles, demo_candles, demo_stream, stream_binance
from signals import analyze
from news import get_news

app=FastAPI(title="AI Trading Terminal API", version="1.0.0")
frontend_origins = [x.strip() for x in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=frontend_origins,
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
async def health():
    return {"status":"ok","dataMode":os.getenv("DATA_MODE","demo"),"tradingExecution":"disabled"}

@app.get("/api/markets")
async def markets():
    return MARKETS

@app.get("/api/candles")
async def candles(symbol:str="BTCUSDT", timeframe:str="1m", limit:int=220):
    data=await get_candles(symbol.upper(),timeframe,min(max(limit,30),1000))
    return {"symbol":symbol.upper(),"timeframe":timeframe,"candles":data,
            "demo":os.getenv("DATA_MODE","demo")=="demo"}

@app.get("/api/analysis")
async def analysis(symbol:str="BTCUSDT", timeframe:str="1m"):
    data=await get_candles(symbol.upper(),timeframe,220)
    return analyze(data)

@app.get("/api/news")
async def news(symbol:str="BTCUSDT"):
    return await get_news(symbol.upper())

@app.websocket("/ws/market")
async def market_ws(ws:WebSocket, symbol:str="BTCUSDT", timeframe:str="1m"):
    await ws.accept()
    queue=asyncio.Queue()
    mode=os.getenv("DATA_MODE","demo").lower()
    task=None
    try:
        if mode=="binance" and symbol.upper() in ("BTCUSDT","ETHUSDT") and timeframe=="1m":
            task=asyncio.create_task(stream_binance(symbol.lower(),queue))
        else:
            task=asyncio.create_task(demo_stream(symbol.upper(),timeframe,queue))
        history=await get_candles(symbol.upper(),timeframe,220)
        while True:
            candle=await queue.get()
            history.append(candle); history=history[-250:]
            await ws.send_json({"candle":candle,"analysis":analyze(history),
                                "demo": not (mode=="binance" and symbol.upper() in ("BTCUSDT","ETHUSDT") and timeframe=="1m")})
    except WebSocketDisconnect:
        pass
    finally:
        if task:
            task.cancel()
