import type { BiochemicalParams } from '../types';

export const calculatePhInhibitionFactor = (pH: number): number => {
  const optimalPH = 8.0;
  const sigma = 1.5;
  const inhibitionThreshold = 9.5;
  
  if (pH > inhibitionThreshold) {
    const excessPH = pH - inhibitionThreshold;
    return Math.exp(-5.0 * excessPH * excessPH);
  }
  
  const gaussian = Math.exp(-Math.pow(pH - optimalPH, 2) / (2 * sigma * sigma));
  return gaussian;
};

export const calculateUreaHydrolysis = (
  ureaConcentration: number,
  bacteriaDensity: number,
  ureaseActivity: number,
  pH: number,
  dt: number
): number => {
  const michaelisConstant = 5.0;
  const phFactor = calculatePhInhibitionFactor(pH);
  const adjustedActivity = ureaseActivity * phFactor;
  const maxRate = adjustedActivity * bacteriaDensity * 1e-6;
  const rate = maxRate * (ureaConcentration / (michaelisConstant + ureaConcentration));
  return rate * dt;
};

export const calculatePHChange = (
  hydrolyzedUrea: number,
  initialPH: number,
  bufferCapacity: number = 0.1
): number => {
  const phIncrease = (hydrolyzedUrea * 0.5) / bufferCapacity;
  return Math.min(initialPH + phIncrease, 12.0);
};

export const calculateCaCO3Precipitation = (
  hydrolyzedUrea: number,
  calciumConversionRate: number,
  ureaMolecularWeight: number,
  caco3MolecularWeight: number,
  precipitationRateConstant: number = 0.3
): number => {
  const theoreticalMax = hydrolyzedUrea * calciumConversionRate * (caco3MolecularWeight / ureaMolecularWeight);
  const actualPrecipitation = theoreticalMax * precipitationRateConstant;
  return actualPrecipitation;
};

export const calculateSupersaturation = (
  caco3Mass: number,
  solubility: number = 0.013
): number => {
  return Math.max(1, caco3Mass / solubility);
};

export const calculateCementationDegree = (
  caco3Mass: number,
  maxCaco3Mass: number,
  maxCementationDegree: number
): number => {
  const ratio = Math.min(caco3Mass / maxCaco3Mass, 1);
  return ratio * maxCementationDegree;
};

export const calculatePermeabilityRatio = (
  cementationDegree: number,
  maxCementationDegree: number
): number => {
  const normalizedCementation = cementationDegree / maxCementationDegree;
  const kozenyCarmanFactor = Math.pow(1 - normalizedCementation, 3) / Math.pow(1 + normalizedCementation, 2);
  return Math.max(kozenyCarmanFactor, 0.01);
};

export const runSimulationStep = (
  currentState: {
    ureaConcentration: number;
    bacteriaDensity: number;
    calciumCarbonateMass: number;
    cementationDegree: number;
    pH: number;
  },
  params: BiochemicalParams,
  dt: number
) => {
  const ureaseActivity = params.urease_activity?.value || 0.5;
  const calciumConversionRate = params.calcium_conversion_rate?.value || 0.85;
  const maxCementationDegree = params.max_cementation_degree?.value || 95;
  const ureaMolecularWeight = params.urea_molecular_weight?.value || 60.06;
  const caco3MolecularWeight = params.caco3_molecular_weight?.value || 100.09;
  const precipitationRateConstant = params.precipitation_rate_constant?.value || 0.3;

  const hydrolyzedUrea = calculateUreaHydrolysis(
    currentState.ureaConcentration,
    currentState.bacteriaDensity,
    ureaseActivity,
    currentState.pH,
    dt
  );

  const newUreaConcentration = Math.max(0, currentState.ureaConcentration - hydrolyzedUrea);

  const newPH = calculatePHChange(hydrolyzedUrea, currentState.pH);

  const newCaco3Mass = currentState.calciumCarbonateMass + 
    calculateCaCO3Precipitation(
      hydrolyzedUrea, 
      calciumConversionRate, 
      ureaMolecularWeight, 
      caco3MolecularWeight,
      precipitationRateConstant
    );

  const maxCaco3Mass = 10;
  const newCementationDegree = calculateCementationDegree(newCaco3Mass, maxCaco3Mass, maxCementationDegree);

  const newPermeabilityRatio = calculatePermeabilityRatio(newCementationDegree, maxCementationDegree);

  return {
    ureaConcentration: newUreaConcentration,
    calciumCarbonateMass: newCaco3Mass,
    cementationDegree: newCementationDegree,
    permeabilityRatio: newPermeabilityRatio,
    pH: newPH,
  };
};

export const generateParticles = (
  width: number,
  height: number,
  count: number
) => {
  const particles = [];
  const padding = 20;
  const colors = [
    '#d4a574', '#c9956c', '#deb887', '#d2b48c', '#c4a35a'
  ];

  for (let i = 0; i < count; i++) {
    const radius = 8 + Math.random() * 8;
    particles.push({
      id: i,
      x: padding + radius + Math.random() * (width - 2 * padding - 2 * radius),
      y: padding + radius + Math.random() * (height - 2 * padding - 2 * radius),
      radius,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  return particles;
};

export const findNeighbors = (
  particle: { x: number; y: number; radius: number },
  particles: { x: number; y: number; radius: number }[],
  maxDistance: number
) => {
  return particles.filter((p) => {
    if (p === particle) return false;
    const dx = p.x - particle.x;
    const dy = p.y - particle.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance <= maxDistance;
  });
};
