import { useState, useEffect } from 'react';
import { Trash2, Play, Calendar, FlaskConical, Bug, Gauge, Droplets } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Snapshot } from '../types';
import { snapshotApi } from '../services/api';

export default function Snapshots() {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSnapshots();
  }, []);

  const loadSnapshots = async () => {
    try {
      const data = await snapshotApi.getAll();
      setSnapshots(data);
    } catch (error) {
      console.error('加载快照失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个快照吗？')) return;
    try {
      await snapshotApi.delete(id);
      setSnapshots(snapshots.filter((s) => s.id !== id));
    } catch (error) {
      console.error('删除快照失败:', error);
      alert('删除失败');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center py-20 text-slate-400">加载中...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">历史快照</h1>
          <p className="text-slate-400">查看和管理保存的实验快照</p>
        </div>

        {snapshots.length === 0 ? (
          <div className="bg-slate-800/50 rounded-xl p-12 border border-slate-700 text-center">
            <FlaskConical size={48} className="mx-auto text-slate-600 mb-4" />
            <h3 className="text-xl font-semibold text-slate-400 mb-2">暂无快照</h3>
            <p className="text-slate-500 mb-6">在模拟实验中保存快照后，它们将显示在这里</p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 transition-colors"
            >
              <Play size={18} />
              开始模拟
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {snapshots.map((snapshot) => (
              <div
                key={snapshot.id}
                className="bg-slate-800/50 rounded-xl p-5 border border-slate-700 hover:border-slate-600 transition-colors"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-white">{snapshot.name}</h3>
                    <div className="flex items-center gap-1 text-xs text-slate-500 mt-1">
                      <Calendar size={12} />
                      {new Date(snapshot.createdAt).toLocaleString('zh-CN')}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(snapshot.id)}
                    className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Droplets size={14} className="text-emerald-500" />
                      尿素浓度
                    </div>
                    <span className="text-white font-mono">
                      {snapshot.ureaConcentration.toFixed(2)} mol/L
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Bug size={14} className="text-blue-500" />
                      菌密度
                    </div>
                    <span className="text-white font-mono">
                      {(snapshot.bacteriaDensity / 1e8).toFixed(2)} × 10⁸
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Gauge size={14} className="text-amber-500" />
                      胶结程度
                    </div>
                    <span className="text-emerald-400 font-mono font-bold">
                      {snapshot.cementationDegree.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Calendar size={14} className="text-slate-500" />
                      模拟时长
                    </div>
                    <span className="text-white font-mono">
                      {snapshot.simulationTime.toFixed(1)} s
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-700">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <div className="text-xs text-slate-500 mb-1">渗透率</div>
                      <div className="text-blue-400 font-mono text-sm">
                        {(snapshot.permeabilityRatio * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">CaCO₃</div>
                      <div className="text-white font-mono text-sm">
                        {snapshot.calciumCarbonateMass.toFixed(2)} g
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">pH值</div>
                      <div className="text-violet-400 font-mono text-sm">
                        {snapshot.pH?.toFixed(1) || '7.5'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
