import { useState, useEffect, useMemo } from 'react';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { WorkoutLog, MuscleGroup } from '../types';
import { format } from 'date-fns';
import { Trash2, Trophy, Flame, ChevronRight, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface HistoryListProps {
  userId: string;
}

export default function HistoryList({ userId }: HistoryListProps) {
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'logs'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc')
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

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this log?')) return;
    try {
      await deleteDoc(doc(db, 'logs', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'logs');
    }
  };

  // Determine if a log is a PB
  const logsWithPB = useMemo(() => {
    const sortedLogs = [...logs].sort((a, b) => (a.timestamp?.toMillis() || 0) - (b.timestamp?.toMillis() || 0));
    const exerciseBests: Record<string, { weight: number, volume: number }> = {};
    const results: (WorkoutLog & { isWeightPB: boolean, isVolumePB: boolean })[] = [];

    sortedLogs.forEach(log => {
      const best = exerciseBests[log.exerciseName] || { weight: 0, volume: 0 };
      const isWeightPB = log.weight > best.weight;
      const isVolumePB = log.volume > best.volume;

      if (isWeightPB) best.weight = log.weight;
      if (isVolumePB) best.volume = log.volume;
      exerciseBests[log.exerciseName] = best;

      results.push({ ...log, isWeightPB, isVolumePB });
    });

    return results.reverse();
  }, [logs]);

  if (loading) return <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-24 bg-[#151619] rounded-2xl animate-pulse" />)}</div>;

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-gray-600 gap-4">
        <Calendar className="w-12 h-12 opacity-20" />
        <p className="font-mono text-sm uppercase tracking-widest">No history recorded</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end">
        <div className="space-y-1">
          <span className="text-xs font-medium text-blue-500 uppercase tracking-[0.2em]">Transaction Registry</span>
          <h2 className="text-3xl font-bold text-white leading-tight uppercase">Performance History</h2>
        </div>
      </header>

      <div className="space-y-4">
        <AnimatePresence>
          {logsWithPB.map((log) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-surface-elevated border border-zinc-800 rounded-lg p-5 group hover:border-zinc-700 transition-all relative overflow-hidden"
            >
              <div className="flex items-start justify-between relative z-10">
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-blue-500 uppercase tracking-[0.2em]">{log.muscleGroup}</span>
                    <span className="text-[10px] text-zinc-600 font-mono uppercase tracking-widest">
                      {log.timestamp ? format(log.timestamp.toMillis(), 'dd MMM yyyy // HH:mm:ss') : 'N/A'}
                    </span>
                  </div>
                  <h4 className="text-xl font-bold tracking-tight text-white uppercase">{log.exerciseName}</h4>
                </div>
                
                <button 
                  onClick={() => log.id && handleDelete(log.id)}
                  className="p-2 text-zinc-800 hover:text-red-500 transition-colors"
                  title="Wipe record"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 relative z-10">
                <div className="space-y-1">
                  <p className="text-[9px] text-zinc-500 uppercase font-black tracking-widest">Load</p>
                  <p className="text-2xl font-bold font-mono text-white leading-none">
                    {log.weight}<span className="text-[10px] text-zinc-500 ml-1">kg</span>
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[9px] text-zinc-500 uppercase font-black tracking-widest">Volume</p>
                  <p className="text-2xl font-bold font-mono text-white leading-none">
                    {log.reps}<span className="text-[10px] text-zinc-500 mx-1">×</span>{log.sets}
                  </p>
                </div>
                <div className="col-span-1 flex items-end gap-2 px-1">
                  {log.isWeightPB && (
                    <div className="flex items-center gap-1 bg-blue-600/10 text-blue-500 px-2 py-1 rounded border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.1)]">
                      <Trophy className="w-3 h-3" />
                      <span className="text-[8px] font-black uppercase tracking-[0.2em]">MAX_KG</span>
                    </div>
                  )}
                  {log.isVolumePB && (
                    <div className="flex items-center gap-1 bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded border border-emerald-500/20 shadow-[0_0_15px_rgba(34,197,94,0.1)]">
                      <Flame className="w-3 h-3" />
                      <span className="text-[8px] font-black uppercase tracking-[0.2em]">VOL_PB</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-800/50 flex justify-between items-center relative z-10">
                <div className="flex gap-6 text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
                  <div className="flex gap-2">
                    <span className="text-zinc-600">Calculated 1RM:</span>
                    <span className="text-zinc-300 font-mono">{Math.round(log.oneRepMax)}<span className="text-[8px] ml-0.5">kg</span></span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-zinc-600">Session Volume:</span>
                    <span className="text-zinc-300 font-mono">{log.volume}<span className="text-[8px] ml-0.5">kg</span></span>
                  </div>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[8px] font-mono text-zinc-700">
                  REF_ID: {log.id?.toUpperCase().slice(-8)}
                </div>
              </div>

              {/* Backing accent */}
              <div className="absolute top-0 left-0 w-1 h-full bg-blue-600 opacity-0 group-hover:opacity-100 transition-all" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
