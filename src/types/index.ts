export interface Particle {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
}

export interface Crystal {
  id: number;
  x: number;
  y: number;
  size: number;
  maxSize: number;
  growthRate: number;
  connectedParticles: number[];
}

export interface BacteriaCell {
  id: number;
  x: number;
  y: number;
  vy: number;
  size: number;
  active: boolean;
}

export interface Snapshot {
  id: number;
  name: string;
  ureaConcentration: number;
  bacteriaDensity: number;
  cementationDegree: number;
  permeabilityRatio: number;
  calciumCarbonateMass: number;
  pH: number;
  simulationTime: number;
  createdAt: string;
  particleData?: string;
}

export interface BiochemicalParams {
  urease_activity: { value: number; description: string; unit: string };
  calcium_conversion_rate: { value: number; description: string; unit: string };
  max_cementation_degree: { value: number; description: string; unit: string };
  initial_permeability: { value: number; description: string; unit: string };
  crystal_growth_rate: { value: number; description: string; unit: string };
  urea_molecular_weight: { value: number; description: string; unit: string };
  caco3_molecular_weight: { value: number; description: string; unit: string };
  precipitation_rate_constant?: { value: number; description: string; unit: string };
}

export interface SimulationState {
  isRunning: boolean;
  isPaused: boolean;
  time: number;
  ureaConcentration: number;
  bacteriaDensity: number;
  cementationDegree: number;
  permeabilityRatio: number;
  calciumCarbonateMass: number;
  pH: number;
  dissolvedCarbonate: number;
  dissolvedCalcium: number;
  precipitationMode: PrecipitationMode;
  supersaturation: number;
  nucleationProgress: number;
  crystalGrowthRate: number;
  lastNucleationTime: number;
  particles: Particle[];
  crystals: Crystal[];
  bacteriaCells: BacteriaCell[];
  permeabilityHistory: { time: number; value: number }[];
  phHistory: { time: number; value: number }[];
  modeHistory: { time: number; mode: PrecipitationMode }[];
}

export type PrecipitationMode = 'nucleation' | 'growth' | 'equilibrium';

export type SimulationAction =
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'RESET' }
  | { type: 'SET_UREA_CONCENTRATION'; payload: number }
  | { type: 'SET_BACTERIA_DENSITY'; payload: number }
  | { type: 'UPDATE_SIMULATION'; payload: Partial<SimulationState> }
  | { type: 'LOAD_SNAPSHOT'; payload: Partial<SimulationState> };
