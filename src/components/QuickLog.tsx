import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { WorkoutLog, MuscleGroup, Routine } from '../types';
import { calculate1RM, calculateVolume, cn } from '../lib/utils';
import { 
  Zap, 
  ChevronRight, 
  Search, 
  Check, 
  FolderOpen,
  Dumbbell
} from 'lucide-react';

interface QuickLogProps {
  userId: string;
}

export default function QuickLog({ userId }: QuickLogProps) {
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [activeCategory, setActiveCategory] = useState<MuscleGroup | 'All'>(MuscleGroup.CHEST);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'logs'), where('userId', '==', userId));
    const qR = query(collection(db, 'routines'), where('userId', '==', userId));
    
    const unsub = onSnapshot(q, (s) => setLogs(s.docs.map(d => d.data() as WorkoutLog)));
    const unsubR = onSnapshot(qR, (s) => setRoutines(s.docs.map(d => d.data() as Routine)));
    
    return () => { unsub(); unsubR(); };
  }, [userId]);

  // Unique exercises from history or templates
  const exercisesByCategory = useMemo(() => {
    const map: Record<string, { name: string, muscleGroup: MuscleGroup, lastWeight: number, lastReps: number, lastSets: number }> = {};
    
    // Process templates first
    routines.forEach(r => {
      r.exercises.forEach(e => {
        if (!map[e.name]) {
          map[e.name] = { 
            name: e.name, 
            muscleGroup: e.muscleGroup as MuscleGroup, 
            lastWeight: e.defaultWeight, 
            lastReps: e.defaultReps, 
            lastSets: e.defaultSets 
          };
        }
      });
    });

    // Overwrite with most recent history
    logs.forEach(l => {
      const existing = map[l.exerciseName];
      // simplified: just take the one in the log if it exists as it's more recent
      map[l.exerciseName] = {
        name: l.exerciseName,
        muscleGroup: l.muscleGroup,
        lastWeight: l.weight,
        lastReps: l.reps,
        lastSets: l.sets
      };
    });

    return Object.values(map);
  }, [logs, routines]);

  const filteredExercises = useMemo(() => {
    if (activeCategory === 'All') return exercisesByCategory;
    return exercisesByCategory.filter(e => e.muscleGroup === activeCategory);
  }, [exercisesByCategory, activeCategory]);

  const quickAddSet = async (exercise: any) => {
    setSubmittingId(exercise.name);
    try {
      await addDoc(collection(db, 'logs'), {
        userId,
        exerciseName: exercise.name,
        muscleGroup: exercise.muscleGroup,
        weight: exercise.lastWeight,
        reps: exercise.lastReps,
        sets: 1, // Single set quick add
        timestamp: serverTimestamp(),
        oneRepMax: calculate1RM(exercise.lastWeight, exercise.lastReps),
        volume: calculateVolume(exercise.lastWeight, exercise.lastReps, 1)
      });
      setSuccessId(exercise.name);
      setTimeout(() => setSuccessId(null), 2000);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'logs');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h3 className="text-xl font-bold tracking-tight uppercase">Quick-Log Terminal</h3>
        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">One-click set registration</p>
      </div>

      <div className="bg-surface-elevated border border-zinc-800 rounded-lg overflow-hidden flex flex-col h-[500px]">
        {/* Category Selector */}
        <div className="flex border-b border-zinc-800 bg-surface-base">
          <div className="flex-1 overflow-x-auto scrollbar-hide flex">
            {['All', ...Object.values(MuscleGroup)].map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat as any)}
                className={cn(
                  "px-6 py-4 text-[10px] font-black uppercase tracking-widest whitespace-nowrap border-r border-zinc-800 transition-all",
                  activeCategory === cat ? "bg-zinc-800 text-blue-500" : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Exercise List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredExercises.map(ex => (
            <div key={ex.name} className="flex items-center justify-between p-3 bg-zinc-900/30 border border-transparent hover:border-zinc-800 rounded group transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-zinc-900 border border-zinc-800 rounded flex items-center justify-center">
                  <Dumbbell className="w-4 h-4 text-zinc-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-tight">{ex.name}</h4>
                  <p className="text-[9px] text-zinc-600 font-mono">LATEST: {ex.lastWeight}KG × {ex.lastReps}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => quickAddSet(ex)}
                  disabled={submittingId === ex.name}
                  className={cn(
                    "px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-2",
                    successId === ex.name 
                      ? "bg-emerald-500 text-white" 
                      : "bg-blue-600/10 text-blue-500 border border-blue-500/20 hover:bg-blue-500 hover:text-white"
                  )}
                >
                  {submittingId === ex.name ? (
                    <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : successId === ex.name ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Zap className="w-3 h-3 fill-current" />
                  )}
                  {successId === ex.name ? 'SYNCED' : 'LOG 1 SET'}
                </button>
              </div>
            </div>
          ))}

          {filteredExercises.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-zinc-700 p-8 text-center space-y-4">
              <FolderOpen className="w-8 h-8 opacity-20" />
              <p className="text-[10px] font-bold uppercase tracking-[0.2em]">Category Registry Empty</p>
              <p className="text-[11px] font-mono leading-relaxed max-w-[200px]">Perform baseline logs to populate local asset mapping.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
