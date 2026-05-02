import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Split, Routine, MuscleGroup } from '../types';
import { calculate1RM, calculateVolume, cn } from '../lib/utils';
import { 
  FolderPlus, 
  Play, 
  Trash2, 
  Plus, 
  ChevronRight, 
  Activity,
  Save,
  Dumbbell,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface RoutineManagerProps {
  userId: string;
}

export default function RoutineManager({ userId }: RoutineManagerProps) {
  const [splits, setSplits] = useState<Split[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [showAddRoutine, setShowAddRoutine] = useState(false);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [routineExercises, setRoutineExercises] = useState<any[]>([]);
  
  const [activeTab, setActiveTab] = useState<'splits' | 'routines'>('routines');

  useEffect(() => {
    const qSplits = query(collection(db, 'splits'), where('userId', '==', userId));
    const qRoutines = query(collection(db, 'routines'), where('userId', '==', userId));

    const unsubSplits = onSnapshot(qSplits, (s) => 
      setSplits(s.docs.map(d => ({ id: d.id, ...d.data() } as Split)))
    );
    const unsubRoutines = onSnapshot(qRoutines, (s) => 
      setRoutines(s.docs.map(d => ({ id: d.id, ...d.data() } as Routine)))
    );

    return () => { unsubSplits(); unsubRoutines(); };
  }, [userId]);

  const addExerciseToTemplate = () => {
    setRoutineExercises([...routineExercises, { name: '', muscleGroup: MuscleGroup.OTHER, weight: 0, reps: 0, sets: 3 }]);
  };

  const saveRoutine = async () => {
    if (!newRoutineName || routineExercises.length === 0) return;
    try {
      await addDoc(collection(db, 'routines'), {
        userId,
        name: newRoutineName,
        exercises: routineExercises.map(e => ({
          name: e.name,
          muscleGroup: e.muscleGroup,
          defaultWeight: Number(e.weight),
          defaultReps: Number(e.reps),
          defaultSets: Number(e.sets)
        }))
      });
      setShowAddRoutine(false);
      setNewRoutineName('');
      setRoutineExercises([]);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'routines');
    }
  };

  const startRoutineAction = async (routine: Routine) => {
    // In a real app, this might start a live session timer.
    // Here we'll just indicate which routine is active.
    alert(`Protocol "${routine.name}" initiated. Use the Quick-Log below to record sets.`);
  };

  const deleteRoutine = async (id: string) => {
    if (confirm('Delete routine template?')) {
      await deleteDoc(doc(db, 'routines', id));
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end">
        <div className="space-y-1">
          <span className="text-xs font-medium text-blue-500 uppercase tracking-[0.2em]">Strategy & Assets</span>
          <h2 className="text-3xl font-bold text-white leading-tight uppercase">Routines & Splits</h2>
        </div>
        <button 
          onClick={() => setShowAddRoutine(true)}
          className="bg-blue-600 text-white p-2 rounded hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/10"
        >
          <Plus className="w-5 h-5" />
        </button>
      </header>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-zinc-800 pb-px">
        <button 
          onClick={() => setActiveTab('routines')}
          className={cn(
            "pb-4 text-[10px] font-bold uppercase tracking-[0.2em] transition-all border-b-2",
            activeTab === 'routines' ? "text-white border-blue-500" : "text-zinc-500 border-transparent hover:text-zinc-300"
          )}
        >
          Saved Routines
        </button>
        <button 
          onClick={() => setActiveTab('splits')}
          className={cn(
            "pb-4 text-[10px] font-bold uppercase tracking-[0.2em] transition-all border-b-2",
            activeTab === 'splits' ? "text-white border-blue-500" : "text-zinc-500 border-transparent hover:text-zinc-300"
          )}
        >
          Custom Splits
        </button>
      </div>

      <div className="space-y-4">
        <AnimatePresence>
          {showAddRoutine && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-surface-elevated border border-blue-500/20 rounded-lg p-6 space-y-6 overflow-hidden"
            >
               <div className="space-y-4">
                 <input 
                   value={newRoutineName}
                   onChange={e => setNewRoutineName(e.target.value)}
                   placeholder="ROUTINE NAME (e.g. UPPER BODY A)"
                   className="w-full bg-zinc-900 border border-zinc-800 rounded px-4 py-3 text-sm font-mono text-white outline-none focus:border-blue-500/50"
                 />
                 
                 <div className="space-y-3">
                   {routineExercises.map((ex, idx) => (
                     <div key={idx} className="grid grid-cols-2 gap-2 bg-zinc-900/50 p-3 rounded border border-zinc-800">
                       <input 
                         placeholder="Exercise"
                         value={ex.name}
                         onChange={e => {
                           const next = [...routineExercises];
                           next[idx].name = e.target.value;
                           setRoutineExercises(next);
                         }}
                         className="bg-transparent text-xs font-bold uppercase outline-none text-white"
                       />
                       <select 
                         value={ex.muscleGroup}
                         onChange={e => {
                           const next = [...routineExercises];
                           next[idx].muscleGroup = e.target.value;
                           setRoutineExercises(next);
                         }}
                         className="bg-transparent text-[10px] text-zinc-500 uppercase font-bold outline-none"
                       >
                         {Object.values(MuscleGroup).map(g => <option key={g} value={g}>{g}</option>)}
                       </select>
                     </div>
                   ))}
                   <button 
                    onClick={addExerciseToTemplate}
                    className="w-full py-2 border border-zinc-800 border-dashed rounded text-[10px] uppercase font-bold text-zinc-600 hover:text-zinc-400 hover:border-zinc-700 transition-all"
                   >
                     + Add Exercise Segment
                   </button>
                 </div>

                 <div className="flex gap-2">
                   <button 
                     onClick={saveRoutine}
                     className="flex-1 bg-blue-600 text-white text-[10px] font-bold uppercase tracking-widest py-3 rounded"
                   >
                     Commit Template
                   </button>
                   <button 
                     onClick={() => setShowAddRoutine(false)}
                     className="px-6 border border-zinc-800 text-[10px] font-bold uppercase text-zinc-500 rounded"
                   >
                     Cancel
                   </button>
                 </div>
               </div>
            </motion.div>
          )}
        </AnimatePresence>

        {activeTab === 'routines' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {routines.map(r => (
              <div key={r.id} className="bg-surface-elevated border border-zinc-800 rounded-lg p-5 group hover:border-blue-500/30 transition-all flex flex-col justify-between h-48">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-bold text-white uppercase leading-none">{r.name}</h3>
                    <button onClick={() => r.id && deleteRoutine(r.id)} className="text-zinc-800 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-2 font-mono uppercase tracking-widest">
                    {r.exercises.length} Exercises Sequence
                  </p>
                </div>
                
                <div className="flex flex-wrap gap-2 mt-4">
                  {r.exercises.slice(0, 3).map((e, idx) => (
                    <span key={idx} className="text-[9px] bg-zinc-900 border border-zinc-800 px-2 py-1 rounded text-zinc-400 font-bold uppercase">
                      {e.name}
                    </span>
                  ))}
                  {r.exercises.length > 3 && <span className="text-[9px] text-zinc-600 font-bold">+ {r.exercises.length - 3}</span>}
                </div>

                <button 
                  onClick={() => startRoutineAction(r)}
                  className="mt-4 w-full bg-blue-500/10 border border-blue-500/20 text-blue-500 py-2 rounded text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-blue-500 hover:text-white transition-all flex items-center justify-center gap-2"
                >
                  <Play className="w-3 h-3 fill-current" /> Initialize Protocol
                </button>
              </div>
            ))}
            {routines.length === 0 && (
              <div className="col-span-full py-12 text-center border border-zinc-800 border-dashed rounded-lg bg-surface-elevated/30">
                <Dumbbell className="w-8 h-8 text-zinc-800 mx-auto mb-3" />
                <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">No routines defined</p>
              </div>
            )}
          </div>
        )}

        {/* Similar grid for splits could be added here */}
      </div>
    </div>
  );
}
