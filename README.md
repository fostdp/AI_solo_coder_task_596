# MICP 微生物诱导碳酸钙沉淀模拟系统

一个用于模拟和研究微生物诱导碳酸钙沉淀（Microbially Induced Calcite Precipitation, MICP）过程的全栈Web应用。

## 📋 目录

- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [快速开始](#快速开始)
  - [开发环境](#开发环境)
  - [Docker部署](#docker部署)
- [项目结构](#项目结构)
- [MICP加固参数优化指南](#micp加固参数优化指南)
  - [核心参数](#核心参数)
  - [优化策略](#优化策略)
  - [参数推荐表](#参数推荐表)
- [API文档](#api文档)
- [模块化模型架构](#模块化模型架构)

## 功能特性

- 🎯 **实时生化模拟** - 基于Michaelis-Menten动力学的脲酶水解模型
- 📊 **多维度数据可视化** - 胶结程度、渗透率、pH值、沉淀模式实时显示
- 🔥 **碳酸钙分布热力图** - 砂柱截面浓度分布与均匀性评估
- ⏱️ **时间序列数据存储** - 完整记录碳酸钙含量和渗透率变化过程
- 🧪 **模块化反应模型** - 脲酶动力学、尿素水解、碳酸钙沉淀独立模块
- 💾 **实验快照管理** - 保存、加载和对比不同参数配置的实验结果

## 技术栈

### 前端
- **React 18** + **TypeScript** - 类型安全的组件开发
- **Zustand** - 轻量级状态管理
- **Chart.js** - 数据图表可视化
- **Tailwind CSS** - 原子化CSS框架
- **Vite** - 快速构建工具

### 后端
- **Node.js** + **Express** - RESTful API服务
- **SQLite3** (better-sqlite3) - 轻量级关系数据库
- **CORS** - 跨域资源共享

### 部署
- **Docker** + **Docker Compose** - 容器化部署

## 快速开始

### 开发环境

1. **安装依赖**
```bash
npm install
```

2. **启动后端服务**
```bash
npm run server
```
后端服务运行在 `http://localhost:3001`

3. **启动前端开发服务器**
```bash
npm run dev
```
前端应用运行在 `http://localhost:5173`

4. **运行测试**
```bash
# 运行所有测试
npx tsx tests/micp-modular-test.ts
```

### Docker部署

使用Docker Compose一键部署整个应用：

```bash
# 构建并启动服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

部署完成后：
- 前端应用：`http://localhost:5173`
- 后端API：`http://localhost:3001/api`
- 健康检查：`http://localhost:3001/api/health`

## 项目结构

```
├── src/
│   ├── components/          # React组件
│   │   ├── DataPanel.tsx       # 实时数据面板
│   │   ├── HeatmapPanel.tsx    # 碳酸钙分布热力图
│   │   ├── ParameterPanel.tsx  # 参数控制面板
│   │   └── SimulationCanvas.tsx # 模拟动画画布
│   ├── models/               # MICP数学模型
│   │   ├── ureaseKinetics.ts   # 脲酶动力学模块
│   │   ├── ureaHydrolysis.ts   # 尿素水解模块
│   │   ├── caco3Precipitation.ts # 碳酸钙沉淀模块
│   │   └── micpModel.ts        # 主模型整合
│   ├── store/                # 状态管理
│   ├── pages/                # 页面组件
│   └── types/                # TypeScript类型定义
├── api/                      # 后端API
│   ├── db.ts                   # 数据库配置
│   ├── server.js               # 服务器入口
│   └── routes/
│       └── snapshots.ts        # 快照管理API
├── tests/                    # 测试套件
├── docker-compose.yml        # Docker Compose配置
├── Dockerfile.frontend       # 前端Docker镜像
└── Dockerfile.backend        # 后端Docker镜像
```

## MICP加固参数优化指南

### 核心参数

#### 1. 尿素浓度 (Urea Concentration)
- **范围**：0.1 - 2.0 M
- **作用**：提供碳酸钙沉淀的碳酸根来源
- **影响**：
  - 浓度过低 → 胶结程度不足
  - 浓度过高 → 成本增加、副产物积累
- **关键**：与钙离子浓度保持1:1摩尔比

#### 2. 菌液密度 (Bacteria Density)
- **范围**：10⁷ - 10⁹ cells/mL
- **作用**：提供脲酶活性，催化尿素水解
- **影响**：
  - 密度过低 → 反应速率过慢
  - 密度过高 → 菌体堵塞孔隙、分布不均
- **OD₆₀₀对应值**：OD₆₀₀=1.0 ≈ 8×10⁸ cells/mL

#### 3. pH值控制
- **最适范围**：7.5 - 8.5
- **脲酶活性**：
  - pH < 6.0 → 活性显著降低
  - pH = 8.0 → 活性最高
  - pH > 9.5 → 碱性抑制开始
  - pH > 11.0 → 活性几乎丧失

### 优化策略

#### 策略一：均匀性优先
**目标**：获得均匀的碳酸钙分布，适用于地基加固

| 参数 | 推荐值 | 理由 |
|------|--------|------|
| 尿素浓度 | 0.3 - 0.5 M | 降低反应速率，减少顶部堵塞 |
| 菌液密度 | 1 - 3 × 10⁸ cells/mL | 适中密度，保证均匀渗透 |
| 注入速率 | 慢 | 多轮次、低流量注入 |
| 养护时间 | 8 - 12 h/轮 | 充分反应，提高效率 |

**工艺建议**：
1. 采用分段注入（菌液→养护→尿素+钙盐→养护）
2. 每轮注入量为孔隙体积的0.5-1.0倍
3. 注入方向定期反转，减少重力分异

#### 策略二：强度优先
**目标**：获得高强度胶结，适用于浅层加固

| 参数 | 推荐值 | 理由 |
|------|--------|------|
| 尿素浓度 | 0.8 - 1.2 M | 提高沉淀量，增加强度 |
| 菌液密度 | 5 - 8 × 10⁸ cells/mL | 高活性，加快反应 |
| 注入速率 | 中等 | 平衡强度与深度 |
| 养护时间 | 4 - 6 h/轮 | 加快施工进度 |

**强度预测公式**：
```
无侧限抗压强度 (kPa) ≈ 120 × 胶结程度(%) - 200
```
* 适用于胶结程度 > 30% 的情况

#### 策略三：深度加固
**目标**：实现深层土体加固，减少表层堵塞

| 参数 | 推荐值 | 理由 |
|------|--------|------|
| 尿素浓度 | 0.5 - 0.8 M | 浓度适中，保证渗透深度 |
| 菌液密度 | 3 - 5 × 10⁸ cells/mL | 平衡活性与穿透性 |
| 注入方式 | 压力梯度 | 高压注入，增加深度 |
| 菌液处理 | 稀释 + 延迟固定 | 避免菌体聚集 |

**关键技术**：
- 菌液中加入吸附延迟剂（如高岭土）
- 采用两步固定法：先低浓度固定，再高浓度反应

### 参数推荐表

| 应用场景 | 尿素浓度 (M) | 菌液密度 (cells/mL) | 预期胶结程度 | 适用工程 |
|---------|-------------|-------------------|------------|---------|
| 防尘固沙 | 0.1 - 0.3 | 1 - 2 × 10⁸ | 10 - 30% | 沙漠治理、矿山修复 |
| 地基加固 | 0.3 - 0.6 | 2 - 4 × 10⁸ | 30 - 60% | 建筑地基、路基 |
| 桩基改良 | 0.5 - 1.0 | 4 - 6 × 10⁸ | 50 - 80% | 桥梁桩基、码头 |
| 防渗帷幕 | 0.8 - 1.5 | 3 - 5 × 10⁸ | 40 - 70% | 堤坝防渗、地下水控制 |
| 文物修复 | 0.2 - 0.5 | 0.5 - 1 × 10⁸ | 15 - 40% | 石质文物保护 |

### 常见问题与解决方案

#### 问题1：表层严重堵塞，深部胶结不足
**现象**：顶部碳酸钙浓度 > 底部浓度的2倍
**原因**：
- 菌液注入速率过快，菌体在表层滞留
- 尿素浓度过高，反应过快

**解决方案**：
1. ✅ 降低菌液密度至原来的50%
2. ✅ 采用脉冲式注入（注入5min→停止10min）
3. ✅ 增加注入轮次，减少每轮浓度
4. ✅ 从底部向上反向注入

#### 问题2：反应速率过慢，施工周期长
**现象**：每轮养护后胶结程度增加 < 5%
**原因**：
- 菌活性不足（pH过高或过低）
- 环境温度过低

**解决方案**：
1. ✅ 检查菌液活性（脲酶活性 > 0.5 mM/min）
2. ✅ 调整初始pH至7.5-8.0
3. ✅ 提高菌液密度25-50%
4. ✅ 低温环境适当增加养护时间

#### 问题3：碳酸钙分布极度不均
**现象**：热力图显示明显的"斑状"或"条状"分布
**原因**：
- 土体渗透性各向异性
- 优势流通道的形成

**解决方案**：
1. ✅ 注入前进行水力劈裂，改善渗透性
2. ✅ 采用多点交叉注入
3. ✅ 菌液中加入示踪剂，提前检测优势通道

## API文档

### 快照管理

#### 获取所有快照
```http
GET /api/snapshots
```

#### 获取单快照详情
```http
GET /api/snapshots/:id
```

#### 获取快照时间序列数据
```http
GET /api/snapshots/:id/timeseries
```

**响应示例**：
```json
{
  "snapshotId": 1,
  "dataPoints": 100,
  "timeSeries": [
    {
      "time_point": 0,
      "calcium_carbonate_mass": 0,
      "permeability_ratio": 1,
      "cementation_degree": 0,
      "ph": 7.5,
      "supersaturation": 1,
      "precipitation_mode": "equilibrium"
    }
  ]
}
```

#### 创建快照
```http
POST /api/snapshots
Content-Type: application/json

{
  "name": "实验001",
  "ureaConcentration": 0.5,
  "bacteriaDensity": 1e8,
  "cementationDegree": 45.2,
  "permeabilityRatio": 0.35,
  "calciumCarbonateMass": 2.35,
  "pH": 8.7,
  "simulationTime": 60,
  "timeSeries": [...]
}
```

#### 向快照追加时间序列数据
```http
POST /api/snapshots/:id/timeseries
Content-Type: application/json

{
  "timeSeries": [
    {"time": 10, "calciumCarbonateMass": 0.5, "permeabilityRatio": 0.8, ...}
  ]
}
```

#### 删除快照
```http
DELETE /api/snapshots/:id
```

## 模块化模型架构

### 模块1：脲酶动力学 (ureaseKinetics.ts)

**核心公式**：
```
V = Vmax × [S] / (Km + [S]) × pH_factor
```

其中：
- `Vmax` = 脲酶活性 × 菌密度
- `pH_factor` = 高斯分布函数（最适pH=8.0）
- 碱性抑制：pH > 9.5时指数衰减

### 模块2：尿素水解 (ureaHydrolysis.ts)

**反应过程**：
```
CO(NH₂)₂ + 2H₂O → 2NH₄⁺ + CO₃²⁻
```

**pH变化**：
- 每水解1M尿素约产生2M NH₄⁺
- pH受缓冲容量限制（默认0.1 M/pH）

### 模块3：碳酸钙沉淀 (caco3Precipitation.ts)

**三种沉淀模式**：

| 模式 | 过饱和度Ω | 特征 | 速率系数 |
|-----|----------|------|---------|
| 平衡期 | Ω < 2.0 | 溶解-沉淀平衡 | 5% 最大速率 |
| 成核期 | 2.0 ≤ Ω < 5.0 | 异相成核为主 | 20% 最大速率 |
| 生长期 | Ω ≥ 5.0 | 晶体快速生长 | 100% 最大速率 |

**成核等待时间**：默认5秒，此期间沉淀速率线性增加

### 主模型整合 (micpModel.ts)

**工作流程**：
1. 脲酶动力学计算 → 水解速率
2. 尿素水解反应 → 尿素消耗、pH升高
3. 过饱和度计算 → 沉淀模式判定
4. 碳酸钙沉淀 → 胶结程度、渗透率变化
5. 输出状态更新

---

## 许可证

MIT License

## 引用

如在科研工作中使用本软件，请引用：

```
MICP Simulation System (2024). https://github.com/your-repo/micp-simulator
```

## 联系方式

如有问题或建议，欢迎提交Issue或Pull Request。
