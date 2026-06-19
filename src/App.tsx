import React, { useState, useEffect } from 'react';
import { Sparkles, Users, UserCheck, AlertCircle, Compass, Play, Database, Check } from 'lucide-react';
import { Candidate, ScoredCandidate, MatchingWeights, FilterParams } from './types';
import { RecruiterController } from './components/RecruiterController';
import { CandidateRow } from './components/CandidateRow';
import { CandidateDetailsModal } from './components/CandidateDetailsModal';
import { JobPreset } from './data/jobPresets';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // --- STATE ---
  const [candidates, setCandidates] = useState<ScoredCandidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [jdText, setJdText] = useState("");
  const [isAnalyzingJd, setIsAnalyzingJd] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Active Job Criteria (automatically pre-populated by AI parse or Presets)
  const [parsedJd, setParsedJd] = useState({
    roleName: "Recommendation Systems Engineer",
    coreSkills: ["Pinecone", "Embeddings", "Information Retrieval", "Sentence Transformers", "Fine-tuning LLMs", "Milvus", "NLP"],
    minYearsOfExperience: 5,
    preferredWorkMode: "any",
    preferredLocation: "Any",
    budgetLpa: 55
  });

  // Recruiter Weight Sliders
  const [weights, setWeights] = useState<MatchingWeights>({
    skillsFit: 40,
    experienceFit: 25,
    signalsFit: 20,
    logisticsFit: 15
  });

  // Hard Filters
  const [filterParams, setFilterParams] = useState<FilterParams>({
    searchQuery: '',
    preferredWorkMode: 'any',
    country: 'any',
    minExperience: 0,
    openToWorkOnly: false,
    maxExpectedSalary: 100
  });

  // Initialize with initial defaults from Candidate Ranked Pool
  useEffect(() => {
    recalculateRanks();
  }, []);

  // --- RE-CALCULATE SCORING (AUTOMATIC TRIGGER ON PARAM CHANGES) ---
  // Using primitive dependency variables to prevent search re-render loops
  const skillsWeight = weights.skillsFit;
  const expWeight = weights.experienceFit;
  const signalsWeight = weights.signalsFit;
  const logisticsWeight = weights.logisticsFit;
  
  const targetRole = parsedJd.roleName;
  const targetSkillsRaw = JSON.stringify(parsedJd.coreSkills);
  const targetExp = parsedJd.minYearsOfExperience;
  const targetMode = parsedJd.preferredWorkMode;
  const targetLocation = parsedJd.preferredLocation;
  const targetBudget = parsedJd.budgetLpa;

  useEffect(() => {
    recalculateRanks();
  }, [
    skillsWeight, expWeight, signalsWeight, logisticsWeight,
    targetRole, targetSkillsRaw, targetExp, targetMode, targetLocation, targetBudget
  ]);

  const recalculateRanks = async () => {
    try {
      const res = await fetch('/api/rank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parsedJd,
          weights
        })
      });
      if (res.ok) {
        const scoredList = await res.json();
        setCandidates(scoredList);
      }
    } catch (err) {
      console.error("Failed to run local ranking score engine:", err);
    }
  };

  // --- AI JD COGNITIVE PARSER ---
  const handleAnalyzeJd = async () => {
    setIsAnalyzingJd(true);
    setAnalysisError(null);
    try {
      const res = await fetch('/api/analyze-jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jdText })
      });

      if (!res.ok) {
        throw new Error("AI JD Parsing failure.");
      }

      const parsedResult = await res.json();
      setParsedJd(parsedResult);
      
      // Auto-focus weights and trigger scoring
      setWeights({
        skillsFit: 45,
        experienceFit: 25,
        signalsFit: 15,
        logisticsFit: 15
      });
      
    } catch (err: any) {
      setAnalysisError(err.message || "Failed to analyze Job Description.");
    } finally {
      setIsAnalyzingJd(false);
    }
  };

  // --- LOAD TEMPLATE CONFIG PRESET ---
  const handleLoadPreset = (preset: JobPreset) => {
    setJdText(preset.description);
    setParsedJd({
      roleName: preset.roleName,
      coreSkills: preset.coreSkills,
      minYearsOfExperience: preset.minYearsOfExperience,
      preferredWorkMode: preset.preferredWorkMode,
      preferredLocation: preset.preferredLocation,
      budgetLpa: preset.budgetLpa
    });
    setWeights(preset.weights);
    setFilterParams((prev: FilterParams) => ({
      ...prev,
      minExperience: preset.minYearsOfExperience
    }));
  };

  // --- COMPUTE STATISTICS FOR MATCH POOL ---
  const overallAverages = candidates.length > 0 
    ? Math.round(candidates.reduce((acc: number, c: ScoredCandidate) => acc + c.scoreBreakdown.overallScore, 0) / candidates.length)
    : 0;

  const strongMatchesCount = candidates.filter((c: ScoredCandidate) => c.scoreBreakdown.overallScore >= 75).length;
  const activeSeekersCount = candidates.filter((c: ScoredCandidate) => c.candidate.redrob_signals.open_to_work_flag).length;

  // --- FILTER SCORING CANDIDATES (FRONTEND HOVER FILTERS) ---
  const filteredCandidates = candidates.filter(({ candidate }: ScoredCandidate) => {
    const signals = candidate.redrob_signals;
    
    // Keyword search match
    if (filterParams.searchQuery.trim().length > 0) {
      const query = filterParams.searchQuery.toLowerCase();
      const nameMatch = candidate.profile.anonymized_name.toLowerCase().includes(query);
      const headlineMatch = candidate.profile.headline.toLowerCase().includes(query);
      const companyMatch = candidate.profile.current_company.toLowerCase().includes(query);
      const skillsMatch = candidate.skills.some((s: any) => s.name.toLowerCase().includes(query));
      if (!nameMatch && !headlineMatch && !companyMatch && !skillsMatch) {
        return false;
      }
    }

    // Work Mode Match
    if (filterParams.preferredWorkMode !== 'any') {
      const preferredMode = filterParams.preferredWorkMode.toLowerCase();
      if (signals.preferred_work_mode.toLowerCase() !== preferredMode) {
        return false;
      }
    }

    // Min Experience
    if (candidate.profile.years_of_experience < filterParams.minExperience) {
      return false;
    }

    // Max LPA expected Salary Match
    if (signals.expected_salary_range_inr_lpa.max > filterParams.maxExpectedSalary) {
      return false;
    }

    // Open to work toggle
    if (filterParams.openToWorkOnly && !signals.open_to_work_flag) {
      return false;
    }

    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans select-none antialiased selection:bg-indigo-600 selection:text-white pb-10">
      
      {/* PREMIUM HEADER BRANDING */}
      <header className="h-16 border-b border-slate-200 bg-white sticky top-0 z-40 flex items-center justify-between px-4 md:px-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-white text-base shadow-sm shrink-0">
            R
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900 flex items-center gap-1.5 font-sans leading-none">
              Redrob Cognitive Recruiter
            </h1>
            <p className="text-[10.5px] text-slate-400 font-mono mt-0.5 uppercase tracking-wider">Neural Screening Platform</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg text-slate-600">
            <Database className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
            <span>50 Candidate Records Active</span>
          </div>
        </div>
      </header>

      {/* CORE WORKSPACE GRID */}
      <main className="max-w-7xl w-full mx-auto px-4 md:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COMPONENT: CONTROLS & WEIGHTS SLIDERS (4 COLS) */}
        <section className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          <RecruiterController
            weights={weights}
            setWeights={setWeights}
            filterParams={filterParams}
            setFilterParams={setFilterParams}
            jdText={jdText}
            setJdText={setJdText}
            onAnalyzeJd={handleAnalyzeJd}
            isAnalyzing={isAnalyzingJd}
            onLoadPreset={handleLoadPreset}
          />
        </section>

        {/* RIGHT COMPONENT: RANKINGS LIST & DETAILS PORTAL (8 COLS) */}
        <section className="lg:col-span-8 flex flex-col gap-6">
          
          {/* STATS BENTO BOARD */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* STAT CARD */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Average Fit</span>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-2xl font-black text-slate-900 font-sans">{overallAverages}%</span>
                <span className="text-[9px] text-indigo-600 font-mono font-bold bg-indigo-50 px-1 py-0.5 rounded">POOL AVG</span>
              </div>
            </div>

            {/* STAT CARD */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Strong Matches</span>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-2xl font-black text-emerald-600 font-sans">{strongMatchesCount}</span>
                <span className="text-[9px] text-emerald-600 font-mono font-bold bg-emerald-50 px-1 py-0.5 rounded">&gt;75% score</span>
              </div>
            </div>

            {/* STAT CARD */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Active Talent</span>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-2xl font-black text-sky-600 font-sans">{activeSeekersCount}</span>
                <span className="text-[9px] text-sky-600 font-mono font-bold bg-sky-50 px-1 py-0.5 rounded">seekers</span>
              </div>
            </div>

            {/* STAT CARD */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Parsed Target</span>
              <div className="flex items-baseline gap-1.5 mt-2 overflow-hidden truncate">
                <span className="text-xs font-bold text-slate-800 font-mono truncate">{parsedJd.roleName}</span>
              </div>
            </div>
          </div>

          {/* ACTIVE CRITERIA REPORT BADGE BAR */}
          <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center gap-3 flex-wrap shadow-xs">
            <span className="text-[10px] bg-indigo-50 text-indigo-600 border border-indigo-100 px-2.5 py-1 rounded font-mono uppercase font-black">
              CRITERIA
            </span>
            <div className="flex items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 flex-wrap">
              <span>🎯 Target Skill count: <strong className="text-slate-900 font-bold">{parsedJd.coreSkills.length}</strong></span>
              <span>💼 Required Exp: <strong className="text-slate-900 font-bold">{parsedJd.minYearsOfExperience}+ yrs</strong></span>
              <span>📍 Location: <strong className="text-slate-900 font-bold">{parsedJd.preferredLocation}</strong></span>
              <span>📡 Mode Limit: <strong className="text-slate-900 font-bold capitalize">{parsedJd.preferredWorkMode}</strong></span>
            </div>
            {analysisError && (
              <span className="text-xs text-red-600 flex items-center gap-1 font-bold font-mono">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Error loading criteria
              </span>
            )}
          </div>

          {/* CANDIDATES LIST HEADER */}
          <div className="flex items-center justify-between mt-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Scored Talent Stream
                <span className="text-xs font-mono text-slate-600 bg-slate-200/50 border border-slate-300/40 px-2.5 py-0.5 rounded-md font-bold">
                  {filteredCandidates.length} matches
                </span>
              </h2>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-mono font-semibold">SORTED BY COGNITIVE RANK</span>
            </div>
          </div>

          {/* CANDIDATES ITERATIVE STREAM */}
          <div className="flex flex-col gap-4">
            <AnimatePresence mode="popLayout">
              {filteredCandidates.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white border border-slate-200 rounded-2xl p-10 text-center flex flex-col items-center justify-center space-y-4 shadow-xs"
                >
                  <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center border border-slate-200">
                    <Compass className="w-6 h-6 text-slate-450" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-950">No candidates match current active parameters</h3>
                    <p className="text-[11.5px] text-slate-550 mt-1 max-w-sm mx-auto">
                      Adjust your weights sliders, reduce the experience filter limit, or search for other skills.
                    </p>
                  </div>
                </motion.div>
              ) : (
                filteredCandidates.map((scoped, idx) => (
                  <motion.div
                    key={scoped.candidate.candidate_id}
                    layoutId={scoped.candidate.candidate_id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: Math.min(idx * 0.05, 0.4) } }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <CandidateRow
                      scored={scoped}
                      onSelect={() => {
                        setSelectedCandidate(scoped.candidate);
                        setIsModalOpen(true);
                      }}
                      jdLocation={parsedJd.preferredLocation}
                      jdWorkMode={parsedJd.preferredWorkMode}
                    />
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* COGNITIVE SLIDE OVER VETTING MODAL */}
      {isModalOpen && (
        <CandidateDetailsModal
          candidate={selectedCandidate}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedCandidate(null);
          }}
          jdText={jdText || `Role Name: ${parsedJd.roleName}\nCore Skills: ${parsedJd.coreSkills.join(', ')}\nMin Experience: ${parsedJd.minYearsOfExperience}`}
        />
      )}
    </div>
  );
}
