import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', 'data', 'micp.db');

const db = new Database(dbPath, { verbose: console.log });

db.exec(`
  CREATE TABLE IF NOT EXISTS snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    urea_concentration REAL NOT NULL,
    bacteria_density REAL NOT NULL,
    cementation_degree REAL NOT NULL DEFAULT 0,
    permeability_ratio REAL NOT NULL DEFAULT 1,
    calcium_carbonate_mass REAL NOT NULL DEFAULT 0,
    ph REAL NOT NULL DEFAULT 7.5,
    simulation_time REAL NOT NULL DEFAULT 0,
    particle_data TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS biochemical_params (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    param_name TEXT UNIQUE NOT NULL,
    param_value REAL NOT NULL,
    description TEXT,
    unit TEXT
  );

  CREATE TABLE IF NOT EXISTS time_series_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_id INTEGER NOT NULL,
    time_point REAL NOT NULL,
    calcium_carbonate_mass REAL NOT NULL,
    permeability_ratio REAL NOT NULL,
    cementation_degree REAL NOT NULL,
    ph REAL NOT NULL,
    supersaturation REAL,
    precipitation_mode TEXT,
    FOREIGN KEY (snapshot_id) REFERENCES snapshots(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_time_series_snapshot ON time_series_data(snapshot_id);
  CREATE INDEX IF NOT EXISTS idx_time_series_time ON time_series_data(time_point);
`);

const insertParams = db.prepare(`
  INSERT OR IGNORE INTO biochemical_params (param_name, param_value, description, unit)
  VALUES (?, ?, ?, ?)
`);

const defaultParams = [
  ['urease_activity', 0.5, '脲酶活性', 'mM urea/min'],
  ['calcium_conversion_rate', 0.85, '钙离子转化率', ''],
  ['max_cementation_degree', 95, '最大胶结程度', '%'],
  ['initial_permeability', 1e-6, '初始渗透率', 'm/s'],
  ['crystal_growth_rate', 0.02, '晶体生长速率', 'px/s'],
  ['urea_molecular_weight', 60.06, '尿素分子量', 'g/mol'],
  ['caco3_molecular_weight', 100.09, '碳酸钙分子量', 'g/mol'],
  ['precipitation_rate_constant', 0.3, '沉淀速率常数', ''],
];

defaultParams.forEach(([name, value, desc, unit]) => {
  insertParams.run(name, value, desc, unit);
});

export default db;
