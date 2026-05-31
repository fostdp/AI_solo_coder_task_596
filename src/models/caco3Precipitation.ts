export type PrecipitationMode = 'nucleation' | 'growth' | 'equilibrium';

export interface PrecipitationParams {
  calciumConversionRate: number;
  caco3MolecularWeight: number;
  ureaMolecularWeight: number;
  solubility: number;
  nucleationThreshold: number;
  growthThreshold: number;
  nucleationWaitTime: number;
  maxGrowthRate: number;
  precipitationRateConstant: number;
}

export const defaultPrecipitationParams: PrecipitationParams = {
  calciumConversionRate: 0.85,
  caco3MolecularWeight: 100.09,
  ureaMolecularWeight: 60.06,
  solubility: 0.013,
  nucleationThreshold: 2.0,
  growthThreshold: 5.0,
  nucleationWaitTime: 5.0,
  maxGrowthRate: 0.5,
  precipitationRateConstant: 0.5,
};

export interface CrystalNucleus {
  id: number;
  x: number;
  y: number;
  size: number;
  createdAt: number;
  growthRate: number;
  maxSize: number;
}

export interface PrecipitationState {
  supersaturation: number;
  mode: PrecipitationMode;
  nucleationProgress: number;
  nucleiCount: number;
  crystalGrowthRate: number;
  precipitatedMass: number;
  theoreticalMax: number;
}

export const calculateSupersaturation = (
  dissolvedCarbonate: number,
  dissolvedCalcium: number,
  params: PrecipitationParams = defaultPrecipitationParams
): number => {
  const ionProduct = dissolvedCarbonate * dissolvedCalcium;
  const solubilityProduct = params.solubility * params.solubility;
  return Math.max(1.0, ionProduct / solubilityProduct);
};

export const determinePrecipitationMode = (
  supersaturation: number,
  params: PrecipitationParams = defaultPrecipitationParams
): PrecipitationMode => {
  if (supersaturation >= params.growthThreshold) {
    return 'growth';
  }
  if (supersaturation >= params.nucleationThreshold) {
    return 'nucleation';
  }
  return 'equilibrium';
};

export const calculateNucleationRate = (
  supersaturation: number,
  params: PrecipitationParams = defaultPrecipitationParams
): number => {
  if (supersaturation < params.nucleationThreshold) return 0;
  const excessS = supersaturation - params.nucleationThreshold;
  const nucleationRate = 1.0 - Math.exp(-excessS * 2.0);
  return Math.min(nucleationRate, 1.0);
};

export const calculateCrystalGrowthRate = (
  supersaturation: number,
  params: PrecipitationParams = defaultPrecipitationParams
): number => {
  const mode = determinePrecipitationMode(supersaturation, params);

  if (mode === 'equilibrium') return 0;

  if (mode === 'nucleation') {
    return params.maxGrowthRate * 0.1;
  }

  const excessS = supersaturation - params.growthThreshold;
  const growthFactor = 1.0 - Math.exp(-excessS * 0.5);
  return Math.min(params.maxGrowthRate * growthFactor, params.maxGrowthRate);
};

export const calculateTheoreticalPrecipitation = (
  hydrolyzedUrea: number,
  params: PrecipitationParams = defaultPrecipitationParams
): number => {
  const { calciumConversionRate, caco3MolecularWeight, ureaMolecularWeight } = params;
  return (
    hydrolyzedUrea * calciumConversionRate * (caco3MolecularWeight / ureaMolecularWeight)
  );
};

export interface PrecipitationResult {
  precipitatedMass: number;
  supersaturation: number;
  mode: PrecipitationMode;
  nucleationProgress: number;
  crystalGrowthRate: number;
  effectiveRate: number;
}

export const calculatePrecipitationStep = (
  currentState: {
    hydrolyzedUrea: number;
    existingCaco3: number;
    dissolvedCarbonate: number;
    dissolvedCalcium: number;
    elapsedTime: number;
    lastNucleationTime: number;
  },
  dt: number,
  params: PrecipitationParams = defaultPrecipitationParams
): PrecipitationResult => {
  const supersaturation = calculateSupersaturation(
    currentState.dissolvedCarbonate,
    currentState.dissolvedCalcium,
    params
  );

  const mode = determinePrecipitationMode(supersaturation, params);

  let nucleationProgress = 0;
  if (mode === 'nucleation' || mode === 'growth') {
    if (currentState.lastNucleationTime > 0) {
      const timeSinceNucleation = currentState.elapsedTime - currentState.lastNucleationTime;
      nucleationProgress = Math.min(timeSinceNucleation / params.nucleationWaitTime, 1.0);
    } else if (mode === 'growth') {
      nucleationProgress = 1.0;
    }
  }

  const crystalGrowthRate = calculateCrystalGrowthRate(supersaturation, params);

  const theoreticalMax = calculateTheoreticalPrecipitation(currentState.hydrolyzedUrea, params);

  let effectiveRate = params.precipitationRateConstant;

  if (mode === 'nucleation') {
    effectiveRate *= 0.2 * Math.max(nucleationProgress, 0.1);
  } else if (mode === 'growth') {
    effectiveRate *= 1.0;
  } else {
    effectiveRate *= 0.05;
  }

  effectiveRate = Math.min(effectiveRate, crystalGrowthRate);

  const precipitatedMass = theoreticalMax * effectiveRate * dt;

  return {
    precipitatedMass,
    supersaturation,
    mode,
    nucleationProgress,
    crystalGrowthRate,
    effectiveRate,
  };
};

export const getPrecipitationState = (
  dissolvedCarbonate: number,
  dissolvedCalcium: number,
  existingCaco3: number,
  elapsedTime: number,
  lastNucleationTime: number,
  params: PrecipitationParams = defaultPrecipitationParams
): PrecipitationState => {
  const supersaturation = calculateSupersaturation(dissolvedCarbonate, dissolvedCalcium, params);
  const mode = determinePrecipitationMode(supersaturation, params);
  const crystalGrowthRate = calculateCrystalGrowthRate(supersaturation, params);

  let nucleationProgress = 0;
  if (mode === 'nucleation') {
    const timeSinceNucleation = elapsedTime - lastNucleationTime;
    nucleationProgress = Math.min(timeSinceNucleation / params.nucleationWaitTime, 1.0);
  }

  return {
    supersaturation,
    mode,
    nucleationProgress,
    nucleiCount: mode === 'nucleation' ? Math.floor(nucleationProgress * 50) : 50,
    crystalGrowthRate,
    precipitatedMass: existingCaco3,
    theoreticalMax: existingCaco3 * 1.5,
  };
};

export const formatModeName = (mode: PrecipitationMode): string => {
  const names: Record<PrecipitationMode, string> = {
    nucleation: '成核期',
    growth: '晶体生长期',
    equilibrium: '平衡期',
  };
  return names[mode];
};

export const getModeColor = (mode: PrecipitationMode): string => {
  const colors: Record<PrecipitationMode, string> = {
    nucleation: '#f59e0b',
    growth: '#22c55e',
    equilibrium: '#6b7280',
  };
  return colors[mode];
};
