import { useState, useEffect, useMemo } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { WorkoutLog, MuscleGroup } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format, startOfDay } from 'date-fns';
import { Layers } from 'lucide-react';
import { cn } from '../lib/utils';

interface VolumeVisualizationProps {
  userId: string;
}

export default function VolumeVisualization({ userId }: VolumeVisualizationProps) {
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroup | 'All'>('All');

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
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'logs');
    });

    return unsubscribe;
  }, [userId]);

  const chartData = useMemo(() => {
    const dailyVolume: Record<string, Record<string, number>> = {};
    
    logs.forEach(log => {
      if (!log.timestamp) return;
      const date = format(log.timestamp.toMillis(), 'MMM d');
      if (!dailyVolume[date]) {
        dailyVolume[date] = { date: date as any };
      }
      
      const group = log.muscleGroup;
      dailyVolume[date][group] = (dailyVolume[date][group] || 0) + log.volume;
      dailyVolume[date]['Total'] = (dailyVolume[date]['Total'] || 0) + log.volume;
    });

    return Object.values(dailyVolume);
  }, [logs]);

  const muscleGroups = useMemo(() => {
    return ['All', ...Object.values(MuscleGroup)];
  }, []);

  if (loading) return <div className="h-48 bg-[#151619] rounded-2xl animate-pulse" />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-xl font-bold tracking-tight uppercase">Volume Distribution</h3>
        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">Total load metadata</p>
      </div>

      <div className="bg-surface-elevated border border-zinc-800 rounded-lg p-6 space-y-6">
        <div className="flex overflow-x-auto pb-4 gap-2 scrollbar-hide border-b border-zinc-800/10">
          {muscleGroups.map((group) => (
            <button
              key={group}
              onClick={() => setSelectedGroup(group as any)}
              className={cn(
                "px-3 py-1.5 text-[9px] font-bold rounded border whitespace-nowrap transition-all uppercase tracking-widest",
                selectedGroup === group 
                  ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/10" 
                  : "bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700"
              )}
            >
              {group}
            </button>
          ))}
        </div>

        <div className="h-[250px] w-full">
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
                  itemStyle={{ fontSize: '10px', textTransform: 'uppercase' }}
                  labelStyle={{ color: '#52525B', fontSize: '10px', marginBottom: '4px', fontFamily: 'monospace' }}
                />
                {selectedGroup === 'All' ? (
                  <Line 
                    type="monotone" 
                    dataKey="Total" 
                    stroke="#ffffff" 
                    strokeWidth={2}
                    dot={{ fill: '#ffffff', strokeWidth: 2, r: 3 }}
                    activeDot={{ r: 5, stroke: '#ffffff', strokeWidth: 4, fill: '#111114' }}
                    animationDuration={1500}
                  />
                ) : (
                  <Line 
                    type="monotone" 
                    dataKey={selectedGroup} 
                    stroke="#3B82F6" 
                    strokeWidth={2}
                    dot={{ fill: '#3B82F6', strokeWidth: 2, r: 3 }}
                    activeDot={{ r: 5, stroke: '#3B82F6', strokeWidth: 4, fill: '#111114' }}
                    animationDuration={1500}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-zinc-600 font-mono text-xs uppercase italic tracking-widest">
              Analytical matrix empty
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
