import type { Snapshot, BiochemicalParams } from '../types';

const API_BASE = '/api';

interface DBSnapshot {
  id: number;
  name: string;
  urea_concentration: number;
  bacteria_density: number;
  cementation_degree: number;
  permeability_ratio: number;
  calcium_carbonate_mass: number;
  ph: number;
  simulation_time: number;
  created_at: string;
  particle_data?: string;
}

const convertToSnapshot = (db: DBSnapshot): Snapshot => ({
  id: db.id,
  name: db.name,
  ureaConcentration: db.urea_concentration,
  bacteriaDensity: db.bacteria_density,
  cementationDegree: db.cementation_degree,
  permeabilityRatio: db.permeability_ratio,
  calciumCarbonateMass: db.calcium_carbonate_mass,
  pH: db.ph || 7.5,
  simulationTime: db.simulation_time,
  createdAt: db.created_at,
  particleData: db.particle_data,
});

export const snapshotApi = {
  async getAll(): Promise<Snapshot[]> {
    const response = await fetch(`${API_BASE}/snapshots`);
    if (!response.ok) throw new Error('Failed to fetch snapshots');
    const data: DBSnapshot[] = await response.json();
    return data.map(convertToSnapshot);
  },

  async getById(id: number): Promise<Snapshot> {
    const response = await fetch(`${API_BASE}/snapshots/${id}`);
    if (!response.ok) throw new Error('Failed to fetch snapshot');
    const data: DBSnapshot = await response.json();
    return convertToSnapshot(data);
  },

  async create(data: Partial<Snapshot>): Promise<Snapshot> {
    const response = await fetch(`${API_BASE}/snapshots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create snapshot');
    const result: DBSnapshot = await response.json();
    return convertToSnapshot(result);
  },

  async delete(id: number): Promise<void> {
    const response = await fetch(`${API_BASE}/snapshots/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete snapshot');
  },
};

export const parameterApi = {
  async getAll(): Promise<BiochemicalParams> {
    const response = await fetch(`${API_BASE}/parameters`);
    if (!response.ok) throw new Error('Failed to fetch parameters');
    return response.json();
  },

  async update(name: string, value: number): Promise<void> {
    const response = await fetch(`${API_BASE}/parameters/${name}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
    });
    if (!response.ok) throw new Error('Failed to update parameter');
  },
};
