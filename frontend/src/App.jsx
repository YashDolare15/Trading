import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createChart, CandlestickSeries, HistogramSeries, LineSeries, createSeriesMarkers} from 'lightweight-charts';
import {Activity, Bell, BrainCircuit, ChevronDown, CircleHelp, Clock3, Newspaper, Search, Settings2, TrendingDown, TrendingUp, Wifi, WifiOff} from 'lucide-react';

const API=(import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');
const WS_BASE=API.replace(/^https:/,'wss:').replace(/^http:/,'ws:');
const timeframes=['1m','3m','5m','15m','30m','1h','2h','4h','1d','1w'];
const fallbackMarkets=[{symbol:'BTCUSDT',name:'Bitcoin / USDT',class:'Crypto'},{symbol:'ETHUSDT',name:'Ethereum / USDT',class:'Crypto'},{symbol:'AAPL',name:'Apple',class:'US stocks'},{symbol:'NVDA',name:'NVIDIA',class:'US stocks'},{symbol:'EURUSD',name:'Euro / US Dollar',class:'Forex'},{symbol:'XAUUSD',name:'Gold / US Dollar',class:'Metals / CFD'},{symbol:'NIFTY',name:'NIFTY 50',class:'India indices'},{symbol:'BANKNIFTY',name:'BANK NIFTY',class:'India indices'}];
const fmt=(v)=>v==null?'—':Number(v).toLocaleString(undefined,{maximumFractionDigits:5});
function App(){
 const chartEl=useRef(null),chart=useRef(null),candleSeries=useRef(null),volumeSeries=useRef(null),ema9Series=useRef(null),ema21Series=useRef(null),priceLines=useRef([]);
 const [symbol,setSymbol]=useState('BTCUSDT'),[tf,setTf]=useState('1m'),[markets,setMarkets]=useState(fallbackMarkets),[candles,setCandles]=useState([]),[analysis,setAnalysis]=useState(null),[news,setNews]=useState([]),[connected,setConnected]=useState(false),[demo,setDemo]=useState(true),[tab,setTab]=useState('Overview'),[search,setSearch]=useState('');
 const [clock,setClock]=useState(new Date());
 useEffect(()=>{const t=setInterval(()=>setClock(new Date()),1000);return()=>clearInterval(t)},[]);
 useEffect(()=>{fetch(`${API}/api/markets`).then(r=>r.json()).then(setMarkets).catch(()=>{});},[]);
 useEffect(()=>{fetch(`${API}/api/news?symbol=${symbol}`).then(r=>r.json()).then(setNews).catch(()=>setNews([]));},[symbol]);
 useEffect(()=>{
   let alive=true;
   fetch(`${API}/api/candles?symbol=${symbol}&timeframe=${tf}&limit=220`).then(r=>r.json()).then(d=>{if(alive){setCandles(d.candles||[]);setDemo(!!d.demo);}}).catch(()=>{});
   return()=>{alive=false};
 },[symbol,tf]);
 useEffect(()=>{
   if(!chartEl.current)return;
   const c=createChart(chartEl.current,{layout:{background:{color:'#0d1424'},textColor:'#a8b4c8'},grid:{vertLines:{color:'#1c2940'},horzLines:{color:'#1c2940'}},rightPriceScale:{borderColor:'#26334a'},timeScale:{borderColor:'#26334a',timeVisible:true,secondsVisible:false},crosshair:{mode:1},width:chartEl.current.clientWidth,height:chartEl.current.clientHeight});
   chart.current=c;
   candleSeries.current=c.addSeries(CandlestickSeries,{upColor:'#08b58b',downColor:'#f04458',borderUpColor:'#08b58b',borderDownColor:'#f04458',wickUpColor:'#08b58b',wickDownColor:'#f04458'});
   volumeSeries.current=c.addSeries(HistogramSeries,{priceFormat:{type:'volume'},priceScaleId:'volume'});
   volumeSeries.current.priceScale().applyOptions({scaleMargins:{top:0.82,bottom:0}});
   ema9Series.current=c.addSeries(LineSeries,{color:'#f2c14e',lineWidth:1,priceLineVisible:false,lastValueVisible:false});
   ema21Series.current=c.addSeries(LineSeries,{color:'#8b7cf6',lineWidth:1,priceLineVisible:false,lastValueVisible:false});
   const ro=new ResizeObserver(()=>c.applyOptions({width:chartEl.current?.clientWidth||900,height:chartEl.current?.clientHeight||500}));
   ro.observe(chartEl.current);return()=>{ro.disconnect();c.remove();chart.current=null};
 },[]);
 useEffect(()=>{
   if(!candles.length||!candleSeries.current)return;
   const clean=candles.map(x=>({...x,time:Number(x.time)})).filter(x=>Number.isFinite(x.time));
   candleSeries.current.setData(clean);
   volumeSeries.current.setData(clean.map(x=>({time:x.time,value:x.volume||0,color:x.close>=x.open?'#087e6b88':'#a92f4388'})));
   const e=(arr,p)=>{let a=2/(p+1),v=arr[0];return arr.map((x,i)=>{v=i===0?x:a*x+(1-a)*v;return v})};
   const closes=clean.map(x=>x.close);
   ema9Series.current.setData(clean.map((x,i)=>({time:x.time,value:e(closes,9)[i]})));
   ema21Series.current.setData(clean.map((x,i)=>({time:x.time,value:e(closes,21)[i]})));
   chart.current?.timeScale().fitContent();
 },[candles]);
 useEffect(()=>{
   let ws,closed=false;
   const loadAnalysis=()=>fetch(`${API}/api/analysis?symbol=${symbol}&timeframe=${tf}`).then(r=>r.json()).then(setAnalysis).catch(()=>{});
   loadAnalysis();
   try{ws=new WebSocket(`${WS_BASE}/ws/market?symbol=${symbol}&timeframe=${tf}`);
    ws.onopen=()=>setConnected(true);ws.onclose=()=>setConnected(false);ws.onerror=()=>setConnected(false);
    ws.onmessage=(ev)=>{const d=JSON.parse(ev.data);setAnalysis(d.analysis);setDemo(d.demo);setCandles(old=>{const a=[...old];const c=d.candle;const last=a[a.length-1];if(last&&last.time===c.time)a[a.length-1]=c;else a.push(c);return a.slice(-250)});};
   }catch(e){setConnected(false)}
   return()=>{closed=true;ws?.close();setConnected(false)};
 },[symbol,tf]);
 const filtered=markets.filter(m=>(m.symbol+m.name+m.class).toLowerCase().includes(search.toLowerCase()));
 const signal=analysis?.signal||'WAIT',bull=analysis?.bullish??50,bear=analysis?.bearish??50;
 const price=analysis?.price??candles.at(-1)?.close;
 const statusColor=signal==='BUY'?'green':signal==='SELL'?'red':'amber';
 const levels=analysis?.entry!=null?[{price:analysis.entry,color:'#f2c14e',title:'ENTRY'},{price:analysis.stopLoss,color:'#f04458',title:'STOP' },...(analysis.targets||[]).map((p,i)=>({price:p,color:'#08b58b',title:`T${i+1}`}))]:[];
 useEffect(()=>{if(!candleSeries.current)return;priceLines.current.forEach(line=>{try{candleSeries.current.removePriceLine(line)}catch(e){}});priceLines.current=[];if(!analysis)return;levels.forEach(l=>{try{priceLines.current.push(candleSeries.current.createPriceLine({price:l.price,color:l.color,lineWidth:1,lineStyle:2,axisLabelVisible:true,title:l.title}))}catch(e){}})},[analysis]);
 return <div className="app">
  <aside className="sidebar"><div className="brand"><div className="brandIcon">AI</div><div><b>TRADE INTEL</b><small>MARKET TERMINAL</small></div></div>
   <div className="sideLabel">MARKETS</div><div className="search"><Search size={15}/><input placeholder="Search markets" value={search} onChange={e=>setSearch(e.target.value)}/></div>
   <div className="marketList">{filtered.map(m=><button key={m.symbol} className={`market ${symbol===m.symbol?'selected':''}`} onClick={()=>setSymbol(m.symbol)}><span className="coin">{m.symbol.slice(0,2)}</span><span className="marketText"><b>{m.symbol}</b><small>{m.name}</small></span><span className="marketType">{m.class}</span></button>)}</div>
   <div className="sideFoot"><span className="dot"></span> Signal engine ready</div>
  </aside>
  <main className="main">
   <header className="topbar"><div><div className="eyebrow">AI-POWERED MARKET INTELLIGENCE</div><h1>{symbol} <span className="muted">/ {markets.find(m=>m.symbol===symbol)?.name||symbol}</span></h1></div><div className="topRight"><span className={connected?'live':'offline'}>{connected?<Wifi size={15}/>:<WifiOff size={15}/>} {connected?'STREAM CONNECTED':'STREAM OFFLINE'}</span><span className="clock"><Clock3 size={14}/>{clock.toLocaleTimeString()}</span><button className="iconBtn"><Bell size={18}/></button><button className="iconBtn"><Settings2 size={18}/></button></div></header>
   <div className="notice">{demo?'DEMO DATA — simulated feed and sample signals. Connect a supported provider before using for decisions.':'LIVE PROVIDER DATA — verify feed status and timestamps before use.'}</div>
   <section className="chartPanel">
    <div className="chartHead"><div><b>{symbol}</b><span className="muted"> · Candlestick chart</span><div className="legend"><span className="gold">━ EMA 9</span><span className="purple">━ EMA 21</span><span className="teal">▮ Volume</span></div></div><div className="timeframes">{timeframes.map(t=><button key={t} onClick={()=>setTf(t)} className={tf===t?'active':''}>{t}</button>)}</div></div>
    <div ref={chartEl} className="chart"/>
    <div className="chartBottom"><span>Price: <b>{fmt(price)}</b></span><span>Timeframe: <b>{tf}</b></span><span>Overlays: EMA 9 / EMA 21 / Volume</span></div>
   </section>
   <section className="signalGrid">
    <div className="panel nextMove"><div className="panelTitle"><span><BrainCircuit size={17}/> AI NEXT MOVE</span><span className={`pill ${statusColor}`}>{signal}</span></div><div className={`signalWord ${statusColor}`}>{signal==='BUY'?'BULLISH':signal==='SELL'?'BEARISH':'WAIT FOR SETUP'}</div><p>{analysis?.reason||'Waiting for sufficient candle history and market feed.'}</p><div className="meterLabels"><span>BEARISH {bear}%</span><span>BULLISH {bull}%</span></div><div className="meter"><div style={{width:`${bull}%`}}/></div><div className="meterCaption">Directional model score · not probability of profit</div></div>
    <div className="panel levels"><div className="panelTitle">TRADE PLAN <span className="muted">MODEL OUTPUT</span></div><div className="levelGrid"><div><small>ENTRY</small><b>{fmt(analysis?.entry)}</b></div><div><small>STOP LOSS</small><b className="redText">{fmt(analysis?.stopLoss)}</b></div>{[0,1,2].map(i=><div key={i}><small>TARGET {i+1}</small><b className="greenText">{fmt(analysis?.targets?.[i])}</b></div>)}</div><div className="planFoot">{signal==='WAIT'?'No trade plan: wait for stronger confirmation.':'Illustrative levels from recent candle range and volatility.'}</div></div>
    <div className="panel indicators"><div className="panelTitle">TECHNICAL INDICATORS</div><div className="indicatorRows"><div><span>RSI (14)</span><b>{analysis?.indicators?.rsi??'—'}</b></div><div><span>EMA 9</span><b>{fmt(analysis?.indicators?.ema9)}</b></div><div><span>EMA 21</span><b>{fmt(analysis?.indicators?.ema21)}</b></div><div><span>Momentum</span><b>{analysis?.indicators?.momentum??'—'}</b></div><div><span>Relative volume</span><b>{analysis?.indicators?.volumeRatio??'—'}x</b></div></div></div>
   </section>
   <section className="panel newsPanel"><div className="panelTitle"><span><Newspaper size={17}/> ONLINE NEWS INTELLIGENCE</span><span className="muted">Provider integration required for live headlines</span></div><div className="newsList">{news.map((n,i)=><article className="newsItem" key={i}><div className="newsMeta">{n.source} · {n.sentiment} {n.demo&&<span className="sample">SAMPLE</span>}</div><b>{n.title}</b><p>{n.summary}</p></article>)}</div></section>
   <footer>AI Trading Terminal V1 <span>Analysis assistance only · No broker orders are placed · Validate all signals independently</span></footer>
  </main>
 </div>
}
export default App;
