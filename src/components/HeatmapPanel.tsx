import { useEffect, useRef, useMemo } from 'react';
import { useSimulationStore } from '../store/useSimulationStore';

const GRID_SIZE = 20;
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;

interface HeatmapCell {
  x: number;
  y: number;
  value: number;
}

export default function HeatmapPanel() {
  const { particles, crystals, cementationDegree, calciumCarbonateMass } = useSimulationStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heatmapDataRef = useRef<HeatmapCell[][]>([]);

  const gridRows = Math.floor(CANVAS_HEIGHT / GRID_SIZE);
  const gridCols = Math.floor(CANVAS_WIDTH / GRID_SIZE);

  const heatmapData = useMemo(() => {
    const data: HeatmapCell[][] = [];
    
    for (let row = 0; row < gridRows; row++) {
      data[row] = [];
      for (let col = 0; col < gridCols; col++) {
        const cellX = col * GRID_SIZE + GRID_SIZE / 2;
        const cellY = row * GRID_SIZE + GRID_SIZE / 2;
        
        let caco3Density = 0;
        
        particles.forEach((particle) => {
          const dx = particle.x - cellX;
          const dy = particle.y - cellY;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < GRID_SIZE * 1.5) {
            caco3Density += (1 - distance / (GRID_SIZE * 1.5)) * 0.3;
          }
        });
        
        crystals.forEach((crystal) => {
          const dx = crystal.x - cellX;
          const dy = crystal.y - cellY;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < GRID_SIZE * 2) {
            const crystalContribution = (crystal.size / crystal.maxSize) * (1 - distance / (GRID_SIZE * 2));
            caco3Density += crystalContribution * 0.7;
          }
        });
        
        const verticalGradient = 1 - (row / gridRows) * 0.4;
        caco3Density *= verticalGradient;
        
        caco3Density *= (cementationDegree / 100);
        
        data[row][col] = {
          x: cellX,
          y: cellY,
          value: Math.min(caco3Density, 1),
        };
      }
    }
    
    return data;
  }, [particles, crystals, cementationDegree, gridRows, gridCols]);

  heatmapDataRef.current = heatmapData;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    heatmapDataRef.current.forEach((row, rowIndex) => {
      row.forEach((cell, colIndex) => {
        const x = colIndex * GRID_SIZE;
        const y = rowIndex * GRID_SIZE;
        
        const color = getColorForValue(cell.value);
        
        ctx.fillStyle = color;
        ctx.fillRect(x, y, GRID_SIZE, GRID_SIZE);
      });
    });

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= gridCols; i++) {
      ctx.beginPath();
      ctx.moveTo(i * GRID_SIZE, 0);
      ctx.lineTo(i * GRID_SIZE, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let i = 0; i <= gridRows; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * GRID_SIZE);
      ctx.lineTo(CANVAS_WIDTH, i * GRID_SIZE);
      ctx.stroke();
    }

    particles.forEach((particle) => {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size / 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    crystals.forEach((crystal) => {
      const progress = crystal.size / crystal.maxSize;
      if (progress > 0.1) {
        ctx.beginPath();
        ctx.arc(crystal.x, crystal.y, crystal.size, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${progress * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });
  }, [heatmapData, particles, crystals, gridRows, gridCols]);

  const getColorForValue = (value: number): string => {
    const colors = [
      { pos: 0, r: 15, g: 23, b: 42 },
      { pos: 0.2, r: 30, g: 58, b: 138 },
      { pos: 0.4, r: 59, g: 130, b: 246 },
      { pos: 0.6, r: 34, g: 197, b: 94 },
      { pos: 0.8, r: 245, g: 158, b: 11 },
      { pos: 1, r: 239, g: 68, b: 68 },
    ];

    for (let i = 0; i < colors.length - 1; i++) {
      if (value >= colors[i].pos && value <= colors[i + 1].pos) {
        const range = colors[i + 1].pos - colors[i].pos;
        const weight = (value - colors[i].pos) / range;
        
        const r = Math.round(colors[i].r + (colors[i + 1].r - colors[i].r) * weight);
        const g = Math.round(colors[i].g + (colors[i + 1].g - colors[i].g) * weight);
        const b = Math.round(colors[i].b + (colors[i + 1].b - colors[i].b) * weight);
        
        return `rgb(${r}, ${g}, ${b})`;
      }
    }

    return `rgb(${colors[colors.length - 1].r}, ${colors[colors.length - 1].g}, ${colors[colors.length - 1].b})`;
  };

  const averageDensity = useMemo(() => {
    const allValues = heatmapData.flat().map(cell => cell.value);
    return allValues.reduce((a, b) => a + b, 0) / allValues.length;
  }, [heatmapData]);

  const topDensity = useMemo(() => {
    const topRows = Math.floor(gridRows / 3);
    const topValues = heatmapData.slice(0, topRows).flat().map(cell => cell.value);
    return topValues.reduce((a, b) => a + b, 0) / topValues.length;
  }, [heatmapData, gridRows]);

  const bottomDensity = useMemo(() => {
    const bottomRows = Math.floor(gridRows / 3);
    const bottomValues = heatmapData.slice(gridRows - bottomRows).flat().map(cell => cell.value);
    return bottomValues.reduce((a, b) => a + b, 0) / bottomValues.length;
  }, [heatmapData, gridRows]);

  return (
    <div className="bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-700">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
        碳酸钙分布热力图
      </h2>

      <div className="space-y-4">
        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="relative">
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="w-full rounded-lg border border-slate-700"
              style={{ maxHeight: '400px', objectFit: 'contain' }}
            />
            
            <div className="absolute top-2 left-2 bg-slate-900/80 px-3 py-1 rounded text-xs text-white">
              顶部
            </div>
            <div className="absolute bottom-2 left-2 bg-slate-900/80 px-3 py-1 rounded text-xs text-white">
              底部
            </div>
          </div>
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="text-sm text-slate-400 mb-2">CaCO₃ 浓度图例</div>
          <div className="flex h-6 rounded-lg overflow-hidden">
            <div className="flex-1 bg-gradient-to-r from-slate-900 via-blue-600 via-emerald-500 via-amber-500 to-red-500"></div>
          </div>
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>低</span>
            <span>中等</span>
            <span>高</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <div className="text-sm text-slate-400 mb-1">平均浓度</div>
            <div className="text-2xl font-mono font-bold text-blue-400">
              {(averageDensity * 100).toFixed(1)}%
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <div className="text-sm text-slate-400 mb-1">顶部/底部比</div>
            <div className={`text-2xl font-mono font-bold ${topDensity > bottomDensity * 1.5 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {bottomDensity > 0 ? ((topDensity / bottomDensity) * 100).toFixed(0) : 100}%
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-900/50 rounded-lg p-3 text-center">
            <div className="text-xs text-slate-400 mb-1">顶部浓度</div>
            <div className="text-lg font-mono font-bold text-rose-400">
              {(topDensity * 100).toFixed(0)}%
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-3 text-center">
            <div className="text-xs text-slate-400 mb-1">中部浓度</div>
            <div className="text-lg font-mono font-bold text-amber-400">
              {(averageDensity * 100).toFixed(0)}%
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-3 text-center">
            <div className="text-xs text-slate-400 mb-1">底部浓度</div>
            <div className="text-lg font-mono font-bold text-cyan-400">
              {(bottomDensity * 100).toFixed(0)}%
            </div>
          </div>
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="text-sm text-slate-400 mb-2">分布均匀性评估</div>
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              Math.abs(topDensity - bottomDensity) < 0.15 ? 'bg-emerald-500' :
              Math.abs(topDensity - bottomDensity) < 0.3 ? 'bg-amber-500' : 'bg-rose-500'
            }`}></div>
            <span className="text-white font-medium">
              {Math.abs(topDensity - bottomDensity) < 0.15 ? '均匀分布' :
               Math.abs(topDensity - bottomDensity) < 0.3 ? '轻微不均匀' : '分布不均'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {Math.abs(topDensity - bottomDensity) < 0.15 
              ? '碳酸钙在砂柱中分布均匀，加固效果良好。'
              : Math.abs(topDensity - bottomDensity) < 0.3
                ? '顶部浓度略高于底部，建议降低菌液注入速率。'
                : '顶部浓度明显高于底部，存在堵塞风险，建议采用分段注入工艺。'
            }
          </p>
        </div>
      </div>
    </div>
  );
}
