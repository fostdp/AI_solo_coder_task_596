import ParameterPanel from '../components/ParameterPanel';
import SimulationCanvas from '../components/SimulationCanvas';
import DataPanel from '../components/DataPanel';
import HeatmapPanel from '../components/HeatmapPanel';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            微生物诱导碳酸钙沉淀模拟
          </h1>
          <p className="text-slate-400">
            调节尿素浓度和菌密度，观察微生物胶结砂土的生化过程
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[280px_420px_320px_320px] gap-6 justify-center items-start">
          <ParameterPanel />
          <div className="flex justify-center">
            <SimulationCanvas />
          </div>
          <DataPanel />
          <HeatmapPanel />
        </div>

        <div className="mt-8 max-w-3xl mx-auto">
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">模拟原理简介</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="bg-slate-900/50 rounded-lg p-4">
                <div className="text-emerald-400 font-medium mb-2">1. 脲酶水解</div>
                <p className="text-slate-400">
                  微生物分泌脲酶，催化尿素水解产生碳酸根离子
                </p>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-4">
                <div className="text-blue-400 font-medium mb-2">2. 晶体成核</div>
                <p className="text-slate-400">
                  碳酸根与钙离子结合，在颗粒表面形成碳酸钙晶体
                </p>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-4">
                <div className="text-amber-400 font-medium mb-2">3. 胶结强化</div>
                <p className="text-slate-400">
                  晶体生长桥接颗粒，填充孔隙，提高土体强度
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
