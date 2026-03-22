import { useState, useEffect } from 'react';
import { Sun, Moon, Plus, Droplet, Flame, Settings, ChevronLeft, ChevronRight, Minus, X } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Button } from './components/Button';
import { Input } from './components/Input';
import { Card, CardHeader, CardTitle, CardContent } from './components/Card';
import { Label } from './components/Label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './components/Dialog';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const formatDate = (dateStr) => {
  const date   = new Date(dateStr + 'T12:00:00');        // avoid timezone shift
  const today  = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (dateStr === today.toISOString().split('T')[0])     return 'Today';
  if (dateStr === yesterday.toISOString().split('T')[0]) return 'Yesterday';

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const getLast14Days = () => {
  const dates = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
};

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

export default function App() {
  // ---- state ----
  const [entries,  setEntries ]  = useState({});
  const [goals,    setGoals   ]  = useState({ calories: 2000, water: 2000 });
  const [theme,    setTheme   ]  = useState('dark');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const [calorieInput,     setCalorieInput    ] = useState('');
  const [waterInput,       setWaterInput      ] = useState('');
  const [calorieGoalInput, setCalorieGoalInput] = useState('');
  const [waterGoalInput,   setWaterGoalInput  ] = useState('');
  const [settingsOpen,     setSettingsOpen    ] = useState(false);
  const [dataLoaded,       setDataLoaded      ] = useState(false);

  // ---- persistence via Electron IPC ----
  useEffect(() => {
    (async () => {
      if (window.electronAPI) {
        const data = await window.electronAPI.loadData();
        if (data) {
          setEntries(data.entries || {});
          setGoals(data.goals || { calories: 2000, water: 2000 });
          setTheme(data.theme || 'dark');
        }
      }
      setDataLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!dataLoaded) return;                               // don't overwrite on first render
    const data = { entries, goals, theme };
    if (window.electronAPI) {
      window.electronAPI.saveData(data);
    }
  }, [entries, goals, theme, dataLoaded]);

  // Apply .dark class to <html> so Tailwind dark-variant tokens resolve
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // ---- derived ----
  const selectedEntry = entries[selectedDate] || { calories: 0, water: 0 };
  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  // ---- mutators ----
  const addCalories = () => {
    const value = parseInt(calorieInput);
    if (isNaN(value)) return;
    setEntries(prev => ({
      ...prev,
      [selectedDate]: {
        calories: (prev[selectedDate]?.calories || 0) + value,
        water:     prev[selectedDate]?.water || 0,
      },
    }));
    setCalorieInput('');
  };

  const addWater = () => {
    const value = parseInt(waterInput);
    if (isNaN(value)) return;
    setEntries(prev => ({
      ...prev,
      [selectedDate]: {
        calories: prev[selectedDate]?.calories || 0,
        water:   (prev[selectedDate]?.water || 0) + value,
      },
    }));
    setWaterInput('');
  };

  const subtractCalories = () => {
    const value = parseInt(calorieInput);
    if (isNaN(value)) return;
    setEntries(prev => ({
      ...prev,
      [selectedDate]: {
        calories: Math.max(0, (prev[selectedDate]?.calories || 0) - value),
        water:     prev[selectedDate]?.water || 0,
      },
    }));
    setCalorieInput('');
  };

  const subtractWater = () => {
    const value = parseInt(waterInput);
    if (isNaN(value)) return;
    setEntries(prev => ({
      ...prev,
      [selectedDate]: {
        calories: prev[selectedDate]?.calories || 0,
        water:   Math.max(0, (prev[selectedDate]?.water || 0) - value),
      },
    }));
    setWaterInput('');
  };

  const updateCalorieGoal = () => {
    const value = parseInt(calorieGoalInput);
    if (!isNaN(value) && value > 0) {
      setGoals(prev => ({ ...prev, calories: value }));
      setCalorieGoalInput('');
      setSettingsOpen(false);
    }
  };

  const updateWaterGoal = () => {
    const value = parseInt(waterGoalInput);
    if (!isNaN(value) && value > 0) {
      setGoals(prev => ({ ...prev, water: value }));
      setWaterGoalInput('');
      setSettingsOpen(false);
    }
  };

  const goToPreviousDay = () => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const goToNextDay = () => {
    if (isToday) return;
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  // ---- stats ----
  const calculateCalorieDeficitExcess = () => {
    let total = 0;

    const today = new Date();
    for (let i = 0; ; i++) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const key = d.toISOString().split('T')[0];

      const entry = entries[key];
      if (!entry || entry.calories === 0) break;

      total += goals.calories - entry.calories;
    }

    return total;
  };

  const calculateAverageWater = () => {
    let total = 0;
    let days = 0;

    const today = new Date();
    for (let i = 0; ; i++) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const key = d.toISOString().split('T')[0];

      const entry = entries[key];
      if (!entry || entry.water === 0) break;

      total += entry.water;
      days++;
    }

    if (days === 0) return '0.00';
    return (total / days / 1000).toFixed(2);
  };

  // ---- chart data ----
  const getChartData = () =>
    getLast14Days().map((date) => ({
      date: new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      calories: entries[date]?.calories || 0,
      water:    entries[date]?.water    || 0,
    }));

  const deficitExcess = calculateCalorieDeficitExcess();
  const avgWater      = calculateAverageWater();
  const chartData     = getChartData();

  // ---- theme helpers ----
  const bgClass         = '';
  const cardBgClass     = theme === 'dark' ? 'bg-[#212121]/75 border-[#212121]/50' : 'bg-white/65 border-gray-300/50';
  const settingsBgClass = theme === 'dark' ? 'bg-[#212121]/95 border-[#212121]/50' : 'bg-white/85 border-gray-300/50';
  const textClass       = theme === 'dark' ? 'text-white' : 'text-gray-900';
  const mutedTextClass  = theme === 'dark' ? 'text-gray-500' : 'text-gray-600';

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className={`min-h-screen ${bgClass} ${textClass} flex items-center justify-center transition-colors duration-300`}
         style={{ WebkitAppRegion: 'no-drag' }}   // default: allow clicks
    >
      {/* Invisible drag handle across the very top */}
      <div style={{ WebkitAppRegion: 'drag', position: 'fixed', top: 0, left: 0, right: 0, height: '28px', zIndex: 100 }} />

      <div className="w-full max-w-xl p-6">
        {/* ---- Header ---- */}
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-light"></h1>
          <div className="flex gap-2">
            {/* Settings dialog */}
            <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon"
                  className={`${cardBgClass} border hover:bg-orange-500/20 h-8 w-8`}>
                  <Settings className="h-4 w-4 text-orange-500" />
                </Button>
              </DialogTrigger>
              <DialogContent className={`${settingsBgClass} ${textClass} border`}>
                <DialogHeader>
                  <DialogTitle className={textClass}>Daily Goals</DialogTitle>
                  <DialogDescription className={mutedTextClass}>
                    Set your daily calorie and water intake goals.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  {/* Calorie goal */}
                  <div>
                    <Label className={`${mutedTextClass} text-xs mb-2 block`}>Calorie Goal (kcal)</Label>
                    <div className="flex gap-2">
                      <Input type="number" placeholder={goals.calories.toString()}
                        value={calorieGoalInput}
                        onChange={(e) => setCalorieGoalInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && updateCalorieGoal()}
                        className={`${cardBgClass} border ${textClass}`} />
                      <Button onClick={updateCalorieGoal} className="bg-orange-500 hover:bg-orange-600 text-white">Set</Button>
                    </div>
                  </div>
                  {/* Water goal */}
                  <div>
                    <Label className={`${mutedTextClass} text-xs mb-2 block`}>Water Goal (ml)</Label>
                    <div className="flex gap-2">
                      <Input type="number" placeholder={goals.water.toString()}
                        value={waterGoalInput}
                        onChange={(e) => setWaterGoalInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && updateWaterGoal()}
                        className={`${cardBgClass} border ${textClass}`} />
                      <Button onClick={updateWaterGoal} className="bg-orange-500 hover:bg-orange-600 text-white">Set</Button>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Theme toggle */}
            <Button variant="ghost" size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={`${cardBgClass} border hover:bg-orange-500/20 h-8 w-8`}>
              {theme === 'dark'
                ? <Sun className="h-4 w-4 text-orange-500" />
                : <Moon className="h-4 w-4 text-orange-500" />}
            </Button>

            {/* Close button */}
            <Button variant="ghost" size="icon"
              onClick={() => window.electronAPI && window.electronAPI.closeWindow()}
              className={`${cardBgClass} border hover:bg-red-500/20 h-8 w-8`}>
              <X className="h-4 w-4 text-red-400" />
            </Button>
          </div>
        </div>

        {/* ---- Date Navigation ---- */}
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="icon" onClick={goToPreviousDay}
            className={`${cardBgClass} border hover:bg-orange-500/20 h-8 w-8`}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className={`text-sm text-gray-800`}>{formatDate(selectedDate)}</span>
          <Button variant="ghost" size="icon" onClick={goToNextDay} disabled={isToday}
            className={`${cardBgClass} border hover:bg-orange-500/20 h-8 w-8 disabled:opacity-30`}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* ---- Calories & Water cards ---- */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          {/* Calories */}
          <Card className={`${cardBgClass} border backdrop-blur-sm`}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-orange-500 text-base">
                <Flame className="h-4 w-4" /> Calories
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* progress bar */}
              <div>
                <div className="flex justify-between items-baseline mb-1">
                  <span className="text-2xl font-light">{selectedEntry.calories}</span>
                  <span className={`${mutedTextClass} text-xs`}>/ {goals.calories}</span>
                </div>
                <div className="w-full h-1.5 bg-[#6e6e6e]/30 rounded-full overflow-hidden">
                  <div className="h-full bg-orange-500 transition-all duration-300"
                    style={{ width: `${Math.min((selectedEntry.calories / goals.calories) * 100, 100)}%` }} />
                </div>
              </div>

              {/* input row */}
              <div className="flex gap-1">
                <Input type="number" placeholder="Add"
                  value={calorieInput}
                  onChange={(e) => setCalorieInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCalories()}
                  className={`${cardBgClass} border ${textClass} h-8 text-sm`} />
                <Button onClick={addCalories}  className="bg-orange-500 hover:bg-orange-600 text-white h-8 w-8 p-0">
                  <Plus className="h-3 w-3" />
                </Button>
                <Button onClick={subtractCalories} variant="outline"
                  className={`${cardBgClass} border hover:bg-orange-500/20 h-8 w-8 p-0`}>
                  <Minus className="h-3 w-3 text-orange-500" />
                </Button>
              </div>

              {/* deficit / excess */}
              <div className="pt-2 border-t border-[#404040]/30">
                <div className={`text-xs ${mutedTextClass}`}>Total Saved / Exceeded</div>
                <div className={`text-lg font-light ${deficitExcess >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {deficitExcess >= 0 ? '+' : ''}{deficitExcess}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Water */}
          <Card className={`${cardBgClass} border backdrop-blur-sm`}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-orange-500 text-base">
                <Droplet className="h-4 w-4" /> Water
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* progress bar */}
              <div>
                <div className="flex justify-between items-baseline mb-1">
                  <span className="text-2xl font-light">{selectedEntry.water}</span>
                  <span className={`${mutedTextClass} text-xs`}>/ {goals.water} ml</span>
                </div>
                <div className="w-full h-1.5 bg-[#6e6e6e]/30 rounded-full overflow-hidden">
                  <div className="h-full bg-orange-500 transition-all duration-300"
                    style={{ width: `${Math.min((selectedEntry.water / goals.water) * 100, 100)}%` }} />
                </div>
              </div>

              {/* input row */}
              <div className="flex gap-1">
                <Input type="number" placeholder="Add ml"
                  value={waterInput}
                  onChange={(e) => setWaterInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addWater()}
                  className={`${cardBgClass} border ${textClass} h-8 text-sm`} />
                <Button onClick={addWater} className="bg-orange-500 hover:bg-orange-600 text-white h-8 w-8 p-0">
                  <Plus className="h-3 w-3" />
                </Button>
                <Button onClick={subtractWater} variant="outline"
                  className={`${cardBgClass} border hover:bg-orange-500/20 h-8 w-8 p-0`}>
                  <Minus className="h-3 w-3 text-orange-500" />
                </Button>
              </div>

              {/* average */}
              <div className="pt-2 border-t border-[#404040]/30">
                <div className={`text-xs ${mutedTextClass}`}>Average per Day</div>
                <div className="text-lg font-light text-orange-500">{avgWater} L</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ---- Chart ---- */}
        <Card className={`${cardBgClass} border backdrop-blur-sm`}>
          <CardHeader className="pb-2">
            <CardTitle className={`${textClass} text-base`}>Last 14 Days</CardTitle>
          </CardHeader>
          <CardContent>
            {dataLoaded && (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#404040' : '#d1d5db'} />
                  <XAxis dataKey="date" stroke="#6b7280" style={{ fontSize: '10px' }} />
                  <YAxis stroke="#6b7280" style={{ fontSize: '10px' }} />
                  <Tooltip contentStyle={{
                    backgroundColor: theme === 'dark' ? 'rgba(42,42,42,0.95)' : 'rgba(255,255,255,0.95)',
                    border: `1px solid ${theme === 'dark' ? '#404040' : '#d1d5db'}`,
                    borderRadius: '6px',
                    color: theme === 'dark' ? '#fff' : '#000',
                    fontSize: '12px',
                  }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="calories" stroke="#f97316" strokeWidth={2}
                    dot={{ fill: '#f97316', r: 3 }} name="Calories (kcal)" />
                  <Line type="monotone" dataKey="water" stroke="#6b7280" strokeWidth={2}
                    dot={{ fill: '#6b7280', r: 3 }} name="Water (ml)" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}