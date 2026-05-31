import { Play, Pause, RotateCcw, Save } from 'lucide-react';
import { useSimulationStore } from '../store/useSimulationStore';
import { snapshotApi } from '../services/api';
import { calculatePhInhibitionFactor } from '../utils/simulationModel';

export default function ParameterPanel() {
  const {
    ureaConcentration,
    bacteriaDensity,
    pH,
    isRunning,
    isPaused,
    time,
    cementationDegree,
    permeabilityRatio,
    calciumCarbonateMass,
    setUreaConcentration,
    setBacteriaDensity,
    setPH,
    start,
    pause,
    resume,
    reset,
  } = useSimulationStore();

  const phInhibitionFactor = calculatePhInhibitionFactor(pH);

  const handleSaveSnapshot = async () => {
    try {
      await snapshotApi.create({
        name: `实验 ${new Date().toLocaleString('zh-CN')}`,
        ureaConcentration,
        bacteriaDensity,
        cementationDegree,
        permeabilityRatio,
        calciumCarbonateMass,
        pH,
        simulationTime: time,
      });
      alert('快照保存成功！');
    } catch (error) {
      console.error('保存快照失败:', error);
      alert('保存快照失败');
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-700">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
        参数控制
      </h2>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            尿素浓度
            <span className="text-emerald-400 ml-2 font-mono text-lg">
              {ureaConcentration.toFixed(2)} mol/L
            </span>
          </label>
          <input
            type="range"
            min="0.1"
            max="2.0"
            step="0.05"
            value={ureaConcentration}
            onChange={(e) => setUreaConcentration(parseFloat(e.target.value))}
            disabled={isRunning}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-5
              [&::-webkit-slider-thumb]:h-5
              [&::-webkit-slider-thumb]:bg-emerald-500
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:cursor-pointer
              [&::-webkit-slider-thumb]:shadow-lg
              [&::-webkit-slider-thumb]:shadow-emerald-500/50
              disabled:opacity-50
              disabled:cursor-not-allowed"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>0.1</span>
            <span>2.0</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            菌密度
            <span className="text-blue-400 ml-2 font-mono text-lg">
              {(bacteriaDensity / 1e8).toFixed(2)} × 10⁸ cells/mL
            </span>
          </label>
          <input
            type="range"
            min="1e7"
            max="5e8"
            step="1e7"
            value={bacteriaDensity}
            onChange={(e) => setBacteriaDensity(parseFloat(e.target.value))}
            disabled={isRunning}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-5
              [&::-webkit-slider-thumb]:h-5
              [&::-webkit-slider-thumb]:bg-blue-500
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:cursor-pointer
              [&::-webkit-slider-thumb]:shadow-lg
              [&::-webkit-slider-thumb]:shadow-blue-500/50
              disabled:opacity-50
              disabled:cursor-not-allowed"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>0.1×10⁸</span>
            <span>5×10⁸</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            初始pH值
            <span className={`ml-2 font-mono text-lg ${pH > 10 ? 'text-rose-400' : 'text-violet-400'}`}>
              {pH.toFixed(1)}
            </span>
          </label>
          <input
            type="range"
            min="6.0"
            max="11.5"
            step="0.1"
            value={pH}
            onChange={(e) => setPH(parseFloat(e.target.value))}
            disabled={isRunning}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-5
              [&::-webkit-slider-thumb]:h-5
              [&::-webkit-slider-thumb]:bg-violet-500
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:cursor-pointer
              [&::-webkit-slider-thumb]:shadow-lg
              [&::-webkit-slider-thumb]:shadow-violet-500/50
              disabled:opacity-50
              disabled:cursor-not-allowed"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>6.0</span>
            <span className="text-emerald-400">最适 8.0</span>
            <span>11.5</span>
          </div>
          {phInhibitionFactor < 0.5 && (
            <div className="mt-2 p-2 bg-rose-500/20 border border-rose-500/30 rounded text-xs text-rose-400">
              ⚠️ pH过高，脲酶活性被抑制 {(phInhibitionFactor * 100).toFixed(0)}%
            </div>
          )}
        </div>

        <div className="h-px bg-slate-700"></div>

        <div className="grid grid-cols-2 gap-3">
          {!isRunning ? (
            <button
              onClick={start}
              className="col-span-2 flex items-center justify-center gap-2 px-6 py-3 
                bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg
                hover:from-emerald-500 hover:to-teal-500 transition-all
                shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50
                font-medium transform hover:scale-[1.02]"
            >
              <Play size={20} />
              开始模拟
            </button>
          ) : (
            <>
              <button
                onClick={() => (isPaused ? resume() : pause())}
                className="flex items-center justify-center gap-2 px-4 py-3 
                  bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg
                  hover:from-amber-500 hover:to-orange-500 transition-all
                  shadow-lg shadow-amber-500/30 font-medium"
              >
                {isPaused ? <Play size={18} /> : <Pause size={18} />}
                {isPaused ? '继续' : '暂停'}
              </button>
              <button
                onClick={reset}
                className="flex items-center justify-center gap-2 px-4 py-3 
                  bg-gradient-to-r from-rose-600 to-pink-600 text-white rounded-lg
                  hover:from-rose-500 hover:to-pink-500 transition-all
                  shadow-lg shadow-rose-500/30 font-medium"
              >
                <RotateCcw size={18} />
                重置
              </button>
            </>
          )}
        </div>

        <button
          onClick={handleSaveSnapshot}
          disabled={!isRunning}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 
            bg-slate-700 text-slate-300 rounded-lg
            hover:bg-slate-600 transition-all
            disabled:opacity-50 disabled:cursor-not-allowed
            border border-slate-600 font-medium"
        >
          <Save size={18} />
          保存快照
        </button>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="text-sm text-slate-400 mb-2">模拟时间</div>
          <div className="text-2xl font-mono text-white">
            {time.toFixed(1)} <span className="text-sm text-slate-500">秒</span>
          </div>
        </div>
      </div>
    </div>
  );
}
