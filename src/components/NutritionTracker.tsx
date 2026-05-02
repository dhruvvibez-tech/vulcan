import React, { useState, useRef } from 'react';
import { Camera, Upload, Send, Check, X, RefreshCw, ChevronRight, Activity, PieChart } from 'lucide-react';
import { analyzeFood, FoodAnalysis } from '../services/nutritionService';
import { db, handleFirestoreError, OperationType, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface NutritionTrackerProps {
  userId: string;
}

export default function NutritionTracker({ userId }: NutritionTrackerProps) {
  const [image, setImage] = useState<string | null>(null);
  const [context, setContext] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [editing, setEditing] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setAnalysis(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnalysis = async () => {
    if (!image) return;
    setAnalyzing(true);
    try {
      const res = await analyzeFood(image, context);
      setAnalysis(res);
    } catch (err) {
      alert("Analysis failed. Try a different image or clarify context.");
    } finally {
      setAnalyzing(false);
    }
  };

  const saveLog = async () => {
    if (!analysis) return;
    try {
      await addDoc(collection(db, 'nutrition'), {
        userId,
        foodName: analysis.foodName,
        calories: analysis.calories,
        protein: analysis.protein,
        carbs: analysis.carbs,
        fat: analysis.fat,
        description: context,
        timestamp: serverTimestamp()
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setImage(null);
        setAnalysis(null);
        setContext('');
      }, 2000);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'nutrition');
    }
  };

  const MacroTag = ({ label, value, color }: { label: string, value: number, color: string }) => (
    <div className={cn("px-3 py-2 rounded border bg-zinc-900/50 flex flex-col items-center min-w-[70px]", `border-${color}-500/20`)}>
      <span className={cn("text-[9px] font-black uppercase tracking-widest", `text-${color}-500`)}>{label}</span>
      <span className="text-sm font-bold text-white font-mono">{value}<span className="text-[10px] ml-0.5 opacity-50">g</span></span>
    </div>
  );

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end">
        <div className="space-y-1">
          <span className="text-xs font-medium text-blue-500 uppercase tracking-[0.2em]">Bio-Fuel Intake Sensor</span>
          <h2 className="text-3xl font-bold text-white leading-tight uppercase">Nutrition Capture</h2>
        </div>
        <div className="hidden sm:block text-right">
          <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">System Engine</p>
          <p className="text-sm font-mono text-emerald-400 uppercase tracking-tighter">Scanning Ready</p>
        </div>
      </header>

      <div className="bg-surface-elevated border border-zinc-800 rounded-lg p-6 md:p-8 space-y-8 relative overflow-hidden">
        {/* Decorator */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 -mr-16 -mt-16 rounded-full blur-3xl pointer-events-none" />

        {!analysis ? (
          <div className="space-y-6">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "w-full h-64 border-2 border-dashed border-zinc-800 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-500/50 transition-all group relative overflow-hidden",
                image ? "border-solid border-zinc-500" : ""
              )}
            >
              {image ? (
                <img src={image} alt="Food" className="w-full h-full object-cover" />
              ) : (
                <>
                  <div className="p-4 bg-zinc-900/50 rounded-full text-zinc-500 group-hover:text-blue-400 transition-colors">
                    <Camera className="w-8 h-8" />
                  </div>
                  <p className="mt-4 text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Deploy visual sensor</p>
                  <p className="text-[9px] text-zinc-700 font-mono mt-1">Tap to select or capture image</p>
                </>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageChange} 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] block">Tactical Context (Optional)</label>
              <textarea 
                value={context}
                onChange={e => setContext(e.target.value)}
                placeholder="LOAD ADDITIVES: PROTEIN POWDER, OLIVE OIL, SERVING COUNT..."
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded px-4 py-3 text-sm font-mono text-zinc-300 placeholder:text-zinc-700 focus:outline-none focus:border-blue-500/50 resize-none h-24"
              />
            </div>

            <button 
              onClick={startAnalysis}
              disabled={!image || analyzing}
              className="w-full py-4 bg-blue-600 disabled:opacity-50 text-white font-black text-xs uppercase tracking-[0.3em] rounded shadow-lg shadow-blue-500/10 hover:bg-blue-700 active:scale-[0.98] transition-all flex items-center justify-center gap-3"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Processing Scan...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Initiate AI Analysis
                </>
              )}
            </button>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="flex items-center gap-6">
              <div className="w-32 h-32 rounded-lg border border-zinc-800 overflow-hidden flex-shrink-0">
                <img src={image!} alt="Capt" className="w-full h-full object-cover" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-3 h-3 text-blue-500" />
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Identification Success</span>
                </div>
                {editing ? (
                  <input 
                    value={analysis.foodName}
                    onChange={e => setAnalysis({...analysis, foodName: e.target.value})}
                    className="bg-zinc-900 border border-blue-500/50 text-white font-bold uppercase tracking-tight px-2 py-1 rounded"
                  />
                ) : (
                  <h3 className="text-2xl font-bold text-white uppercase tracking-tight">{analysis.foodName}</h3>
                )}
                <div className="flex items-center gap-1">
                  <div className="h-1 w-24 bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500" 
                      style={{ width: `${analysis.confidence * 100}%` }} 
                    />
                  </div>
                  <span className="text-[8px] font-mono text-zinc-600 uppercase">Confidence {Math.round(analysis.confidence * 100)}%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
               <div className="col-span-1 p-4 bg-zinc-900/50 border border-blue-500/10 rounded-lg flex flex-col items-center">
                  <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Calories</span>
                  {editing ? (
                    <input 
                      type="number"
                      value={analysis.calories}
                      onChange={e => setAnalysis({...analysis, calories: Number(e.target.value)})}
                      className="w-full bg-zinc-800 text-center text-xl font-bold font-mono text-white mt-1 border-none outline-none"
                    />
                  ) : (
                    <span className="text-2xl font-bold text-white font-mono mt-1">{analysis.calories}<span className="text-[10px] ml-0.5 opacity-50 uppercase">kcal</span></span>
                  )}
               </div>
               <MacroTag label="Protein" value={analysis.protein} color="blue" />
               <MacroTag label="Carbs" value={analysis.carbs} color="emerald" />
               <MacroTag label="Fat" value={analysis.fat} color="amber" />
            </div>

            <div className="flex gap-4">
              <button 
                onClick={saveLog}
                disabled={success}
                className="flex-1 py-4 bg-emerald-600 text-white font-black text-xs uppercase tracking-[0.3em] rounded shadow-lg shadow-emerald-500/10 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
              >
                {success ? <Check className="w-5 h-5" /> : <Check className="w-4 h-4" />}
                {success ? 'Registry Synchronized' : 'Confirm & Archive'}
              </button>
              <button 
                onClick={() => setEditing(!editing)}
                className="px-6 border border-zinc-800 text-zinc-500 hover:text-white transition-colors flex items-center"
              >
                {editing ? <Check className="w-4 h-4" /> : <RefreshCw className="w-4 h-4" />}
              </button>
              <button 
                onClick={() => {setAnalysis(null); setImage(null);}}
                className="p-4 bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-red-500 rounded transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}
      </div>

      <div className="bg-blue-500/5 border border-blue-500/10 rounded-lg p-5 flex gap-4 items-center">
        <div className="p-2 bg-blue-500/20 rounded-full text-blue-400">
           <PieChart className="w-5 h-5" />
        </div>
        <div>
          <p className="text-[10px] font-bold text-white uppercase tracking-widest">Macronutrient Matrix</p>
          <p className="text-[11px] text-zinc-500">
            For advanced accuracy, provide specific portion details in context (e.g. "large apple" or "200g cooked weight").
          </p>
        </div>
      </div>
    </div>
  );
}
