export interface HydrolysisParams {
  bufferCapacity: number;
  maxPH: number;
  ureaMolecularWeight: number;
  protonsPerUrea: number;
}

export const defaultHydrolysisParams: HydrolysisParams = {
  bufferCapacity: 0.1,
  maxPH: 12.0,
  ureaMolecularWeight: 60.06,
  protonsPerUrea: 2,
};

export interface HydrolysisState {
  ureaConcentration: number;
  pH: number;
  hydrolyzedMass: number;
  hydrolysisRate: number;
}

export const calculatePHChange = (
  hydrolyzedUrea: number,
  currentPH: number,
  params: HydrolysisParams = defaultHydrolysisParams
): number => {
  const { bufferCapacity, maxPH } = params;
  const phIncrease = (hydrolyzedUrea * 0.5) / bufferCapacity;
  return Math.min(currentPH + phIncrease, maxPH);
};

export const calculateHydrolysisReaction = (
  currentUrea: number,
  currentPH: number,
  hydrolysisRate: number,
  dt: number,
  params: HydrolysisParams = defaultHydrolysisParams
): {
  newUrea: number;
  newPH: number;
  hydrolyzedAmount: number;
} => {
  const hydrolyzedAmount = Math.min(hydrolysisRate * dt, currentUrea);
  const newUrea = currentUrea - hydrolyzedAmount;
  const newPH = calculatePHChange(hydrolyzedAmount, currentPH, params);

  return {
    newUrea,
    newPH,
    hydrolyzedAmount,
  };
};

export const calculateCarbonateProduction = (
  hydrolyzedUrea: number,
  efficiency: number = 1.0
): number => {
  return hydrolyzedUrea * efficiency;
};

export const getHydrolysisEfficiency = (
  pH: number,
  params: HydrolysisParams = defaultHydrolysisParams
): number => {
  if (pH < 6.0) return 0.1;
  if (pH > 11.0) return 0.3;
  if (pH >= 6.0 && pH < 7.0) return 0.5 + (pH - 6.0) * 0.3;
  if (pH >= 7.0 && pH < 8.5) return 0.8 + (pH - 7.0) * 0.133;
  if (pH >= 8.5 && pH <= 9.5) return 1.0;
  return 0.7;
};

export interface UreaState {
  remaining: number;
  consumed: number;
  totalHydrolyzed: number;
  ph: number;
  reactionRate: number;
  efficiency: number;
}

export const getUreaState = (
  initialUrea: number,
  currentUrea: number,
  currentPH: number,
  hydrolysisRate: number,
  params: HydrolysisParams = defaultHydrolysisParams
): UreaState => {
  const consumed = initialUrea - currentUrea;
  const efficiency = getHydrolysisEfficiency(currentPH, params);

  return {
    remaining: currentUrea,
    consumed,
    totalHydrolyzed: consumed * efficiency,
    ph: currentPH,
    reactionRate: hydrolysisRate,
    efficiency,
  };
};
