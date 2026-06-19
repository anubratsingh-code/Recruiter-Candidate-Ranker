import React from 'react';
import { User, MapPin, DollarSign, Award, AlertCircle, Sparkles } from 'lucide-react';
import { ScoredCandidate } from '../types';

interface CandidateRowProps {
  scored: ScoredCandidate;
  onSelect: () => void;
  jdLocation: string;
  jdWorkMode: string;
}

export const CandidateRow: React.FC<CandidateRowProps> = ({
  scored,
  onSelect,
  jdLocation,
  jdWorkMode,
}) => {
  const { candidate, scoreBreakdown } = scored;
  const { overallScore, skillsScore, experienceScore, signalsScore, logisticsScore } = scoreBreakdown;

  // Compute logistics flags for easy alert display
  const signals = candidate.redrob_signals;
  const isModeMismatch = jdWorkMode !== 'any' && jdWorkMode !== 'flexible' && 
    signals.preferred_work_mode !== 'flexible' && signals.preferred_work_mode !== jdWorkMode;
  
  const isLocationMismatch = jdLocation && jdLocation !== 'any' && jdLocation !== 'remote' && 
    !candidate.profile.location.toLowerCase().includes(jdLocation.toLowerCase()) && 
    !jdLocation.toLowerCase().includes(candidate.profile.location.toLowerCase()) && 
    !signals.willing_to_relocate;

  const hasLogisticsAlert = isModeMismatch || isLocationMismatch;

  // Determine score color badge
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (score >= 60) return 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20';
    if (score >= 40) return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    return 'text-red-400 bg-red-500/10 border-red-500/20';
  };

  return (
    <div 
      onClick={onSelect}
      className={`border rounded-xl p-5 transition-all duration-200 cursor-pointer ${
        hasLogisticsAlert 
          ? 'bg-amber-50/20 border-amber-200 hover:border-amber-300 shadow-xs' 
          : 'bg-white border-slate-200 hover:border-slate-350 hover:shadow-md'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* AVATAR + BASIC INFO */}
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center font-bold text-indigo-700 font-mono text-sm border border-indigo-100 shrink-0">
            {candidate.candidate_id.split('_')[1]?.substring(4) || "C"}
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">{candidate.profile.anonymized_name}</h3>
              {signals.open_to_work_flag && (
                <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold font-sans">
                  Active
                </span>
              )}
              {hasLogisticsAlert && (
                <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded flex items-center gap-1 font-mono font-bold">
                  <AlertCircle className="w-2.5 h-2.5" /> Logistics Gap
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 truncate max-w-md font-medium">{candidate.profile.headline}</p>
            <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {candidate.profile.location}, {candidate.profile.country}
              </span>
              <span className="flex items-center gap-1 font-semibold">
                <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                Max: {signals.expected_salary_range_inr_lpa.max} LPA
              </span>
              <span className="flex items-center gap-1 capitalize font-semibold">
                <Award className="w-3.5 h-3.5 text-slate-400" />
                {signals.preferred_work_mode}
              </span>
            </div>
          </div>
        </div>

        {/* OVERALL MITIGATED COMPREHENSIVE SCORE BADGE */}
        <div className="flex items-center gap-4 shrink-0 sm:text-right">
          <div className="space-y-0.5">
            <span className="text-[10.5px] font-mono text-slate-400 font-bold uppercase tracking-wider block">Rank Score</span>
            <div className="flex items-center gap-2">
              <span className={`text-2xl font-black font-sans ${overallColorClass(scoreBreakdown.overallScore)}`}>
                {Math.round(scoreBreakdown.overallScore)}%
              </span>
            </div>
          </div>
          <div className="h-10 w-[1px] bg-slate-200 hidden sm:block"></div>
          <div className="hidden sm:block">
            <div className="text-xs text-slate-400 font-bold">Seniority</div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">{candidate.profile.years_of_experience} yrs</div>
          </div>
        </div>
      </div>

      {/* MATRIX SUBCOMPONENTS GRAPHIC PROGRESS LINES */}
      <div className="mt-4 pt-4 border-t border-slate-100/60 grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* SKILLS BAR */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono text-slate-400 font-bold">
            <span>TECHNICAL SKILLS</span>
            <span className="text-slate-800 font-extrabold">{skillsScore}%</span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-amber-500 rounded-full" style={{ width: `${skillsScore}%` }} />
          </div>
        </div>

        {/* EXPERIENCE BAR */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono text-slate-400 font-bold">
            <span>SENIORITY FIT</span>
            <span className="text-slate-800 font-extrabold">{experienceScore}%</span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${experienceScore}%` }} />
          </div>
        </div>

        {/* ENGAGEMENT BAR */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono text-slate-400 font-bold">
            <span>ENGAGEMENT</span>
            <span className="text-slate-800 font-extrabold">{signalsScore}%</span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-sky-500 rounded-full" style={{ width: `${signalsScore}%` }} />
          </div>
        </div>

        {/* LOGISTICS BAR */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono text-slate-400 font-bold">
            <span>LOGISTICS MATCH</span>
            <span className="text-slate-800 font-extrabold">{logisticsScore}%</span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${logisticsScore}%` }} />
          </div>
        </div>
      </div>

      {/* QUICK CHIPS (EXCEPT FOR LOGISTICS FLAGS WHICH SHOWS ALERTS) */}
      <div className="mt-3.5 flex flex-wrap gap-1.5 items-center">
        {candidate.skills.slice(0, 3).map((s, idx) => (
          <span key={idx} className="bg-slate-50 border border-slate-205 text-[10px] text-slate-650 px-2 py-0.5 rounded font-mono font-semibold uppercase">
            {s.name}
          </span>
        ))}
        {candidate.education[0]?.tier === 'tier_1' && (
          <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase">
            TIER 1 EDUCATION
          </span>
        )}
        {scoreBreakdown.matchingAnalysis.length > 0 && (
          <span className="text-[10px] text-slate-400 font-semibold ml-auto truncate max-w-sm hidden md:inline-block">
            📌 {scoreBreakdown.matchingAnalysis[0]}
          </span>
        )}
      </div>
    </div>
  );
};

// Heuristic score styling
function overallColorClass(score: number): string {
  if (score >= 80) return 'text-emerald-600';
  if (score >= 60) return 'text-indigo-600';
  if (score >= 40) return 'text-amber-600';
  return 'text-red-550';
}
