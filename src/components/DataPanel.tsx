import { useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';
import { useSimulationStore } from '../store/useSimulationStore';

Chart.register(...registerables);

export default function DataPanel() {
  const {
    cementationDegree,
    permeabilityRatio,
    calciumCarbonateMass,
    pH,
    permeabilityHistory,
    phHistory,
    params,
    precipitationMode,
    supersaturation,
    nucleationProgress,
    getModeName,
    getModeDisplayColor,
  } = useSimulationStore();

  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<Chart | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;

    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    chartInstance.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: permeabilityHistory.map((d) => d.time.toFixed(1)),
        datasets: [
          {
            label: '渗透率比率 (k/k₀)',
            data: permeabilityHistory.map((d) => d.value),
            borderColor: 'rgb(59, 130, 246)',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            fill: true,
            tension: 0.4,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
        },
        scales: {
          x: {
            grid: {
              color: 'rgba(100, 116, 139, 0.2)',
            },
            ticks: {
              color: '#94a3b8',
              maxTicksLimit: 6,
            },
            title: {
              display: true,
              text: '时间 (s)',
              color: '#94a3b8',
            },
          },
          y: {
            min: 0,
            max: 1,
            grid: {
              color: 'rgba(100, 116, 139, 0.2)',
            },
            ticks: {
              color: '#94a3b8',
            },
          },
        },
      },
    });

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [permeabilityHistory]);

  const getCementationColor = (degree: number) => {
    if (degree < 30) return 'text-blue-400';
    if (degree < 60) return 'text-amber-400';
    return 'text-emerald-400';
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-700">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
        实时数据
      </h2>

      <div className="space-y-4">
        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-slate-400">胶结程度</span>
            <span className={`text-2xl font-mono font-bold ${getCementationColor(cementationDegree)}`}>
              {cementationDegree.toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-3 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 via-amber-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${cementationDegree}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>0%</span>
            <span>最大 {params.max_cementation_degree?.value || 95}%</span>
          </div>
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-slate-400">渗透率比率</span>
            <span className="text-2xl font-mono font-bold text-blue-400">
              {(permeabilityRatio * 100).toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-3 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-400 to-blue-600 transition-all duration-300"
              style={{ width: `${permeabilityRatio * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>低</span>
            <span>初始 k₀</span>
          </div>
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-400">CaCO₃ 生成量</span>
            <span className="text-2xl font-mono font-bold text-white">
              {calciumCarbonateMass.toFixed(3)} <span className="text-sm text-slate-500">g</span>
            </span>
          </div>
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-400">pH值</span>
            <span className={`text-2xl font-mono font-bold ${pH > 10 ? 'text-rose-400' : 'text-violet-400'}`}>
              {pH.toFixed(2)}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-700 rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${pH > 10 ? 'bg-rose-500' : 'bg-violet-500'}`}
              style={{ width: `${((pH - 6) / 5.5) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>6</span>
            <span className="text-emerald-400">最适</span>
            <span>11.5</span>
          </div>
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm text-slate-400">沉淀模式</span>
            <span
              className="text-lg font-bold px-3 py-1 rounded-full"
              style={{
                backgroundColor: `${getModeDisplayColor(precipitationMode)}20`,
                color: getModeDisplayColor(precipitationMode),
              }}
            >
              {getModeName(precipitationMode)}
            </span>
          </div>
          <div className="flex gap-1">
            {['equilibrium', 'nucleation', 'growth'].map((mode, i) => (
              <div
                key={mode}
                className={`flex-1 h-1.5 rounded-full transition-all duration-300 ${
                  precipitationMode === mode ? 'scale-100' : 'scale-75 opacity-50'
                }`}
                style={{ backgroundColor: getModeDisplayColor(mode as any) }}
              />
            ))}
          </div>
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-slate-400">过饱和度 (Ω)</span>
            <span className="text-xl font-mono font-bold text-cyan-400">
              {supersaturation.toFixed(2)}
            </span>
          </div>
          <div className="w-full h-3 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-slate-500 via-amber-500 to-cyan-500 transition-all duration-300"
              style={{ width: `${Math.min((supersaturation / 10) * 100, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>1</span>
            <span>5</span>
            <span>10+</span>
          </div>
        </div>

        {precipitationMode === 'nucleation' && (
          <div className="bg-slate-900/50 rounded-lg p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-slate-400">成核进度</span>
              <span className="text-lg font-mono font-bold text-amber-400">
                {(nucleationProgress * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full h-3 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-300"
                style={{ width: `${nucleationProgress * 100}%` }}
              />
            </div>
          </div>
        )}

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="text-sm text-slate-400 mb-3">渗透率变化曲线</div>
          <div className="h-48">
            <canvas ref={chartRef} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-sand"></div>
            <span className="text-xs text-slate-400">砂土颗粒</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span className="text-xs text-slate-400">细菌</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-white"></div>
            <span className="text-xs text-slate-400">CaCO₃晶体</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-1 bg-white/60"></div>
            <span className="text-xs text-slate-400">晶体桥接</span>
          </div>
        </div>
      </div>
    </div>
  );
}
