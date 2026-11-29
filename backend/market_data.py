import asyncio, json, os, random, time
from datetime import datetime, timezone
import httpx
import websockets

DATA_MODE = os.getenv("DATA_MODE", "demo").lower()
BINANCE_SYMBOL = os.getenv("BINANCE_SYMBOL", "btcusdt").lower()

TIMEFRAME_SECONDS = {"1m":60,"3m":180,"5m":300,"15m":900,"30m":1800,"1h":3600,
                     "2h":7200,"4h":14400,"1d":86400,"1w":604800}

MARKETS = [
    {"symbol":"BTCUSDT","name":"Bitcoin / USDT","class":"Crypto","provider":"Binance example adapter"},
    {"symbol":"ETHUSDT","name":"Ethereum / USDT","class":"Crypto","provider":"Provider adapter required"},
    {"symbol":"AAPL","name":"Apple","class":"US stocks","provider":"Broker/data vendor required"},
    {"symbol":"NVDA","name":"NVIDIA","class":"US stocks","provider":"Broker/data vendor required"},
    {"symbol":"EURUSD","name":"Euro / US Dollar","class":"Forex","provider":"Forex data vendor required"},
    {"symbol":"XAUUSD","name":"Gold / US Dollar","class":"Metals / CFD","provider":"Broker/data vendor required"},
    {"symbol":"NIFTY","name":"NIFTY 50","class":"India indices","provider":"Indian broker/data vendor required"},
    {"symbol":"BANKNIFTY","name":"BANK NIFTY","class":"India indices","provider":"Indian broker/data vendor required"},
]

def demo_candles(symbol="BTCUSDT", timeframe="1m", limit=220):
    seed = sum(ord(c) for c in symbol)
    rng = random.Random(seed + int(time.time()//30))
    base = {"BTCUSDT":60000,"ETHUSDT":3000,"AAPL":220,"NVDA":140,"EURUSD":1.08,
            "XAUUSD":2650,"NIFTY":24500,"BANKNIFTY":52000}.get(symbol,100)
    step = TIMEFRAME_SECONDS.get(timeframe,60)
    now = int(time.time())
    start = now - limit*step
    price = base
    candles=[]
    for i in range(limit):
        drift = rng.uniform(-0.0018,0.0018)
        o=price
        c=max(0.0001,o*(1+drift))
        h=max(o,c)*(1+rng.uniform(0,0.0009))
        l=min(o,c)*(1-rng.uniform(0,0.0009))
        candles.append({"time":start+i*step,"open":round(o,5),"high":round(h,5),
                        "low":round(l,5),"close":round(c,5),"volume":round(rng.uniform(10,150),2)})
        price=c
    return candles

async def fetch_binance_klines(symbol, interval, limit=250):
    async with httpx.AsyncClient(timeout=12) as client:
        r=await client.get("https://api.binance.com/api/v3/klines",
                           params={"symbol":symbol,"interval":interval,"limit":limit})
        r.raise_for_status()
        raw=r.json()
    return [{"time":int(x[0]/1000),"open":float(x[1]),"high":float(x[2]),
             "low":float(x[3]),"close":float(x[4]),"volume":float(x[5])} for x in raw]

async def get_candles(symbol, timeframe, limit=220):
    if DATA_MODE == "binance" and symbol.upper() in ("BTCUSDT","ETHUSDT"):
        try:
            return await fetch_binance_klines(symbol.lower().upper(), timeframe, limit)
        except Exception:
            pass
    return demo_candles(symbol, timeframe, limit)

async def stream_binance(symbol, queue):
    url=f"wss://stream.binance.com:9443/ws/{symbol.lower()}@kline_1m"
    async with websockets.connect(url, ping_interval=20) as ws:
        async for raw in ws:
            data=json.loads(raw)["k"]
            await queue.put({"time":int(data["t"]/1000),"open":float(data["o"]),
                "high":float(data["h"]),"low":float(data["l"]),"close":float(data["c"]),
                "volume":float(data["v"])})

async def demo_stream(symbol, timeframe, queue):
    step=TIMEFRAME_SECONDS.get(timeframe,60)
    candles=demo_candles(symbol,timeframe,2)
    price=candles[-1]["close"]
    while True:
        await asyncio.sleep(2)
        drift=random.uniform(-0.0008,0.0008)
        new=price*(1+drift)
        await queue.put({"time":int(time.time()),"open":price,"high":max(price,new)*1.0002,
                         "low":min(price,new)*0.9998,"close":new,"volume":random.uniform(10,80)})
        price=new
