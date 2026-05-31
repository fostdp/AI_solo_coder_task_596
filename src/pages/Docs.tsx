import { FlaskConical, Calculator, Gauge, Droplets, Bug, Atom } from 'lucide-react';

export default function Docs() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">参数说明</h1>
          <p className="text-slate-400">了解MICP模拟的生化参数和计算模型</p>
        </div>

        <div className="space-y-6">
          <section className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                <FlaskConical size={20} className="text-emerald-400" />
              </div>
              <h2 className="text-xl font-semibold text-white">控制参数</h2>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-900/50 rounded-lg p-4">
                <h3 className="font-medium text-emerald-400 mb-2">尿素浓度</h3>
                <p className="text-sm text-slate-400 mb-2">
                  尿素是脲酶催化反应的底物，浓度越高，反应速率越快。
                </p>
                <div className="text-xs text-slate-500">
                  范围：0.1 - 2.0 mol/L | 单位：mol/L
                </div>
              </div>

              <div className="bg-slate-900/50 rounded-lg p-4">
                <h3 className="font-medium text-blue-400 mb-2">菌密度</h3>
                <p className="text-sm text-slate-400 mb-2">
                  细菌浓度决定了体系中脲酶的总活性，直接影响碳酸钙沉淀速率。
                </p>
                <div className="text-xs text-slate-500">
                  范围：0.1×10⁸ - 5×10⁸ cells/mL | 单位：cells/mL
                </div>
              </div>
            </div>
          </section>

          <section className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <Calculator size={20} className="text-blue-400" />
              </div>
              <h2 className="text-xl font-semibold text-white">计算模型</h2>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-900/50 rounded-lg p-4">
                <h3 className="font-medium text-white mb-2 flex items-center gap-2">
                  <Droplets size={16} className="text-emerald-400" />
                  脲酶动力学模型
                </h3>
                <div className="text-sm text-slate-400 mb-3">
                  采用Michaelis-Menten动力学方程描述尿素水解速率：
                </div>
                <div className="bg-slate-800 rounded-lg p-3 font-mono text-sm text-amber-400">
                  v = Vmax × [S] / (Km + [S])
                </div>
                <ul className="mt-3 text-xs text-slate-500 space-y-1">
                  <li>• Vmax: 最大反应速率，与菌密度成正比</li>
                  <li>• [S]: 底物（尿素）浓度</li>
                  <li>• Km: 米氏常数，取0.01 mol/L</li>
                </ul>
              </div>

              <div className="bg-slate-900/50 rounded-lg p-4">
                <h3 className="font-medium text-white mb-2 flex items-center gap-2">
                  <Atom size={16} className="text-blue-400" />
                  碳酸钙沉淀模型
                </h3>
                <div className="text-sm text-slate-400 mb-3">
                  水解产生的碳酸根与钙离子结合生成碳酸钙沉淀：
                </div>
                <div className="bg-slate-800 rounded-lg p-3 font-mono text-sm text-amber-400">
                  m_CaCO3 = m_urea × R × (M_CaCO3 / M_urea)
                </div>
                <ul className="mt-3 text-xs text-slate-500 space-y-1">
                  <li>• R: 钙离子转化率，取0.85</li>
                  <li>• M_CaCO3: 碳酸钙分子量 (100.09 g/mol)</li>
                  <li>• M_urea: 尿素分子量 (60.06 g/mol)</li>
                </ul>
              </div>

              <div className="bg-slate-900/50 rounded-lg p-4">
                <h3 className="font-medium text-white mb-2 flex items-center gap-2">
                  <Gauge size={16} className="text-amber-400" />
                  渗透率变化模型
                </h3>
                <div className="text-sm text-slate-400 mb-3">
                  基于Kozeny-Carman方程的简化渗透率模型：
                </div>
                <div className="bg-slate-800 rounded-lg p-3 font-mono text-sm text-amber-400">
                  k/k₀ = (1-φ)³ / (1+φ)²
                </div>
                <ul className="mt-3 text-xs text-slate-500 space-y-1">
                  <li>• φ: 归一化胶结程度 (0-1)</li>
                  <li>• k₀: 初始渗透率</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                <Bug size={20} className="text-amber-400" />
              </div>
              <h2 className="text-xl font-semibold text-white">生化参数</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">参数名称</th>
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">默认值</th>
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">单位</th>
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">描述</th>
                  </tr>
                </thead>
                <tbody className="text-slate-300">
                  <tr className="border-b border-slate-700/50">
                    <td className="py-3 px-4">脲酶活性</td>
                    <td className="py-3 px-4 font-mono">0.5</td>
                    <td className="py-3 px-4">mM urea/min</td>
                    <td className="py-3 px-4 text-slate-500">单个细菌的脲酶催化效率</td>
                  </tr>
                  <tr className="border-b border-slate-700/50">
                    <td className="py-3 px-4">钙离子转化率</td>
                    <td className="py-3 px-4 font-mono">0.85</td>
                    <td className="py-3 px-4">-</td>
                    <td className="py-3 px-4 text-slate-500">转化为碳酸钙的钙离子比例</td>
                  </tr>
                  <tr className="border-b border-slate-700/50">
                    <td className="py-3 px-4">最大胶结程度</td>
                    <td className="py-3 px-4 font-mono">95</td>
                    <td className="py-3 px-4">%</td>
                    <td className="py-3 px-4 text-slate-500">理论上可达到的最大胶结度</td>
                  </tr>
                  <tr className="border-b border-slate-700/50">
                    <td className="py-3 px-4">初始渗透率</td>
                    <td className="py-3 px-4 font-mono">1e-6</td>
                    <td className="py-3 px-4">m/s</td>
                    <td className="py-3 px-4 text-slate-500">未处理砂土的渗透率</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4">晶体生长速率</td>
                    <td className="py-3 px-4 font-mono">0.02</td>
                    <td className="py-3 px-4">px/s</td>
                    <td className="py-3 px-4 text-slate-500">可视化中晶体的生长速度</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
