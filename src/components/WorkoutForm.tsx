import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { MuscleGroup } from '../types';
import { calculate1RM, calculateVolume, cn } from '../lib/utils';
import { Plus, Check, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WorkoutFormProps {
  userId: string;
}

export default function WorkoutForm({ userId }: WorkoutFormProps) {
  const [exerciseName, setExerciseName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>(MuscleGroup.OTHER);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [sets, setSets] = useState('3');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exerciseName || !weight || !reps || !sets) return;

    setSubmitting(true);
    const weightNum = parseFloat(weight);
    const repsNum = parseInt(reps);
    const setsNum = parseInt(sets);

    try {
      await addDoc(collection(db, 'logs'), {
        userId,
        exerciseName,
        muscleGroup,
        weight: weightNum,
        reps: repsNum,
        sets: setsNum,
        timestamp: serverTimestamp(),
        oneRepMax: calculate1RM(weightNum, repsNum),
        volume: calculateVolume(weightNum, repsNum, setsNum)
      });

      setSuccess(true);
      setExerciseName('');
      setWeight('');
      setReps('');
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'logs');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end">
        <div className="space-y-1">
          <span className="text-xs font-medium text-blue-500 uppercase tracking-[0.2em]">Data Acquisition Unit</span>
          <h2 className="text-3xl font-bold text-white leading-tight uppercase">Log Set Entry</h2>
        </div>
        <div className="hidden sm:block text-right">
          <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">System Status</p>
          <p className="text-sm font-mono text-emerald-400 uppercase tracking-tighter">Ready for Input</p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="bg-surface-elevated border border-zinc-800 rounded-lg p-6 md:p-8 space-y-8 relative overflow-hidden">
        {/* Decorator */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 -mr-16 -mt-16 rounded-full blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Exercise Info */}
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] block">Exercise Name</label>
              <input
                type="text"
                required
                value={exerciseName}
                onChange={(e) => setExerciseName(e.target.value)}
                placeholder="LOAD EXERCISE IDENTIFIER..."
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded px-4 py-3 focus:outline-none focus:border-blue-500/50 text-white font-mono text-sm placeholder:text-zinc-700 transition-all shadow-inner"
              />
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] block">Target Muscle Group</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.values(MuscleGroup).map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setMuscleGroup(group)}
                    className={cn(
                      "py-2 px-1 text-[10px] font-bold rounded border transition-all uppercase tracking-tighter",
                      muscleGroup === group 
                        ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/20" 
                        : "bg-zinc-900/30 border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-400"
                    )}
                  >
                    {group}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Performance Data */}
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-3">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] block">Weight</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="0.0"
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded px-4 py-3 focus:outline-none focus:border-blue-500/50 text-white font-mono text-xl text-center md:text-left transition-all"
                  />
                  <span className="absolute right-3 bottom-3 text-[10px] text-zinc-600 font-mono">KG</span>
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] block">Reps</label>
                <input
                  type="number"
                  required
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  placeholder="0"
                  className="w-full bg-zinc-900/50 border border-zinc-800 rounded px-4 py-3 focus:outline-none focus:border-blue-500/50 text-white font-mono text-xl text-center md:text-left transition-all"
                />
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] block">Sets</label>
                <input
                  type="number"
                  required
                  value={sets}
                  onChange={(e) => setSets(e.target.value)}
                  placeholder="1"
                  className="w-full bg-zinc-900/50 border border-zinc-800 rounded px-4 py-3 focus:outline-none focus:border-blue-500/50 text-white font-mono text-xl text-center md:text-left transition-all"
                />
              </div>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 disabled:opacity-50 text-white font-bold py-4 rounded shadow-lg shadow-blue-500/10 hover:bg-blue-700 active:scale-[0.98] transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] text-xs"
              >
                {submitting ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : success ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <Plus className="w-5 h-5" />
                )}
                {submitting ? 'Processing...' : success ? 'Transaction Complete' : 'Transmit Record'}
              </button>
            </div>
          </div>
        </div>
      </form>

      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 justify-center text-emerald-400 text-[10px] font-bold uppercase tracking-[0.4em]"
          >
            <Check className="w-3 h-3" />
            Synchronized with cloud core
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-blue-500/5 border border-blue-500/10 rounded-lg p-5 flex gap-4 items-center">
        <div className="p-2 bg-blue-500/20 rounded-full text-blue-400">
           <AlertCircle className="w-5 h-5" />
        </div>
        <div>
          <p className="text-[10px] font-bold text-white uppercase tracking-widest">Protocol Advisory</p>
          <p className="text-[11px] text-zinc-500">
            For maximum intensity tracking, ensure your 1RM estimations are based on recent high-RPE sets.
          </p>
        </div>
      </div>
    </div>
  );
}
