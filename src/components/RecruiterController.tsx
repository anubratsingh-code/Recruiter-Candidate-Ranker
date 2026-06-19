import React from 'react';
import { Sparkles, Sliders, Briefcase, MapPin, DollarSign, Filter, Search, RotateCcw } from 'lucide-react';
import { MatchingWeights, FilterParams } from '../types';
import { JOB_PRESETS, JobPreset } from '../data/jobPresets';

interface RecruiterControllerProps {
  weights: MatchingWeights;
  setWeights: React.Dispatch<React.SetStateAction<MatchingWeights>>;
  filterParams: FilterParams;
  setFilterParams: React.Dispatch<React.SetStateAction<FilterParams>>;
  jdText: string;
  setJdText: (text: string) => void;
  onAnalyzeJd: () => void;
  isAnalyzing: boolean;
  onLoadPreset: (preset: JobPreset) => void;
}

export const RecruiterController: React.FC<RecruiterControllerProps> = ({
  weights,
  setWeights,
  filterParams,
  setFilterParams,
  jdText,
  setJdText,
  onAnalyzeJd,
  isAnalyzing,
  onLoadPreset,
}) => {
  const handleWeightChange = (key: keyof MatchingWeights, value: number) => {
    setWeights(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleFilterChange = (key: keyof FilterParams, value: any) => {
    setFilterParams(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const resetFilters = () => {
    setFilterParams({
      searchQuery: '',
      preferredWorkMode: 'any',
      country: 'any',
      minExperience: 0,
      openToWorkOnly: false,
      maxExpectedSalary: 100
    });
    setWeights({
      skillsFit: 35,
      experienceFit: 30,
      signalsFit: 20,
      logisticsFit: 15
    });
  };

  return (
    <div className="space-y-6">
      {/* PRESETS HEADER SELECTION */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <h2 className="text-sm font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            Recruiter Match Presets
          </h2>
          <span className="text-[10px] font-mono text-slate-400 select-none font-bold">COGNITIVE ENGINE v1.0</span>
        </div>
        <p className="text-xs text-slate-500 font-medium leading-relaxed">
          Select a template to configure job parameters and run direct cohort ranking:
        </p>
        <div className="grid grid-cols-1 gap-2 pt-1">
          {JOB_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => onLoadPreset(preset)}
              className="text-left text-xs bg-slate-50 border border-slate-200 hover:border-slate-300 py-2.5 px-3 rounded-lg flex flex-col transition-all cursor-pointer hover:bg-slate-100"
            >
              <span className="font-bold text-slate-900">{preset.title}</span>
              <span className="text-[10px] text-slate-500 font-mono mt-0.5 font-medium">
                Mode: {preset.preferredWorkMode.toUpperCase()} | Experience: {preset.minYearsOfExperience}+ yrs
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* JOB DESCRIPTION INPUT & AI EXTRACTOR */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <h2 className="text-sm font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-600" />
            AI Job Description Core Fit
          </h2>
        </div>
        <p className="text-xs text-slate-500 font-medium leading-relaxed">
          Paste a full Job Description. Our model parses it to extract exact variables and match candidates:
        </p>
        <textarea
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          placeholder="E.g. We are looking for an expert recommendation systems expert with solid Pinecone embeddings experience..."
          className="w-full h-32 text-xs bg-slate-50 text-slate-800 border border-slate-200 rounded-lg p-3 focus:outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-sans resize-none font-medium"
        />
        <button
          onClick={onAnalyzeJd}
          disabled={isAnalyzing || !jdText.trim()}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-xs text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-indigo-100"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isAnalyzing ? "AI Extracting Criteria..." : "AI Parse & Auto-Calibrate"}
        </button>
      </div>

      {/* RECRUITER SLIDERS (WEIGHTS) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <h2 className="text-sm font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-600" />
            Recruiter Preference Weightings
          </h2>
          <button 
            type="button"
            onClick={resetFilters} 
            className="text-[10px] text-slate-500 hover:text-slate-950 flex items-center gap-1 cursor-pointer transition-colors font-bold font-mono"
          >
            <RotateCcw className="w-2.5 h-2.5" /> Reset
          </button>
        </div>
        <p className="text-xs text-slate-500 font-medium leading-relaxed">
          Calibrate the matching weights. The system automatically recalculates scores:
        </p>

        <div className="space-y-4 pt-1">
          {/* SKILLS */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-650 font-semibold">Technical Skills Match</span>
              <span className="text-indigo-600 font-bold">{weights.skillsFit}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={weights.skillsFit}
              onChange={(e) => handleWeightChange('skillsFit', parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          {/* EXPERIENCE */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-650 font-semibold">Seniority & Title Relevance</span>
              <span className="text-indigo-600 font-bold">{weights.experienceFit}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={weights.experienceFit}
              onChange={(e) => handleWeightChange('experienceFit', parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          {/* SIGNALS */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-650 font-semibold">Platform Activity & Responsiveness</span>
              <span className="text-indigo-600 font-bold">{weights.signalsFit}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={weights.signalsFit}
              onChange={(e) => handleWeightChange('signalsFit', parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          {/* LOGISTICS */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-650 font-semibold">Logistics & Budget Fit</span>
              <span className="text-indigo-600 font-bold">{weights.logisticsFit}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={weights.logisticsFit}
              onChange={(e) => handleWeightChange('logisticsFit', parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <h2 className="text-sm font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Filter className="w-4 h-4 text-indigo-600" />
            Precise Cohort Filters
          </h2>
        </div>

        <div className="space-y-3">
          {/* SEARCH */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-slate-400 font-bold uppercase block">KEYWORD SEARCH</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-450 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={filterParams.searchQuery}
                onChange={(e) => handleFilterChange('searchQuery', e.target.value)}
                placeholder="Search name, skills, title..."
                className="w-full text-xs bg-slate-50 text-slate-800 border border-slate-200 rounded-lg py-2 pl-8 pr-3 focus:outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-medium"
              />
            </div>
          </div>

          {/* WORK MODE */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-slate-400 font-bold uppercase block">PREFERRED WORK MODE</label>
            <select
              value={filterParams.preferredWorkMode}
              onChange={(e) => handleFilterChange('preferredWorkMode', e.target.value)}
              className="w-full text-xs bg-slate-50 text-slate-800 border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-semibold cursor-pointer"
            >
              <option value="any">Any Work Mode</option>
              <option value="remote">Remote Only</option>
              <option value="hybrid">Hybrid Only</option>
              <option value="onsite">On-Site Only</option>
            </select>
          </div>

          {/* EXPERIENCE CHOOSE */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-mono text-slate-400 font-bold uppercase">
              <span>MINIMUM EXPERIENCE</span>
              <span className="text-indigo-600 font-bold">{filterParams.minExperience}+ yrs</span>
            </div>
            <input
              type="range"
              min="0"
              max="15"
              value={filterParams.minExperience}
              onChange={(e) => handleFilterChange('minExperience', parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          {/* SALARY CAP */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-mono text-slate-400 font-bold uppercase">
              <span>MAX EXPECTED SALARY</span>
              <span className="text-indigo-600 font-bold">{filterParams.maxExpectedSalary} LPA</span>
            </div>
            <input
              type="range"
              min="5"
              max="65"
              value={filterParams.maxExpectedSalary}
              onChange={(e) => handleFilterChange('maxExpectedSalary', parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          {/* OPEN TO WORK ONLY */}
          <div className="flex items-center gap-2.5 pt-1">
            <input
              type="checkbox"
              id="openToWorkOnly"
              checked={filterParams.openToWorkOnly}
              onChange={(e) => handleFilterChange('openToWorkOnly', e.target.checked)}
              className="w-4 h-4 rounded border-slate-350 bg-slate-50 text-indigo-600 focus:ring-indigo-500/20 cursor-pointer accent-indigo-600"
            />
            <label htmlFor="openToWorkOnly" className="text-xs text-slate-650 font-semibold select-none cursor-pointer">
              Only show <span className="font-bold text-emerald-600">Open to Work</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
