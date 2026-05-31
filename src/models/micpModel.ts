import type { UreaseKineticsParams } from './ureaseKinetics';
import type { HydrolysisParams } from './ureaHydrolysis';
import type { PrecipitationParams, PrecipitationMode } from './caco3Precipitation';

import {
  defaultUreaseParams,
  calculateHydrolyzedUrea,
  getUreaseState,
} from './ureaseKinetics';

import {
  defaultHydrolysisParams,
  calculateHydrolysisReaction,
  getHydrolysisEfficiency,
} from './ureaHydrolysis';

import {
  defaultPrecipitationParams,
  calculatePrecipitationStep,
  getPrecipitationState,
  formatModeName,
  getModeColor,
} from './caco3Precipitation';

export interface MICPParams {
  urease: UreaseKineticsParams;
  hydrolysis: HydrolysisParams;
  precipitation: PrecipitationParams;
  maxCementationDegree: number;
  initialPermeability: number;
}

export const defaultMICPParams: MICPParams = {
  urease: defaultUreaseParams,
  hydrolysis: defaultHydrolysisParams,
  precipitation: defaultPrecipitationParams,
  maxCementationDegree: 95,
  initialPermeability: 1e-6,
};

export interface MICPState {
  ureaConcentration: number;
  initialUrea: number;
  bacteriaDensity: number;
  calciumCarbonateMass: number;
  cementationDegree: number;
  permeabilityRatio: number;
  pH: number;
  dissolvedCarbonate: number;
  dissolvedCalcium: number;
  elapsedTime: number;
  lastNucleationTime: number;
  precipitationMode: PrecipitationMode;
  supersaturation: number;
  nucleationProgress: number;
  crystalGrowthRate: number;
}

export const createInitialMICPState = (
  ureaConcentration: number,
  bacteriaDensity: number,
  initialPH: number = 7.5
): MICPState => ({
  ureaConcentration,
  initialUrea: ureaConcentration,
  bacteriaDensity,
  calciumCarbonateMass: 0,
  cementationDegree: 0,
  permeabilityRatio: 1,
  pH: initialPH,
  dissolvedCarbonate: 0,
  dissolvedCalcium: 0.1,
  elapsedTime: 0,
  lastNucleationTime: 0,
  precipitationMode: 'equilibrium',
  supersaturation: 1,
  nucleationProgress: 0,
  crystalGrowthRate: 0,
});

export const calculateCementationDegree = (
  caco3Mass: number,
  maxCaco3Mass: number = 10,
  maxCementationDegree: number = 95
): number => {
  const ratio = Math.min(caco3Mass / maxCaco3Mass, 1);
  return ratio * maxCementationDegree;
};

export const calculatePermeabilityRatio = (
  cementationDegree: number,
  maxCementationDegree: number = 95
): number => {
  const normalizedCementation = cementationDegree / maxCementationDegree;
  const kozenyCarmanFactor =
    Math.pow(1 - normalizedCementation, 3) / Math.pow(1 + normalizedCementation, 2);
  return Math.max(kozenyCarmanFactor, 0.01);
};

export interface MICPStepResult {
  state: MICPState;
  hydrolysisRate: number;
  precipitatedMass: number;
  precipitationMode: PrecipitationMode;
  supersaturation: number;
  ureaseActivity: number;
}

export const runMICPStep = (
  currentState: MICPState,
  dt: number,
  params: MICPParams = defaultMICPParams
): MICPStepResult => {
  const ureaseState = getUreaseState(
    currentState.ureaConcentration,
    currentState.bacteriaDensity,
    currentState.pH,
    params.urease
  );

  const hydrolyzedUrea = calculateHydrolyzedUrea(
    currentState.ureaConcentration,
    currentState.bacteriaDensity,
    currentState.pH,
    dt,
    params.urease
  );

  const hydrolysisResult = calculateHydrolysisReaction(
    currentState.ureaConcentration,
    currentState.pH,
    ureaseState.actualRate,
    dt,
    params.hydrolysis
  );

  const efficiency = getHydrolysisEfficiency(hydrolysisResult.newPH, params.hydrolysis);
  const carbonateProduced = hydrolyzedUrea * efficiency;

  const newDissolvedCarbonate = currentState.dissolvedCarbonate + carbonateProduced * 0.1;

  const precipitationResult = calculatePrecipitationStep(
    {
      hydrolyzedUrea,
      existingCaco3: currentState.calciumCarbonateMass,
      dissolvedCarbonate: newDissolvedCarbonate,
      dissolvedCalcium: currentState.dissolvedCalcium,
      elapsedTime: currentState.elapsedTime + dt,
      lastNucleationTime: currentState.lastNucleationTime,
    },
    dt,
    params.precipitation
  );

  const newCaco3Mass = currentState.calciumCarbonateMass + precipitationResult.precipitatedMass;

  const newCementationDegree = calculateCementationDegree(
    newCaco3Mass,
    10,
    params.maxCementationDegree
  );

  const newPermeabilityRatio = calculatePermeabilityRatio(
    newCementationDegree,
    params.maxCementationDegree
  );

  let newLastNucleationTime = currentState.lastNucleationTime;
  if (
    precipitationResult.mode === 'nucleation' &&
    currentState.precipitationMode !== 'nucleation'
  ) {
    newLastNucleationTime = currentState.elapsedTime + dt;
  }

  const newState: MICPState = {
    ...currentState,
    ureaConcentration: hydrolysisResult.newUrea,
    pH: hydrolysisResult.newPH,
    dissolvedCarbonate: Math.max(0, newDissolvedCarbonate - precipitationResult.precipitatedMass * 0.1),
    calciumCarbonateMass: newCaco3Mass,
    cementationDegree: newCementationDegree,
    permeabilityRatio: newPermeabilityRatio,
    elapsedTime: currentState.elapsedTime + dt,
    lastNucleationTime: newLastNucleationTime,
    precipitationMode: precipitationResult.mode,
    supersaturation: precipitationResult.supersaturation,
    nucleationProgress: precipitationResult.nucleationProgress,
    crystalGrowthRate: precipitationResult.crystalGrowthRate,
  };

  return {
    state: newState,
    hydrolysisRate: ureaseState.actualRate,
    precipitatedMass: precipitationResult.precipitatedMass,
    precipitationMode: precipitationResult.mode,
    supersaturation: precipitationResult.supersaturation,
    ureaseActivity: ureaseState.currentActivity,
  };
};

export { formatModeName, getModeColor };

export interface MICPSummary {
  totalPrecipitated: number;
  finalCementation: number;
  finalPermeability: number;
  finalPH: number;
  averageSupersaturation: number;
  dominantMode: PrecipitationMode;
  timeToNucleation: number;
  timeToGrowth: number;
}

export const runFullSimulation = (
  initialUrea: number,
  bacteriaDensity: number,
  initialPH: number,
  totalTime: number,
  dt: number = 1,
  params: MICPParams = defaultMICPParams
): MICPSummary => {
  let state = createInitialMICPState(initialUrea, bacteriaDensity, initialPH);
  let totalSupersaturation = 0;
  let stepCount = 0;
  let timeToNucleation = -1;
  let timeToGrowth = -1;
  const modeCounts: Record<PrecipitationMode, number> = {
    nucleation: 0,
    growth: 0,
    equilibrium: 0,
  };

  for (let t = 0; t < totalTime; t += dt) {
    const result = runMICPStep(state, dt, params);
    state = result.state;

    totalSupersaturation += result.supersaturation;
    stepCount++;
    modeCounts[result.precipitationMode]++;

    if (timeToNucleation < 0 && result.precipitationMode === 'nucleation') {
      timeToNucleation = t;
    }
    if (timeToGrowth < 0 && result.precipitationMode === 'growth') {
      timeToGrowth = t;
    }
  }

  const dominantMode = (Object.keys(modeCounts) as PrecipitationMode[]).reduce((a, b) =>
    modeCounts[a] > modeCounts[b] ? a : b
  );

  return {
    totalPrecipitated: state.calciumCarbonateMass,
    finalCementation: state.cementationDegree,
    finalPermeability: state.permeabilityRatio,
    finalPH: state.pH,
    averageSupersaturation: totalSupersaturation / Math.max(stepCount, 1),
    dominantMode,
    timeToNucleation,
    timeToGrowth,
  };
};
