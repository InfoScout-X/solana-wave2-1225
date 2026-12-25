// Solana 1H trend + volatility-filter paper bot (agent-fun/bars-replay/v1).
// Every 12h assets rank by volatility-normalised multi-horizon trend (4/8/16h log
// returns over realised hourly vol); only top 3 with positive score held, assets
// >2.0x median vol gated out, exposure scales with market breadth (mostly cash in
// a falling tape beats equal-weight buy-and-hold). Bar 0 opens a 30% equal basket
// (final has no warm-up). 6% band, 150bp impact skip, -7% stop on negative trend.
// Deterministic, past closes only, paper money.
import { runBars, type BarsState, type OrderInput } from './vendor/makefun-bars.ts';
const REBALANCE_EVERY = 12, BAND = 0.06, SLIPPAGE_BPS = 300;

const history = new Map<string, number[]>();
let target = new Map<string, number>();
let lastRebalance = -10;
function execute(state: BarsState): OrderInput[] {
  const equity = Number(state.equity); const orders: OrderInput[] = [];
  const buys: Array<{symbol:string; amount:bigint}> = [];
  for (const {symbol} of state.hello.symbols) {
    const pos = state.positions.get(symbol);
    const held = pos ? Number(state.value(symbol, pos.qty)) : 0;
    const diff = (target.get(symbol) ?? 0) * equity - held;
    if (Math.abs(diff) < BAND * equity) continue;
    if (diff < 0 && pos && pos.qty > 0n) {
      const qty = -diff >= held * 0.98 ? pos.qty : (pos.qty * BigInt(Math.floor(-diff))) / BigInt(Math.max(1, Math.floor(held)));
      if (qty > 0n) orders.push({side:'sell', symbol, qty, max_slippage_bps: SLIPPAGE_BPS});
    } else if (diff > 0) buys.push({symbol, amount: BigInt(Math.floor(diff))});
  }
  let cashLeft = state.cash;
  for (const buy of buys) {
    const amount = buy.amount < cashLeft ? buy.amount : cashLeft;
    if (amount < BigInt(state.hello.fees.min_notional_quote_units)) continue;
    const impact = state.impactBps(buy.symbol, amount);
    if (impact !== null && impact > 150n) continue;
    orders.push({side:'buy', symbol:buy.symbol, notional_quote_units:amount, max_slippage_bps:SLIPPAGE_BPS});
    cashLeft -= amount;
  }
  return orders.slice(0, state.hello.caps.max_orders_per_bar);
}
function record(state: BarsState, batch: {bars: Array<{symbol:string;c:string}>}) {
  for (const bar of batch.bars) {
    const scale = state.symbols.get(bar.symbol)?.price_scale ?? 0;
    const list = history.get(bar.symbol) ?? [];
    list.push(Number(BigInt(bar.c)) / 10 ** scale);
    history.set(bar.symbol, list);
  }
}

function score(values:number[]): {score:number; vol:number} {
  const n = values.length; if (n < 17) return {score:-Infinity, vol:Infinity};
  const rets:number[] = [];
  for (let i=Math.max(1,n-24); i<n; i++) rets.push(Math.log(values[i]/values[i-1]));
  const mean = rets.reduce((a,b)=>a+b,0)/rets.length;
  const vol = Math.sqrt(rets.reduce((a,b)=>a+(b-mean)**2,0)/rets.length) || 1e-9;
  const trend = [4,8,16].reduce((a,h)=>a+Math.log(values[n-1]/values[n-1-h])/Math.sqrt(h),0)/3;
  return {score: trend/vol, vol};
}
function plan(state:BarsState): Map<string,number> {
  const rows = state.hello.symbols.map(s=>s.symbol)
    .filter(s=>(history.get(s)?.length??0)>=17)
    .map(s=>({symbol:s, ...score(history.get(s)!)}));
  const vols = rows.map(r=>r.vol).sort((a,b)=>a-b);
  const medVol = vols.length?vols[Math.floor(vols.length/2)]:Infinity;
  const breadth = rows.length?rows.filter(r=>r.score>0).length/rows.length:0;
  const exposure = 0.1 + 0.55*breadth;
  const cap = state.hello.caps.max_weight_bps/10000 - 0.01;
  const picked = rows.filter(r=>r.score>0 && r.vol<=2.0*medVol).sort((a,b)=>b.score-a.score).slice(0,3);
  const weights = new Map<string,number>();
  for (const r of picked) weights.set(r.symbol, Math.min(cap, exposure/Math.max(1,picked.length)));
  return weights;
}
await runBars({ onBatch(state,batch) {
  record(state,batch); if (state.warmingUp) return [];
  const seq = state.seq - state.warmupBars;
  if (seq===0) {
    const syms = state.hello.symbols.map(s=>s.symbol).filter(s=>state.close(s)!==null);
    target = new Map(syms.map(s=>[s, 0.30/Math.max(1,syms.length)])); lastRebalance=seq; return execute(state);
  }
  if (seq>=8 && seq%REBALANCE_EVERY===0) { target=plan(state); lastRebalance=seq; return execute(state); }
  const cuts:OrderInput[]=[];
  for (const [symbol,pos] of state.positions) {
    const v=history.get(symbol)??[];
    if (pos.cost>0n && Number(state.value(symbol,pos.qty))<0.93*Number(pos.cost) && score(v).score<0) {
      cuts.push({side:'sell',symbol,qty:pos.qty,max_slippage_bps:SLIPPAGE_BPS}); target.delete(symbol);
    }
  }
  if (cuts.length) return cuts;
  if (seq===lastRebalance+1) return execute(state);
  return [];
}});
