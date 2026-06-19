export interface Profile {
  anonymized_name: string;
  headline: string;
  summary: string;
  location: string;
  country: string;
  years_of_experience: number;
  current_title: string;
  current_company: string;
  current_company_size: string;
  current_industry: string;
}

export interface CareerHistory {
  company: string;
  title: string;
  start_date: string;
  end_date: string | null;
  duration_months: number;
  is_current: boolean;
  industry: string;
  company_size: string;
  description: string;
}

export interface Education {
  institution: string;
  degree: string;
  field_of_study: string;
  start_year: number;
  end_year: number;
  grade?: string | null;
  tier?: 'tier_1' | 'tier_2' | 'tier_3' | 'tier_4' | 'unknown';
}

export interface Skill {
  name: string;
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  endorsements: number;
  duration_months?: number;
}

export interface Certification {
  name: string;
  issuer: string;
  year: number;
}

export interface Language {
  language: string;
  proficiency: 'basic' | 'conversational' | 'professional' | 'native';
}

export interface ExpectedSalaryRange {
  min: number;
  max: number;
}

export interface RedrobSignals {
  profile_completeness_score: number;
  signup_date: string;
  last_active_date: string;
  open_to_work_flag: boolean;
  profile_views_received_30d: number;
  applications_submitted_30d: number;
  recruiter_response_rate: number;
  avg_response_time_hours: number;
  skill_assessment_scores: Record<string, number>;
  connection_count: number;
  endorsements_received: number;
  notice_period_days: number;
  expected_salary_range_inr_lpa: ExpectedSalaryRange;
  preferred_work_mode: 'remote' | 'hybrid' | 'onsite' | 'flexible';
  willing_to_relocate: boolean;
  github_activity_score: number;
  search_appearance_30d: number;
  saved_by_recruiters_30d: number;
  interview_completion_rate: number;
  offer_acceptance_rate: number;
  verified_email: boolean;
  verified_phone: boolean;
  linkedin_connected: boolean;
}

export interface Candidate {
  candidate_id: string;
  profile: Profile;
  career_history: CareerHistory[];
  education: Education[];
  skills: Skill[];
  certifications: Certification[];
  languages: Language[];
  redrob_signals: RedrobSignals;
}

export interface MatchingWeights {
  skillsFit: number;       // Weight for skills matching (0 - 100)
  experienceFit: number;   // Weight for years of experience and titles (0 - 100)
  signalsFit: number;      // Weight for platform reliability signals (response rates, completeness, active) (0 - 100)
  logisticsFit: number;    // Weight for budget, location, relocation, and work mode (0 - 100)
}

export interface FilterParams {
  searchQuery: string;
  preferredWorkMode: string;
  country: string;
  minExperience: number;
  openToWorkOnly: boolean;
  maxExpectedSalary: number;
}

export interface ScoreBreakdown {
  skillsScore: number;
  experienceScore: number;
  signalsScore: number;
  logisticsScore: number;
  overallScore: number;
  matchingAnalysis: string[];
}

export interface ScoredCandidate {
  candidate: Candidate;
  scoreBreakdown: ScoreBreakdown;
}

export interface AIVettingReport {
  candidateId: string;
  executiveSummary: string;
  strengths: string[];
  gaps: string[];
  screeningQuestions: {
    question: string;
    whatToLookFor: string;
  }[];
  logisticsVerdict: string;
  overallRecommendation: 'Strong Hire' | 'Proceed to Screen' | 'Reserve List' | 'Not a Match';
}
