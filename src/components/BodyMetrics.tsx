import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { BodyMetric } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { Scale, Plus, Check } from 'lucide-react';
import { motion } from 'motion/react';

interface BodyMetricsProps {
  userId: string;
}

export default function BodyMetrics({ userId }: BodyMetricsProps) {
  const [metrics, setMetrics] = useState<BodyMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [weightInput, setWeightInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'metrics'),
      where('userId', '==', userId),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BodyMetric[];
      setMetrics(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'metrics');
    });

    return unsubscribe;
  }, [userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightInput) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'metrics'), {
        userId,
        weight: parseFloat(weightInput),
        timestamp: serverTimestamp()
      });
      setSuccess(true);
      setWeightInput('');
      setTimeout(() => setSuccess(false), 2000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'metrics');
    } finally {
      setSubmitting(false);
    }
  };

  const chartData = useMemo(() => {
    return metrics.map(m => ({
      date: m.timestamp ? format(m.timestamp.toMillis(), 'MMM d') : '',
      weight: m.weight
    }));
  }, [metrics]);

  if (loading) return <div className="h-48 bg-[#151619] rounded-2xl animate-pulse" />;

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end">
        <div className="space-y-1">
          <span className="text-xs font-medium text-blue-500 uppercase tracking-[0.2em]">Biometric Monitoring</span>
          <h2 className="text-3xl font-bold text-white leading-tight uppercase">Body Metrics</h2>
        </div>
      </header>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="bg-surface-elevated border border-zinc-800 rounded-lg p-6 flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Scale className="w-4 h-4 text-zinc-500" />
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Initialize Metric Sync</h3>
        </div>
        <div className="flex gap-4">
          <div className="relative flex-1">
            <input
              type="number"
              step="0.1"
              required
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              placeholder="CURRENT_MASS_KG"
              className="w-full bg-zinc-900 border border-zinc-800 rounded px-4 py-3 focus:outline-none focus:border-blue-500/50 text-white font-mono text-sm uppercase placeholder:text-zinc-700 transition-all font-bold"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 text-white font-black px-8 rounded shadow-lg shadow-blue-500/10 hover:bg-blue-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {success ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          </button>
        </div>
      </form>

      {/* Chart */}
      <div className="bg-surface-elevated border border-zinc-800 rounded-lg p-6 space-y-6">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Mass Fluctuation Trend</h3>
        <div className="h-[300px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="#52525B" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false} 
                  dy={10}
                  fontFamily="monospace"
                />
                <YAxis 
                  domain={['dataMin - 2', 'dataMax + 2']}
                  stroke="#52525B" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false} 
                  dx={-10}
                  unit="kg"
                  fontFamily="monospace"
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111114', border: '1px solid #27272A', borderRadius: '4px' }}
                  labelStyle={{ color: '#52525B', fontSize: '10px', fontFamily: 'monospace' }}
                  itemStyle={{ fontSize: '10px', textTransform: 'uppercase', color: '#3B82F6' }}
                />
                <Line 
                  type="stepAfter" 
                  dataKey="weight" 
                  stroke="#3B82F6" 
                  strokeWidth={2}
                  dot={{ fill: '#3B82F6', r: 3 }}
                  activeDot={{ r: 5, stroke: '#3B82F6', strokeWidth: 4, fill: '#111114' }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-zinc-700 space-y-3">
              <Scale className="w-8 h-8 opacity-10" />
              <p className="font-mono text-[10px] uppercase tracking-widest italic">Biometric archive empty</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
