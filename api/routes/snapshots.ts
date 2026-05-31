import { Router } from 'express';
import db from '../db.js';

const router = Router();

router.get('/', (req, res) => {
  try {
    const snapshots = db.prepare('SELECT * FROM snapshots ORDER BY created_at DESC').all();
    res.json(snapshots);
  } catch (error) {
    console.error('Error fetching snapshots:', error);
    res.status(500).json({ error: 'Failed to fetch snapshots' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const snapshot = db.prepare('SELECT * FROM snapshots WHERE id = ?').get(id);
    if (!snapshot) {
      return res.status(404).json({ error: 'Snapshot not found' });
    }
    res.json(snapshot);
  } catch (error) {
    console.error('Error fetching snapshot:', error);
    res.status(500).json({ error: 'Failed to fetch snapshot' });
  }
});

router.get('/:id/timeseries', (req, res) => {
  try {
    const { id } = req.params;
    const snapshot = db.prepare('SELECT id FROM snapshots WHERE id = ?').get(id);
    if (!snapshot) {
      return res.status(404).json({ error: 'Snapshot not found' });
    }

    const timeSeries = db.prepare(`
      SELECT 
        time_point,
        calcium_carbonate_mass,
        permeability_ratio,
        cementation_degree,
        ph,
        supersaturation,
        precipitation_mode
      FROM time_series_data 
      WHERE snapshot_id = ? 
      ORDER BY time_point ASC
    `).all(id);

    res.json({
      snapshotId: id,
      dataPoints: timeSeries.length,
      timeSeries
    });
  } catch (error) {
    console.error('Error fetching time series:', error);
    res.status(500).json({ error: 'Failed to fetch time series data' });
  }
});

router.post('/', (req, res) => {
  try {
    const {
      name,
      ureaConcentration,
      bacteriaDensity,
      cementationDegree,
      permeabilityRatio,
      calciumCarbonateMass,
      pH,
      simulationTime,
      particleData,
      timeSeries,
    } = req.body;

    const stmt = db.prepare(`
      INSERT INTO snapshots (
        name, urea_concentration, bacteria_density,
        cementation_degree, permeability_ratio, calcium_carbonate_mass,
        ph, simulation_time, particle_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      name || `Experiment ${Date.now()}`,
      ureaConcentration,
      bacteriaDensity,
      cementationDegree,
      permeabilityRatio,
      calciumCarbonateMass,
      pH || 7.5,
      simulationTime,
      typeof particleData === 'string' ? particleData : JSON.stringify(particleData)
    );

    const snapshotId = result.lastInsertRowid;

    if (timeSeries && Array.isArray(timeSeries) && timeSeries.length > 0) {
      const insertTimeSeries = db.prepare(`
        INSERT INTO time_series_data (
          snapshot_id, time_point, calcium_carbonate_mass,
          permeability_ratio, cementation_degree, ph,
          supersaturation, precipitation_mode
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const insertMany = db.transaction((series) => {
        for (const point of series) {
          insertTimeSeries.run(
            snapshotId,
            point.time || point.time_point,
            point.calciumCarbonateMass || point.calcium_carbonate_mass || 0,
            point.permeabilityRatio || point.permeability_ratio || 1,
            point.cementationDegree || point.cementation_degree || 0,
            point.pH || point.ph || 7.5,
            point.supersaturation || null,
            point.precipitationMode || point.precipitation_mode || null
          );
        }
      });

      insertMany(timeSeries);
    }

    const snapshot = db.prepare('SELECT * FROM snapshots WHERE id = ?').get(snapshotId);
    res.status(201).json({
      ...snapshot,
      timeSeriesCount: timeSeries ? timeSeries.length : 0
    });
  } catch (error) {
    console.error('Error creating snapshot:', error);
    res.status(500).json({ error: 'Failed to create snapshot' });
  }
});

router.post('/:id/timeseries', (req, res) => {
  try {
    const { id } = req.params;
    const { timeSeries } = req.body;

    const snapshot = db.prepare('SELECT id FROM snapshots WHERE id = ?').get(id);
    if (!snapshot) {
      return res.status(404).json({ error: 'Snapshot not found' });
    }

    if (!timeSeries || !Array.isArray(timeSeries)) {
      return res.status(400).json({ error: 'Invalid time series data' });
    }

    const insertTimeSeries = db.prepare(`
      INSERT INTO time_series_data (
        snapshot_id, time_point, calcium_carbonate_mass,
        permeability_ratio, cementation_degree, ph,
        supersaturation, precipitation_mode
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((series) => {
      for (const point of series) {
        insertTimeSeries.run(
          id,
          point.time || point.time_point,
          point.calciumCarbonateMass || point.calcium_carbonate_mass || 0,
          point.permeabilityRatio || point.permeability_ratio || 1,
          point.cementationDegree || point.cementation_degree || 0,
          point.pH || point.ph || 7.5,
          point.supersaturation || null,
          point.precipitationMode || point.precipitation_mode || null
        );
      }
    });

    insertMany(timeSeries);

    res.json({
      message: 'Time series data added successfully',
      addedCount: timeSeries.length
    });
  } catch (error) {
    console.error('Error adding time series:', error);
    res.status(500).json({ error: 'Failed to add time series data' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const result = db.prepare('DELETE FROM snapshots WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Snapshot not found' });
    }
    res.json({ message: 'Snapshot deleted successfully' });
  } catch (error) {
    console.error('Error deleting snapshot:', error);
    res.status(500).json({ error: 'Failed to delete snapshot' });
  }
});

export default router;
