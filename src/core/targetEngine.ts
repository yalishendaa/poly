import type { OutcomeState } from './state.js';

const COOLDOWN_MS = parseInt(process.env.COOLDOWN_MS || '200', 10);
const HYSTERESIS_TICKS = parseInt(process.env.HYSTERESIS_TICKS || '2', 10);

export function calcTargetPrice(state: OutcomeState): number {
  const raw = state.mid - 2 * state.spread;
  const capped = Math.max(raw, 0);
  const tick = state.tickSize || 0.01;
  const ticks = Math.floor(capped / tick);
  const snapped = ticks * tick;
  return Number(snapped.toFixed(6));
}

export function shouldMoveOrder(currentPrice: number | undefined, newPrice: number, tick: number, lastMoveTime: number): boolean {
  if (currentPrice == null) return true;
  const diffTicks = Math.abs(newPrice - currentPrice) / (tick || 0.01);
  if (diffTicks < HYSTERESIS_TICKS) return false;
  const now = Date.now();
  if (now - lastMoveTime < COOLDOWN_MS) return false;
  return true;
}
