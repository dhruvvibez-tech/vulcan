import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { NutritionLog } from '../types';
import { format, isSameDay } from 'date-fns';
import { Target, Zap, Activity, Info } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface NutritionDashboardProps {
  userId: string;
}

export default function NutritionDashboard({ userId }: NutritionDashboardProps) {
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const calorieGoal = 2500; // Default goal

  useEffect(() => {
    const q = query(
      collection(db, 'nutrition'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as NutritionLog)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'nutrition');
    });

    return unsubscribe;
  }, [userId]);

  const todayLogs = useMemo(() => {
    const today = new Date();
    return logs.filter(l => l.timestamp && isSameDay(l.timestamp.toMillis(), today));
  }, [logs]);

  const stats = useMemo(() => {
    return todayLogs.reduce((acc, curr) => ({
      calories: acc.calories + curr.calories,
      protein: acc.protein + curr.protein,
      carbs: acc.carbs + curr.carbs,
      fat: acc.fat + curr.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }, [todayLogs]);

  const progress = Math.min((stats.calories / calorieGoal) * 100, 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h3 className="text-xl font-bold tracking-tight uppercase">Operational Burn Status</h3>
        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">Fuel intake against target registry</p>
      </div>

      <div className="bg-surface-elevated border border-zinc-800 rounded-lg p-6 space-y-8 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-zinc-800">
           <motion.div 
             initial={{ width: 0 }}
             animate={{ width: `${progress}%` }}
             className="h-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
           />
        </div>

        <div className="flex justify-between items-end">
           <div className="space-y-1">
             <div className="flex items-center gap-2">
               <Zap className="w-3 h-3 text-amber-500 fill-current" />
               <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Total Energy Synchronized</span>
             </div>
             <p className="text-4xl font-black text-white font-mono leading-none">
               {stats.calories} <span className="text-sm font-bold text-zinc-500 uppercase">kcal</span>
             </p>
           </div>
           <div className="text-right">
             <div className="flex items-center gap-2 justify-end">
               <Target className="w-3 h-3 text-blue-500" />
               <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Daily Vector</span>
             </div>
             <p className="text-xl font-bold text-zinc-400 font-mono tracking-tighter">
               {calorieGoal} <span className="text-xs opacity-50">kcal</span>
             </p>
           </div>
        </div>

        <div className="grid grid-cols-3 gap-6 pt-6 border-t border-zinc-800/50">
           <div className="space-y-2">
              <span className="text-[9px] font-black text-blue-500 uppercase tracking-[0.2em]">Nitrogen (P)</span>
              <div className="flex items-end gap-1">
                <span className="text-xl font-bold text-white font-mono leading-none">{stats.protein}</span>
                <span className="text-[10px] font-bold text-zinc-600 mb-0.5">g</span>
              </div>
           </div>
           <div className="space-y-2">
              <span className="text-[9px] font-black text-emerald-500 uppercase tracking-[0.2em]">Glycogen (C)</span>
              <div className="flex items-end gap-1">
                <span className="text-xl font-bold text-white font-mono leading-none">{stats.carbs}</span>
                <span className="text-[10px] font-bold text-zinc-600 mb-0.5">g</span>
              </div>
           </div>
           <div className="space-y-2">
              <span className="text-[9px] font-black text-amber-500 uppercase tracking-[0.2em]">Lipid (F)</span>
              <div className="flex items-end gap-1">
                <span className="text-xl font-bold text-white font-mono leading-none">{stats.fat}</span>
                <span className="text-[10px] font-bold text-zinc-600 mb-0.5">g</span>
              </div>
           </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 px-1">
           <Activity className="w-3 h-3 text-zinc-500" />
           <h4 className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Transaction Log (24H)</h4>
        </div>
        <div className="space-y-2">
          {todayLogs.map(log => (
            <div key={log.id} className="bg-zinc-900/30 border border-zinc-800 rounded px-4 py-3 flex justify-between items-center group hover:border-zinc-700 transition-colors">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-white uppercase tracking-tight">{log.foodName}</p>
                <div className="flex gap-3 text-[9px] text-zinc-600 font-mono">
                  <span>{log.protein}P</span>
                  <span>{log.carbs}C</span>
                  <span>{log.fat}F</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-blue-500 font-mono tracking-tighter">{log.calories}k</p>
                <p className="text-[8px] text-zinc-700 font-mono uppercase">{format(log.timestamp.toMillis(), 'HH:mm')}</p>
              </div>
            </div>
          ))}
          {todayLogs.length === 0 && (
            <div className="py-8 text-center border border-zinc-800 border-dashed rounded bg-zinc-900/20">
               <Info className="w-5 h-5 text-zinc-800 mx-auto mb-2" />
               <p className="text-[9px] font-bold text-zinc-700 uppercase tracking-widest leading-relaxed">No intake transactions identified<br/>in current bio-cycle.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
