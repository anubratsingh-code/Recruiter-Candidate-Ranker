import React, { useState, useEffect } from 'react';
import { X, Sparkles, AlertCircle, Award, CheckCircle2, Globe, Clock, MessageSquare, Terminal, RefreshCw, FileText } from 'lucide-react';
import { Candidate, AIVettingReport } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface CandidateDetailsModalProps {
  candidate: Candidate | null;
  onClose: () => void;
  jdText: string;
}

export const CandidateDetailsModal: React.FC<CandidateDetailsModalProps> = ({
  candidate,
  onClose,
  jdText,
}) => {
  const [report, setReport] = useState<AIVettingReport | null>(null);
  const [isVetting, setIsVetting] = useState(false);
  const [vettingError, setVettingError] = useState<string | null>(null);

  // Clear report when candidate changes
  useEffect(() => {
    setReport(null);
    setVettingError(null);
  }, [candidate]);

  if (!candidate) return null;

  const signals = candidate.redrob_signals;

  const runAiScreening = async () => {
    setIsVetting(true);
    setVettingError(null);
    try {
      const res = await fetch('/api/vet-candidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: candidate.candidate_id,
          jdText: jdText
        })
      });

      if (!res.ok) {
        throw new Error("Screening diagnostic returned state error.");
      }

      const data = await res.json();
      setReport(data);
    } catch (err: any) {
      setVettingError(err.message || "Failed to contact vetting system.");
    } finally {
      setIsVetting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-white border border-slate-200 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden"
        >
          {/* MODAL HEADER */}
          <div className="border-b border-slate-200 p-5 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center font-bold text-indigo-600 font-mono text-sm border border-indigo-100">
                {candidate.candidate_id.split('_')[1]?.substring(4) || "C"}
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  {candidate.profile.anonymized_name}
                  {signals.open_to_work_flag && (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold font-sans uppercase">
                      Active Seek
                    </span>
                  )}
                </h2>
                <p className="text-xs text-slate-500 font-medium">{candidate.profile.headline}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-800 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* TWO COLUMN MODAL CONTENT */}
          <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 min-h-0 bg-white">
            
            {/* LEFT COLUMN: RESUME METADATA */}
            <div className="lg:col-span-7 p-6 overflow-y-auto space-y-6 border-r border-slate-200">
              
              {/* TALENT EXECUTIVE BRIEF */}
              <div className="space-y-2">
                <h3 className="text-xs font-mono font-bold tracking-wider text-slate-400">EXECUTIVE BRIEF</h3>
                <p className="text-xs leading-relaxed text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-200 font-medium">
                  {candidate.profile.summary}
                </p>
              </div>

              {/* STATS MATRIX */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/55 p-4 rounded-xl border border-slate-200">
                <div className="text-center p-2 border-r border-slate-200">
                  <span className="text-[10px] font-mono text-slate-400 block mb-1">TENURE</span>
                  <span className="font-bold text-slate-950 text-sm font-sans">{candidate.profile.years_of_experience} Years</span>
                </div>
                <div className="text-center p-2 sm:border-r border-slate-200">
                  <span className="text-[10px] font-mono text-slate-400 block mb-1">LOCATION</span>
                  <span className="font-bold text-slate-950 text-sm truncate block px-2 font-sans">{candidate.profile.location}</span>
                </div>
                <div className="text-center p-2 border-r border-slate-200">
                  <span className="text-[10px] font-mono text-slate-400 block mb-1">WORK MODE</span>
                  <span className="font-bold text-emerald-600 text-sm capitalize font-sans">{signals.preferred_work_mode}</span>
                </div>
                <div className="text-center p-2">
                  <span className="text-[10px] font-mono text-slate-400 block mb-1">BUDGET MAX</span>
                  <span className="font-bold text-indigo-600 text-sm font-sans">{signals.expected_salary_range_inr_lpa.max} LPA</span>
                </div>
              </div>

              {/* TIMELINE - CAREER HISTORY */}
              <div className="space-y-4">
                <h3 className="text-xs font-mono font-bold tracking-wider text-slate-400">CAREER PATRON TIMELINE</h3>
                <div className="relative pl-4 space-y-5 border-l-2 border-slate-200 ml-2">
                  {candidate.career_history.map((job, idx) => (
                    <div key={idx} className="relative space-y-1">
                      <div className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-indigo-600 ring-4 ring-white" />
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-950">{job.title}</h4>
                        <span className="text-[10px] font-mono text-slate-500 font-semibold">
                          {job.start_date.split('-')[0]} - {job.end_date ? job.end_date.split('-')[0] : "Present"}
                        </span>
                      </div>
                      <p className="text-[11px] text-indigo-600 font-bold">
                        {job.company} · <span className="text-slate-550 font-normal">{job.industry} ({job.company_size})</span>
                      </p>
                      <p className="text-xs leading-relaxed text-slate-600">{job.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* SKILLS SECTOR */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-bold tracking-wider text-slate-400">PROFESSIONAL TOOLKIT</h3>
                <div className="flex flex-wrap gap-2">
                  {candidate.skills.map((skill, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex flex-col text-xs"
                    >
                      <span className="font-bold text-slate-900">{skill.name}</span>
                      <span className="text-[10px] text-slate-500 font-mono mt-0.5 capitalize">
                        {skill.proficiency} {skill.duration_months ? `· ${skill.duration_months} mo` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* EDUCATION MATRICES */}
              {candidate.education.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-mono font-bold tracking-wider text-slate-400">ACADEMIC FOUNDATIONS</h3>
                  <div className="grid grid-cols-1 gap-3">
                    {candidate.education.map((ed, idx) => (
                      <div key={idx} className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-slate-950">{ed.degree} in {ed.field_of_study}</h4>
                          <p className="text-[11px] text-slate-500 mt-0.5 font-medium">{ed.institution}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-0.5 rounded uppercase font-mono">
                            {ed.tier || "unknown"}
                          </span>
                          <p className="text-[10px] font-semibold font-mono text-slate-400 mt-1">{ed.start_year} - {ed.end_year}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: COGNITIVE SCREENER & VETTING */}
            <div className="lg:col-span-5 p-6 overflow-y-auto flex flex-col max-h-full space-y-5 bg-slate-50">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="text-xs font-mono font-bold tracking-wider text-slate-500 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  Gemini Recruiting Vet
                </h3>
              </div>

              {!report && !isVetting && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4">
                  <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center border border-indigo-100 shadow-xs">
                    <FileText className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-955">No active Screening Report</h4>
                    <p className="text-[11.5px] text-slate-500 mt-1 max-w-xs leading-relaxed">
                      Compare this candidate directly against your active parsed Job Description parameters to audit core technical alignment.
                    </p>
                  </div>
                  <button
                    onClick={runAiScreening}
                    className="bg-indigo-600 hover:bg-indigo-700 text-xs text-white font-semibold py-2.5 px-5 rounded-xl flex items-center gap-2 transition-colors cursor-pointer shadow-md shadow-indigo-100"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Verify Alignment Quality
                  </button>
                </div>
              )}

              {/* LOADING STATE */}
              {isVetting && (
                <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4">
                  <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
                  <div className="text-center font-sans">
                    <p className="text-xs text-slate-900 font-bold animate-pulse">Running Candidate Diagnostics...</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-1">Cross-referencing achievements logs & signal values</p>
                  </div>
                </div>
              )}

              {/* ERROR STATE */}
              {vettingError && (
                <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 text-red-650 mt-0.5 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-red-900">Diagnostic Failure</h4>
                    <p className="text-xs text-red-700 mt-1 leading-normal">{vettingError}</p>
                    <button
                      onClick={runAiScreening}
                      className="text-xs font-mono font-bold text-indigo-600 hover:underline mt-2 inline-block cursor-pointer"
                    >
                      Retry Analysis
                    </button>
                  </div>
                </div>
              )}

              {/* COMPLETED REPORT CARDS */}
              {report && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-5 text-slate-800"
                >
                  {/* OVERALL MATCHING RATING BADGE */}
                  <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center justify-between shadow-xs">
                    <div>
                      <span className="text-[10px] font-mono text-slate-400">RECOMMENDATION DIRECTIVE</span>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">{report.overallRecommendation}</h4>
                    </div>
                    <div className={`px-2.5 py-1 rounded text-xs font-bold font-mono ${
                      report.overallRecommendation === 'Strong Hire' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      report.overallRecommendation === 'Proceed to Screen' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' :
                      report.overallRecommendation === 'Reserve List' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {report.overallRecommendation.toUpperCase()}
                    </div>
                  </div>

                  {/* RECRUITER BRIEF */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono text-slate-400 font-bold block">EXECUTIVE COGNITIVE SUMMARY</span>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {report.executiveSummary}
                    </p>
                  </div>

                  {/* STRENGTHS */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-400 font-bold block">KEY CONTEXTUAL STRENGTHS</span>
                    <div className="space-y-1.5">
                      {report.strengths.map((str, idx) => (
                        <div key={idx} className="flex gap-2 text-xs text-slate-600">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{str}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ALIGNMENT GAPS / RED FLAGS */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-400 font-bold block">RELEVANCE GAPS / LOGISTICS RESTRICTIONS</span>
                    <div className="space-y-1.5">
                      {report.gaps.map((gap, idx) => (
                        <div key={idx} className="flex gap-2 text-xs text-slate-600 font-medium">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>{gap}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* TAILORED SCREENING QUESTIONS */}
                  <div className="space-y-3 pt-2">
                    <span className="text-[10px] font-mono text-slate-450 font-bold block">CUSTOM COGNITIVE SCREENER QUESTIONS</span>
                    <div className="space-y-3">
                      {report.screeningQuestions.map((q, idx) => (
                        <div key={idx} className="bg-white border border-slate-200 p-3.5 rounded-lg space-y-2 text-xs shadow-xs">
                          <div className="flex gap-2">
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                            <p className="font-bold text-slate-900 leading-snug">{q.question}</p>
                          </div>
                          <div className="bg-slate-50 p-2.5 rounded border border-slate-200 font-mono text-[10px] leading-relaxed text-slate-600 flex gap-1.5">
                            <Terminal className="w-3 h-3 text-indigo-500 shrink-0 mt-0.5" />
                            <div>
                              <span className="text-indigo-600 font-bold block mb-0.5">EXPERT MODEL ANSWERS CRITERIA</span>
                              {q.whatToLookFor}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* LOGISTICAL VERDICT */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-200">
                    <span className="text-[10px] font-mono text-slate-400 block font-bold">LOGISTICS MATRICES VERDICT</span>
                    <p className="text-xs text-slate-600 leading-normal">
                      {report.logisticsVerdict}
                    </p>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
