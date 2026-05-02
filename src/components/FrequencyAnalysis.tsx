import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { WorkoutLog, MuscleGroup } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Activity, ShieldCheck, Dumbbell } from 'lucide-react';
import { cn } from '../lib/utils';
import { format, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';

interface FrequencyAnalysisProps {
  userId: string;
}

export default function FrequencyAnalysis({ userId }: FrequencyAnalysisProps) {
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'logs'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(doc => doc.data() as WorkoutLog));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'logs');
    });

    return unsubscribe;
  }, [userId]);

  const recentLogs = useMemo(() => {
    const start = startOfWeek(new Date());
    const end = endOfWeek(new Date());
    return logs.filter(l => l.timestamp && isWithinInterval(l.timestamp.toMillis(), { start, end }));
  }, [logs]);

  const frequencyData = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(MuscleGroup).forEach(g => counts[g] = 0);
    
    // Group logs by date + muscle group to count sessions, not just sets
    const sessionTracker = new Set();
    recentLogs.forEach(l => {
      const date = format(l.timestamp.toMillis(), 'yyyy-MM-dd');
      const key = `${date}-${l.muscleGroup}`;
      if (!sessionTracker.has(key)) {
        sessionTracker.add(key);
        counts[l.muscleGroup] = (counts[l.muscleGroup] || 0) + 1;
      }
    });

    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [recentLogs]);

  const COLORS = ['#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#F43F5E', '#10B981', '#71717A'];

  if (loading) return <div className="h-48 bg-surface-base animate-pulse rounded" />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-xl font-bold tracking-tight uppercase">Operational Readiness</h3>
        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">Weekly compliance metrics</p>
      </div>

      <div className="bg-surface-elevated border border-zinc-800 rounded-lg p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-emerald-500/10 rounded border border-emerald-500/20">
               <ShieldCheck className="w-4 h-4 text-emerald-400" />
             </div>
             <div>
               <p className="text-[10px] font-bold text-white uppercase tracking-widest leading-none">Weekly Coverage</p>
               <p className="text-[9px] text-zinc-500 font-mono mt-1">7 Muscle Group Dimensions</p>
             </div>
          </div>
          <div className="text-right">
             <p className="text-[10px] text-zinc-500 font-mono uppercase">Current Cycle</p>
             <p className="text-xs text-white font-mono uppercase">{format(startOfWeek(new Date()), 'MMM d')} - {format(endOfWeek(new Date()), 'MMM d')}</p>
          </div>
        </div>

        <div className="h-[250px] w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={frequencyData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#27272A" horizontal={true} vertical={false} />
              <XAxis 
                type="number" 
                stroke="#52525B" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
                fontFamily="monospace"
                hide
              />
              <YAxis 
                dataKey="name" 
                type="category" 
                stroke="#52525B" 
                fontSize={9} 
                tickLine={false} 
                axisLine={false} 
                width={80}
                fontFamily="monospace"
                style={{ fontWeight: 'bold', textTransform: 'uppercase' }}
              />
              <Tooltip 
                cursor={{ fill: '#ffffff05' }}
                contentStyle={{ backgroundColor: '#111114', border: '1px solid #27272A', borderRadius: '4px' }}
                labelStyle={{ fontSize: '10px', color: '#52525B', marginBottom: '4px' }}
                itemStyle={{ fontSize: '10px', fontWeight: 'bold', color: '#3B82F6' }}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
                {frequencyData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-zinc-800/50">
          <div className="space-y-1">
            <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest leading-none">Status</p>
            <p className={cn(
              "text-xs font-bold uppercase",
              recentLogs.length > 0 ? "text-emerald-400" : "text-amber-500"
            )}>
              {recentLogs.length > 0 ? "Cycle Active" : "No Cycle Data"}
            </p>
          </div>
          <div className="space-y-1 text-right">
            <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest leading-none">Intensity</p>
            <p className="text-xs text-white font-bold uppercase">{recentLogs.length} Records</p>
          </div>
        </div>
      </div>
    </div>
  );
}
