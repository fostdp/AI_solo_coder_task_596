import { create } from 'zustand';
import type { SimulationState, Particle, Crystal, BacteriaCell, BiochemicalParams, PrecipitationMode } from '../types';
import { generateParticles } from '../utils/simulationModel';
import { createInitialMICPState, runMICPStep, defaultMICPParams, formatModeName, getModeColor } from '../models/micpModel';

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;
const PARTICLE_COUNT = 80;

const defaultParams: BiochemicalParams = {
  urease_activity: { value: 0.5, description: '脲酶活性', unit: 'mM urea/min' },
  calcium_conversion_rate: { value: 0.85, description: '钙离子转化率', unit: '' },
  max_cementation_degree: { value: 95, description: '最大胶结程度', unit: '%' },
  initial_permeability: { value: 1e-6, description: '初始渗透率', unit: 'm/s' },
  crystal_growth_rate: { value: 0.02, description: '晶体生长速率', unit: 'px/s' },
  urea_molecular_weight: { value: 60.06, description: '尿素分子量', unit: 'g/mol' },
  caco3_molecular_weight: { value: 100.09, description: '碳酸钙分子量', unit: 'g/mol' },
  precipitation_rate_constant: { value: 0.3, description: '沉淀速率常数', unit: '' },
};

interface SimulationStore extends SimulationState {
  params: BiochemicalParams;
  animationId: number | null;
  lastTime: number;
  micpModelParams: typeof defaultMICPParams;
  
  setParams: (params: BiochemicalParams) => void;
  setUreaConcentration: (value: number) => void;
  setBacteriaDensity: (value: number) => void;
  setPH: (value: number) => void;
  setMICPParams: (params: Partial<typeof defaultMICPParams>) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  setAnimationId: (id: number | null) => void;
  updateSimulation: (updates: Partial<SimulationState>) => void;
  loadSnapshot: (snapshot: Partial<SimulationState>) => void;
  step: (deltaTime: number) => void;
  getModeName: (mode: PrecipitationMode) => string;
  getModeDisplayColor: (mode: PrecipitationMode) => string;
}

export const useSimulationStore = create<SimulationStore>((set, get) => {
  const initialParticles = generateParticles(CANVAS_WIDTH, CANVAS_HEIGHT, PARTICLE_COUNT);
  
  return {
    isRunning: false,
    isPaused: false,
    time: 0,
    ureaConcentration: 0.5,
    bacteriaDensity: 1e8,
    cementationDegree: 0,
    permeabilityRatio: 1,
    calciumCarbonateMass: 0,
    pH: 7.5,
    dissolvedCarbonate: 0,
    dissolvedCalcium: 0.1,
    precipitationMode: 'equilibrium',
    supersaturation: 1,
    nucleationProgress: 0,
    crystalGrowthRate: 0,
    lastNucleationTime: 0,
    particles: initialParticles,
    crystals: [],
    bacteriaCells: [],
    permeabilityHistory: [{ time: 0, value: 1 }],
    phHistory: [{ time: 0, value: 7.5 }],
    modeHistory: [{ time: 0, mode: 'equilibrium' as PrecipitationMode }],
    params: defaultParams,
    animationId: null,
    lastTime: 0,
    micpModelParams: defaultMICPParams,

    setParams: (params) => set({ params }),

    setUreaConcentration: (value) => set({ ureaConcentration: value }),

    setBacteriaDensity: (value) => set({ bacteriaDensity: value }),

    setPH: (value) => set({ pH: value }),

    setMICPParams: (params) => set((state) => ({
      micpModelParams: { ...state.micpModelParams, ...params }
    })),

    start: () => {
      const state = get();
      if (state.animationId !== null) return;
      
      const bacteriaCells: BacteriaCell[] = [];
      const bacteriaCount = Math.floor(state.bacteriaDensity / 1e6);
      for (let i = 0; i < Math.min(bacteriaCount, 50); i++) {
        bacteriaCells.push({
          id: i,
          x: 50 + Math.random() * (CANVAS_WIDTH - 100),
          y: 10,
          vy: 0.5 + Math.random() * 1,
          size: 3,
          active: true,
        });
      }

      const crystals: Crystal[] = [];
      state.particles.forEach((particle, i) => {
        state.particles.forEach((other, j) => {
          if (i < j) {
            const dx = other.x - particle.x;
            const dy = other.y - particle.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < 50) {
              crystals.push({
                id: crystals.length,
                x: (particle.x + other.x) / 2,
                y: (particle.y + other.y) / 2,
                size: 0,
                maxSize: distance / 2,
                growthRate: state.params.crystal_growth_rate?.value || 0.02,
                connectedParticles: [particle.id, other.id],
              });
            }
          }
        });
      });

      set({
        isRunning: true,
        isPaused: false,
        bacteriaCells,
        crystals,
        lastTime: performance.now(),
      });
    },

    pause: () => set({ isPaused: true }),

    resume: () => set({ isPaused: false, lastTime: performance.now() }),

    reset: () => {
      const state = get();
      if (state.animationId !== null) {
        cancelAnimationFrame(state.animationId);
      }
      const particles = generateParticles(CANVAS_WIDTH, CANVAS_HEIGHT, PARTICLE_COUNT);
      set({
        isRunning: false,
        isPaused: false,
        time: 0,
        cementationDegree: 0,
        permeabilityRatio: 1,
        calciumCarbonateMass: 0,
        pH: 7.5,
        dissolvedCarbonate: 0,
        dissolvedCalcium: 0.1,
        precipitationMode: 'equilibrium',
        supersaturation: 1,
        nucleationProgress: 0,
        crystalGrowthRate: 0,
        lastNucleationTime: 0,
        particles,
        crystals: [],
        bacteriaCells: [],
        permeabilityHistory: [{ time: 0, value: 1 }],
        phHistory: [{ time: 0, value: 7.5 }],
        modeHistory: [{ time: 0, mode: 'equilibrium' as PrecipitationMode }],
        animationId: null,
      });
    },

    setAnimationId: (id) => set({ animationId: id }),

    updateSimulation: (updates) => set(updates),

    loadSnapshot: (snapshot) => set(snapshot),

    step: (deltaTime) => {
      const state = get();
      if (!state.isRunning || state.isPaused) return;

      const dt = deltaTime / 1000;

      const micpState = {
        ureaConcentration: state.ureaConcentration,
        initialUrea: state.ureaConcentration,
        bacteriaDensity: state.bacteriaDensity,
        calciumCarbonateMass: state.calciumCarbonateMass,
        cementationDegree: state.cementationDegree,
        permeabilityRatio: state.permeabilityRatio,
        pH: state.pH,
        dissolvedCarbonate: state.dissolvedCarbonate,
        dissolvedCalcium: state.dissolvedCalcium,
        elapsedTime: state.time,
        lastNucleationTime: state.lastNucleationTime,
        precipitationMode: state.precipitationMode,
        supersaturation: state.supersaturation,
        nucleationProgress: state.nucleationProgress,
        crystalGrowthRate: state.crystalGrowthRate,
      };

      const result = runMICPStep(micpState, dt, state.micpModelParams);

      const updatedBacteria = state.bacteriaCells.map((cell) => {
        if (!cell.active) return cell;
        let newY = cell.y + cell.vy;
        if (newY > CANVAS_HEIGHT - 20) {
          newY = CANVAS_HEIGHT - 20;
        }
        return { ...cell, y: newY };
      });

      const modeGrowthFactor = result.precipitationMode === 'growth' ? 1.5 : 
                              result.precipitationMode === 'nucleation' ? 0.3 : 0;
      const supersaturationFactor = Math.min(result.supersaturation / 10, 2);
      const growthMultiplier = modeGrowthFactor * supersaturationFactor;
      
      const updatedCrystals = state.crystals.map((crystal) => ({
        ...crystal,
        size: Math.min(crystal.size + crystal.growthRate * dt * 60 * growthMultiplier, crystal.maxSize),
      }));

      const newTime = state.time + dt;
      
      const newPermeabilityHistory = [...state.permeabilityHistory, { time: newTime, value: result.state.permeabilityRatio }];
      if (newPermeabilityHistory.length > 100) {
        newPermeabilityHistory.shift();
      }

      const newPhHistory = [...state.phHistory, { time: newTime, value: result.state.pH }];
      if (newPhHistory.length > 100) {
        newPhHistory.shift();
      }

      const newModeHistory = [...state.modeHistory, { time: newTime, mode: result.state.precipitationMode }];
      if (newModeHistory.length > 100) {
        newModeHistory.shift();
      }

      set({
        time: newTime,
        ureaConcentration: result.state.ureaConcentration,
        calciumCarbonateMass: result.state.calciumCarbonateMass,
        cementationDegree: result.state.cementationDegree,
        permeabilityRatio: result.state.permeabilityRatio,
        pH: result.state.pH,
        dissolvedCarbonate: result.state.dissolvedCarbonate,
        dissolvedCalcium: result.state.dissolvedCalcium,
        precipitationMode: result.state.precipitationMode,
        supersaturation: result.state.supersaturation,
        nucleationProgress: result.state.nucleationProgress,
        crystalGrowthRate: result.state.crystalGrowthRate,
        lastNucleationTime: result.state.lastNucleationTime,
        bacteriaCells: updatedBacteria,
        crystals: updatedCrystals,
        permeabilityHistory: newPermeabilityHistory,
        phHistory: newPhHistory,
        modeHistory: newModeHistory,
      });
    },

    getModeName: (mode) => formatModeName(mode),
    getModeDisplayColor: (mode) => getModeColor(mode),
  };
});
