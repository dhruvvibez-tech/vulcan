/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  PlusCircle, 
  BarChart3, 
  History as HistoryIcon, 
  User, 
  TrendingUp, 
  LogOut,
  Dumbbell,
  Zap,
  Utensils
} from 'lucide-react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  User as FirebaseUser,
  signOut
} from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { auth } from './lib/firebase';
import { cn } from './lib/utils';
import WorkoutForm from './components/WorkoutForm';
import StrengthTrends from './components/StrengthTrends';
import VolumeVisualization from './components/VolumeVisualization';
import BodyMetrics from './components/BodyMetrics';
import HistoryList from './components/HistoryList';
import RoutineManager from './components/RoutineManager';
import QuickLog from './components/QuickLog';
import FrequencyAnalysis from './components/FrequencyAnalysis';
import NutritionTracker from './components/NutritionTracker';
import NutritionDashboard from './components/NutritionDashboard';

type Tab = 'log' | 'quick' | 'routines' | 'nutrition' | 'analysis' | 'metrics' | 'history';

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('log');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const login = () => {
    const provider = new GoogleAuthProvider();
    signInWithPopup(auth, provider);
  };

  const logout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-dark flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-brand-blue/20 border-t-brand-blue rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-surface-dark flex flex-col items-center justify-center p-4 text-white font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-8 max-w-sm"
        >
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-blue-600 rounded-lg flex items-center justify-center shadow-[0_0_40px_rgba(59,130,246,0.3)]">
              <Dumbbell className="w-8 h-8 text-white" />
            </div>
          </div>
          <div className="space-y-1">
            <h1 className="text-4xl font-bold tracking-tighter uppercase leading-none">FORGE</h1>
            <p className="text-[10px] text-zinc-500 uppercase tracking-[0.3em] font-bold">Strength OS v2.4</p>
          </div>
          <button
            id="login-button"
            onClick={login}
            className="w-full bg-blue-600 text-white font-bold py-4 rounded-md hover:bg-blue-700 transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-xs shadow-lg shadow-blue-500/10"
          >
            <User className="w-4 h-4" />
            Initialize System
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-surface-dark text-zinc-300 font-sans overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-surface-base border-r border-zinc-800 flex-col">
        <div className="p-6 border-b border-zinc-800">
          <div className="flex items-center gap-3 text-white mb-1">
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold italic text-lg shadow-sm">V</div>
            <h1 className="text-xl font-bold tracking-tight uppercase">Vulcan</h1>
          </div>
          <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Strength OS v2.4</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <NavButton 
            active={activeTab === 'log'} 
            onClick={() => setActiveTab('log')} 
            icon={<PlusCircle className="w-4 h-4" />} 
            label="Manual Log"
            isSidebar
          />
          <NavButton 
            active={activeTab === 'quick'} 
            onClick={() => setActiveTab('quick')} 
            icon={<Zap className="w-4 h-4" />} 
            label="Quick Log"
            isSidebar
          />
          <NavButton 
            active={activeTab === 'routines'} 
            onClick={() => setActiveTab('routines')} 
            icon={<Dumbbell className="w-4 h-4" />} 
            label="Routines"
            isSidebar
          />
          <NavButton 
            active={activeTab === 'nutrition'} 
            onClick={() => setActiveTab('nutrition')} 
            icon={<Utensils className="w-4 h-4" />} 
            label="Nutrition"
            isSidebar
          />
          <NavButton 
            active={activeTab === 'history'} 
            onClick={() => setActiveTab('history')} 
            icon={<HistoryIcon className="w-4 h-4" />} 
            label="History"
            isSidebar
          />
          <NavButton 
            active={activeTab === 'analysis'} 
            onClick={() => setActiveTab('analysis')} 
            icon={<BarChart3 className="w-4 h-4" />} 
            label="Analysis"
            isSidebar
          />
          <NavButton 
            active={activeTab === 'metrics'} 
            onClick={() => setActiveTab('metrics')} 
            icon={<TrendingUp className="w-4 h-4" />} 
            label="Body Metrics"
            isSidebar
          />
        </nav>

        <div className="p-6 border-t border-zinc-800">
          <div className="flex items-center gap-3">
            <img 
              src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
              className="w-8 h-8 rounded border border-zinc-700 p-0.5"
              alt="Profile"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate uppercase">{user.displayName || 'Operator'}</p>
              <button 
                onClick={logout}
                className="text-[10px] text-zinc-500 hover:text-red-400 transition-colors uppercase font-bold tracking-tighter"
              >
                Terminate Session
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden p-4 border-b border-zinc-800 flex items-center justify-between bg-surface-base">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center font-bold italic text-sm">V</div>
            <span className="font-bold tracking-tight text-white uppercase">Vulcan</span>
          </div>
          <button onClick={logout} className="p-2 text-zinc-500">
            <LogOut className="w-4 h-4" />
          </button>
        </header>

        {/* Content Wrapper */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
          <div className="max-w-5xl mx-auto w-full space-y-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'log' && <WorkoutForm userId={user.uid} />}
                {activeTab === 'quick' && <QuickLog userId={user.uid} />}
                {activeTab === 'routines' && <RoutineManager userId={user.uid} />}
                {activeTab === 'nutrition' && (
                  <div className="space-y-12">
                    <NutritionTracker userId={user.uid} />
                    <NutritionDashboard userId={user.uid} />
                  </div>
                )}
                {activeTab === 'analysis' && (
                  <div className="space-y-12">
                    <FrequencyAnalysis userId={user.uid} />
                    <StrengthTrends userId={user.uid} />
                    <VolumeVisualization userId={user.uid} />
                  </div>
                )}
                {activeTab === 'metrics' && <BodyMetrics userId={user.uid} />}
                {activeTab === 'history' && <HistoryList userId={user.uid} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Mobile Navigation */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 p-4 z-50 bg-surface-dark border-t border-zinc-800">
          <div className="flex items-center justify-around">
            <NavButton 
              active={activeTab === 'log'} 
              onClick={() => setActiveTab('log')} 
              icon={<PlusCircle className="w-5 h-5" />} 
              label="Log"
            />
            <NavButton 
              active={activeTab === 'quick'} 
              onClick={() => setActiveTab('quick')} 
              icon={<Zap className="w-5 h-5" />} 
              label="Quick"
            />
            <NavButton 
              active={activeTab === 'routines'} 
              onClick={() => setActiveTab('routines')} 
              icon={<Dumbbell className="w-5 h-5" />} 
              label="Plan"
            />
            <NavButton 
              active={activeTab === 'nutrition'} 
              onClick={() => setActiveTab('nutrition')} 
              icon={<Utensils className="w-5 h-5" />} 
              label="Eat"
            />
            <NavButton 
              active={activeTab === 'history'} 
              onClick={() => setActiveTab('history')} 
              icon={<HistoryIcon className="w-5 h-5" />} 
              label="Hist"
            />
          </div>
        </nav>
      </main>
    </div>
  );
}

function NavButton({ 
  active, 
  onClick, 
  icon, 
  label,
  isSidebar = false
}: { 
  active: boolean, 
  onClick: () => void, 
  icon: React.ReactNode, 
  label: string,
  isSidebar?: boolean
}) {
  if (isSidebar) {
    return (
      <button
        onClick={onClick}
        className={cn(
          "w-full px-4 py-2.5 rounded-md flex items-center gap-3 text-sm font-medium transition-all",
          active 
            ? "bg-zinc-800 text-white shadow-sm" 
            : "text-zinc-500 hover:bg-zinc-800/30 hover:text-zinc-300"
        )}
      >
        <div className={cn(
          "w-1.5 h-1.5 rounded-full transition-all",
          active ? "bg-blue-500 scale-100" : "bg-transparent scale-0"
        )} />
        {label}
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all",
        active ? "text-blue-500" : "text-zinc-500"
      )}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
    </button>
  );
}

