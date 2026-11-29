from math import isfinite

def ema(values, period):
    if not values:
        return []
    alpha = 2 / (period + 1)
    out = [float(values[0])]
    for value in values[1:]:
        out.append(alpha * float(value) + (1 - alpha) * out[-1])
    return out

def rsi(values, period=14):
    if len(values) < period + 1:
        return 50.0
    gains, losses = [], []
    for i in range(1, len(values)):
        change = values[i] - values[i - 1]
        gains.append(max(change, 0))
        losses.append(max(-change, 0))
    avg_gain = sum(gains[:period]) / period
    avg_loss = sum(losses[:period]) / period
    for i in range(period, len(gains)):
        avg_gain = (avg_gain * (period - 1) + gains[i]) / period
        avg_loss = (avg_loss * (period - 1) + losses[i]) / period
    if avg_loss == 0:
        return 100.0
    return 100 - (100 / (1 + avg_gain / avg_loss))

def analyze(candles):
    closes = [float(c["close"]) for c in candles]
    highs = [float(c["high"]) for c in candles]
    lows = [float(c["low"]) for c in candles]
    volumes = [float(c.get("volume", 0)) for c in candles]
    price = closes[-1] if closes else 0.0
    if len(closes) < 30 or not price:
        return {"signal":"WAIT","reason":"Waiting for enough candle history","price":price,
                "bullish":50,"bearish":50,"entry":None,"stopLoss":None,"targets":[],"indicators":{}}
    fast, slow = ema(closes, 9), ema(closes, 21)
    r = rsi(closes)
    macd_line = ema(closes, 12)[-1] - ema(closes, 26)[-1]
    macd_prev = ema(closes[:-1], 12)[-1] - ema(closes[:-1], 26)[-1]
    momentum = macd_line - macd_prev
    avg_vol = sum(volumes[-20:]) / max(1, len(volumes[-20:]))
    vol_ratio = volumes[-1] / avg_vol if avg_vol else 1
    score = 0
    score += 1 if fast[-1] > slow[-1] else -1
    score += 1 if price > fast[-1] else -1
    score += 1 if momentum > 0 else -1
    score += 1 if 50 < r < 70 else (-1 if r < 45 or r > 75 else 0)
    score += 1 if vol_ratio > 1.15 and closes[-1] >= closes[-2] else 0
    bullish = max(5, min(95, int(50 + score * 9)))
    bearish = 100 - bullish

    recent_low = min(lows[-14:])
    recent_high = max(highs[-14:])
    atr_proxy = max((max(highs[i]-lows[i] for i in range(max(0,len(highs)-14),len(highs)))), price*0.001)
    signal = "WAIT"
    if bullish >= 68:
        signal = "BUY"
    elif bearish >= 68:
        signal = "SELL"

    # Illustrative risk levels based on recent range and volatility proxy.
    if signal == "BUY":
        entry = price
        stop = min(recent_low, price - atr_proxy * 1.2)
        risk = max(entry-stop, atr_proxy)
        targets = [entry + risk, entry + risk*2, entry + risk*3]
    elif signal == "SELL":
        entry = price
        stop = max(recent_high, price + atr_proxy * 1.2)
        risk = max(stop-entry, atr_proxy)
        targets = [entry-risk, entry-risk*2, entry-risk*3]
    else:
        entry, stop, targets = None, None, []

    return {
        "signal": signal, "reason": f"EMA trend, momentum, RSI ({r:.1f}) and relative volume ({vol_ratio:.2f}x) combined.",
        "price": round(price, 2), "bullish": bullish, "bearish": bearish,
        "entry": round(entry,2) if entry is not None else None,
        "stopLoss": round(stop,2) if stop is not None else None,
        "targets": [round(x,2) for x in targets],
        "indicators": {"rsi":round(r,1),"ema9":round(fast[-1],2),"ema21":round(slow[-1],2),
                       "momentum":"Positive" if momentum>0 else "Negative","volumeRatio":round(vol_ratio,2)}
    }
