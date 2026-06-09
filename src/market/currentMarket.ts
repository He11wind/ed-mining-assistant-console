import type { CommanderState, MarketState } from '../commander/types.js';

export function isMarketAtCurrentDock(
  state: Pick<CommanderState, 'docked' | 'currentStation' | 'currentSystem' | 'marketId'>,
  market: Pick<MarketState, 'marketId' | 'stationName' | 'starSystem'>
): boolean {
  if (!state.docked) return false;

  if (state.marketId !== null && market.marketId !== null) {
    return state.marketId === market.marketId;
  }

  return sameLocationName(state.currentStation, market.stationName)
    && sameLocationName(state.currentSystem, market.starSystem);
}

function sameLocationName(left: string | null, right: string | null): boolean {
  if (!left || !right) return false;
  return normalizeLocationName(left) === normalizeLocationName(right);
}

function normalizeLocationName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}
