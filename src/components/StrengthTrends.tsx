import { useState, useEffect, useMemo } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { WorkoutLog } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { format } from 'date-fns';
import { Activity, Star } from 'lucide-react';

interface StrengthTrendsProps {
  userId: string;
}

export default function StrengthTrends({ userId }: StrengthTrendsProps) {
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedExercise, setSelectedExercise] = useState<string>('');

  useEffect(() => {
    const q = query(
      collection(db, 'logs'),
      where('userId', '==', userId),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as WorkoutLog[];
      setLogs(data);
      setLoading(false);

      if (data.length > 0 && !selectedExercise) {
        setSelectedExercise(data[data.length - 1].exerciseName);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'logs');
    });

    return unsubscribe;
  }, [userId, selectedExercise]);

  const exerciseOptions = useMemo(() => {
    return Array.from(new Set(logs.map(l => l.exerciseName)));
  }, [logs]);

  const chartData = useMemo(() => {
    if (!selectedExercise) return [];
    return logs
      .filter(l => l.exerciseName === selectedExercise && l.timestamp)
      .map(l => ({
        date: format(l.timestamp.toMillis(), 'MMM d'),
        oneRepMax: Math.round(l.oneRepMax * 10) / 10,
        weight: l.weight
      }));
  }, [logs, selectedExercise]);

  const personalBest = useMemo(() => {
    if (chartData.length === 0) return 0;
    return Math.max(...chartData.map(d => d.oneRepMax));
  }, [chartData]);

  if (loading) return <div className="h-48 bg-[#151619] rounded-2xl animate-pulse" />;

  if (logs.length === 0) {
    return (
      <div className="p-8 bg-[#151619] border border-white/5 rounded-2xl text-center space-y-4">
        <Activity className="w-12 h-12 text-gray-700 mx-auto" />
        <p className="text-gray-500 font-mono text-sm uppercase">Enter your first lift to see strength trends</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-xl font-bold tracking-tight uppercase">Strength Trend Analysis</h3>
        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">Estimated 1RM Performance Index</p>
      </div>

      <div className="bg-surface-elevated border border-zinc-800 rounded-lg p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <select
            value={selectedExercise}
            onChange={(e) => setSelectedExercise(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400 focus:outline-none focus:border-blue-500 hover:border-zinc-700 transition-all"
          >
            {exerciseOptions.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>

          <div className="flex items-center gap-2 bg-blue-500/10 px-3 py-1.5 rounded-md border border-blue-500/20">
            <Star className="w-3 h-3 text-blue-500 fill-blue-500" />
            <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest leading-none">
              BEST 1RM: {personalBest}kg
            </span>
          </div>
        </div>

        <div className="h-[300px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorMax" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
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
                  itemStyle={{ color: '#3B82F6', fontWeight: 'bold', fontSize: '10px', textTransform: 'uppercase' }}
                  labelStyle={{ color: '#52525B', fontSize: '10px', marginBottom: '4px', fontFamily: 'monospace' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="oneRepMax" 
                  stroke="#3B82F6" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorMax)" 
                  animationDuration={1500}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-zinc-600 font-mono text-xs uppercase italic tracking-widest">
              Data points insufficient
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
