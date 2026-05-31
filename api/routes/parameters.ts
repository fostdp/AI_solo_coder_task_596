import { Router } from 'express';
import db from '../db.js';

const router = Router();

router.get('/', (req, res) => {
  try {
    const params = db.prepare('SELECT * FROM biochemical_params').all();
    const paramsMap: Record<string, { value: number; description: string; unit: string }> = {};
    params.forEach((param: any) => {
      paramsMap[param.param_name] = {
        value: param.param_value,
        description: param.description,
        unit: param.unit,
      };
    });
    res.json(paramsMap);
  } catch (error) {
    console.error('Error fetching parameters:', error);
    res.status(500).json({ error: 'Failed to fetch parameters' });
  }
});

router.get('/:name', (req, res) => {
  try {
    const { name } = req.params;
    const param = db.prepare('SELECT * FROM biochemical_params WHERE param_name = ?').get(name);
    if (!param) {
      return res.status(404).json({ error: 'Parameter not found' });
    }
    res.json(param);
  } catch (error) {
    console.error('Error fetching parameter:', error);
    res.status(500).json({ error: 'Failed to fetch parameter' });
  }
});

router.put('/:name', (req, res) => {
  try {
    const { name } = req.params;
    const { value, description, unit } = req.body;

    const result = db.prepare(`
      UPDATE biochemical_params
      SET param_value = ?, description = COALESCE(?, description), unit = COALESCE(?, unit)
      WHERE param_name = ?
    `).run(value, description, unit, name);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Parameter not found' });
    }

    const param = db.prepare('SELECT * FROM biochemical_params WHERE param_name = ?').get(name);
    res.json(param);
  } catch (error) {
    console.error('Error updating parameter:', error);
    res.status(500).json({ error: 'Failed to update parameter' });
  }
});

export default router;
