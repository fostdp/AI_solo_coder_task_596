
## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React 18 + Vite"]
        B["Canvas 2D 渲染引擎"]
        C["状态管理 (React Context)"]
        D["UI组件 (Tailwind CSS)"]
    end
    
    subgraph "后端层"
        E["Node.js + Express"]
        F["参数计算服务"]
        G["快照管理API"]
    end
    
    subgraph "数据层"
        H["SQLite 数据库"]
        I["生化参数表"]
        J["快照数据表"]
    end
    
    A -->|HTTP| E
    B --> A
    C --> A
    D --> A
    E --> F
    E --> G
    F --> H
    G --> H
    H --> I
    H --> J
```

## 2. 技术描述
- **前端**：React@18 + TypeScript + Tailwind CSS@3 + Vite@5
- **初始化工具**：npm create vite@latest
- **后端**：Node.js + Express@4
- **数据库**：SQLite + better-sqlite3
- **图表库**：Chart.js（用于渗透率趋势图）
- **动画**：Canvas 2D API + requestAnimationFrame

## 3. 路由定义

### 前端路由
| 路由 | 页面名称 | 用途 |
|------|---------|------|
| / | 模拟主页 | 主模拟界面，包含Canvas和控制面板 |
| /snapshots | 历史快照页 | 查看和管理保存的实验快照 |
| /docs | 参数说明页 | 生化参数和模型算法说明 |

### 后端API路由
| 路由 | 方法 | 用途 |
|------|------|------|
| /api/snapshots | GET | 获取所有快照列表 |
| /api/snapshots | POST | 保存新快照 |
| /api/snapshots/:id | GET | 获取单个快照详情 |
| /api/snapshots/:id | DELETE | 删除指定快照 |
| /api/parameters | GET | 获取默认生化参数 |
| /api/calculate | POST | 执行参数计算（可选，主要计算在前端） |

## 4. API 定义

```typescript
// 快照数据类型
interface Snapshot {
  id: number;
  name: string;
  ureaConcentration: number; // 尿素浓度 (mol/L)
  bacteriaDensity: number;    // 菌密度 (cells/mL)
  cementationDegree: number;  // 胶结程度 (%)
  permeabilityRatio: number;  // 渗透率比率 (k/k0)
  calciumCarbonateMass: number; // 碳酸钙生成量 (g)
  simulationTime: number;     // 模拟时间 (s)
  createdAt: string;          // 创建时间
  particleData: string;       // 颗粒状态JSON
}

// 生化参数类型
interface BiochemicalParams {
  ureaseActivity: number;     // 脲酶活性 (mM urea/min)
  calciumConversionRate: number; // 钙转化率
  maxCeatationDegree: number; // 最大胶结程度
  initialPermeability: number; // 初始渗透率
}

// 模拟状态类型
interface SimulationState {
  isRunning: boolean;
  isPaused: boolean;
  time: number;
  ureaConcentration: number;
  bacteriaDensity: number;
  cementationDegree: number;
  permeabilityRatio: number;
  calciumCarbonateMass: number;
  particles: Particle[];
  crystals: Crystal[];
}

// 颗粒类型
interface Particle {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
}

// 晶体类型
interface Crystal {
  id: number;
  x: number;
  y: number;
  size: number;
  growthRate: number;
  connectedParticles: number[];
}
```

## 5. 服务器架构图

```mermaid
graph LR
    A["客户端 (React)"] --> B["Express Server"]
    B --> C["Snapshot Controller"]
    B --> D["Parameter Controller"]
    C --> E["Snapshot Service"]
    D --> F["Calculation Service"]
    E --> G["SQLite Repository"]
    F --> G
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    SNAPSHOTS ||--o{ PARTICLE_STATES : contains
    
    SNAPSHOTS {
        INTEGER id PK
        TEXT name
        REAL urea_concentration
        REAL bacteria_density
        REAL cementation_degree
        REAL permeability_ratio
        REAL calcium_carbonate_mass
        REAL simulation_time
        TEXT created_at
    }
    
    PARTICLE_STATES {
        INTEGER id PK
        INTEGER snapshot_id FK
        REAL particle_x
        REAL particle_y
        REAL particle_radius
        REAL crystal_size
        INTEGER is_connected
    }
    
    BIOCHEMICAL_PARAMS {
        INTEGER id PK
        TEXT param_name
        REAL param_value
        TEXT description
        TEXT unit
    }
```

### 6.2 数据定义语言

```sql
-- 快照表
CREATE TABLE IF NOT EXISTS snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    urea_concentration REAL NOT NULL,
    bacteria_density REAL NOT NULL,
    cementation_degree REAL NOT NULL DEFAULT 0,
    permeability_ratio REAL NOT NULL DEFAULT 1,
    calcium_carbonate_mass REAL NOT NULL DEFAULT 0,
    simulation_time REAL NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 生化参数表
CREATE TABLE IF NOT EXISTS biochemical_params (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    param_name TEXT UNIQUE NOT NULL,
    param_value REAL NOT NULL,
    description TEXT,
    unit TEXT
);

-- 插入默认参数
INSERT OR IGNORE INTO biochemical_params (param_name, param_value, description, unit) VALUES
('urease_activity', 0.5, '脲酶活性', 'mM urea/min'),
('calcium_conversion_rate', 0.85, '钙离子转化率', ''),
('max_cementation_degree', 95, '最大胶结程度', '%'),
('initial_permeability', 1e-6, '初始渗透率', 'm/s'),
('crystal_growth_rate', 0.02, '晶体生长速率', 'px/s');
```
