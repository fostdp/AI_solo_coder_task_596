export interface UreaseKineticsParams {
  ureaseActivity: number;
  michaelisConstant: number;
  optimalPH: number;
  sigmaPH: number;
  inhibitionThresholdPH: number;
  inhibitionCoefficient: number;
}

export const defaultUreaseParams: UreaseKineticsParams = {
  ureaseActivity: 1.0,
  michaelisConstant: 5.0,
  optimalPH: 8.0,
  sigmaPH: 1.0,
  inhibitionThresholdPH: 9.5,
  inhibitionCoefficient: 5.0,
};

export const calculatePhInhibitionFactor = (
  pH: number,
  params: UreaseKineticsParams = defaultUreaseParams
): number => {
  const { optimalPH, sigmaPH, inhibitionThresholdPH, inhibitionCoefficient } = params;

  if (pH > inhibitionThresholdPH) {
    const excessPH = pH - inhibitionThresholdPH;
    return Math.exp(-inhibitionCoefficient * excessPH * excessPH);
  }

  const gaussian = Math.exp(-Math.pow(pH - optimalPH, 2) / (2 * sigmaPH * sigmaPH));
  return gaussian;
};

export const calculateMaxReactionRate = (
  bacteriaDensity: number,
  params: UreaseKineticsParams = defaultUreaseParams
): number => {
  return params.ureaseActivity * bacteriaDensity * 1e-6;
};

export const calculateUreaHydrolysisRate = (
  ureaConcentration: number,
  bacteriaDensity: number,
  pH: number,
  params: UreaseKineticsParams = defaultUreaseParams
): number => {
  const phFactor = calculatePhInhibitionFactor(pH, params);
  const adjustedActivity = params.ureaseActivity * phFactor;
  const maxRate = adjustedActivity * bacteriaDensity * 1e-6;
  const { michaelisConstant } = params;
  const rate = maxRate * (ureaConcentration / (michaelisConstant + ureaConcentration));
  return rate;
};

export const calculateHydrolyzedUrea = (
  ureaConcentration: number,
  bacteriaDensity: number,
  pH: number,
  dt: number,
  params: UreaseKineticsParams = defaultUreaseParams
): number => {
  const rate = calculateUreaHydrolysisRate(ureaConcentration, bacteriaDensity, pH, params);
  return rate * dt;
};

export interface UreaseState {
  currentActivity: number;
  phFactor: number;
  maxRate: number;
  actualRate: number;
}

export const getUreaseState = (
  ureaConcentration: number,
  bacteriaDensity: number,
  pH: number,
  params: UreaseKineticsParams = defaultUreaseParams
): UreaseState => {
  const phFactor = calculatePhInhibitionFactor(pH, params);
  const currentActivity = params.ureaseActivity * phFactor;
  const maxRate = calculateMaxReactionRate(bacteriaDensity, params) * phFactor;
  const actualRate = calculateUreaHydrolysisRate(ureaConcentration, bacteriaDensity, pH, params);

  return {
    currentActivity,
    phFactor,
    maxRate,
    actualRate,
  };
};
