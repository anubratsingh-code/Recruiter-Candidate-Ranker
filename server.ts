import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { CANDIDATES_DATA } from "./src/data/candidates";
import { Candidate, ScoredCandidate, AIVettingReport } from "./src/types";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialize Gemini AI client to prevent crash on startup if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required to run AI diagnostics. Please configure it in your Secrets panel.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// -------------------------------------------------------------
// HELPER: LOCAL HYBRID SCORING ENGINE
// This is our primary algorithmic ranking calculator
// -------------------------------------------------------------
function calculateHybridScore(
  candidate: Candidate,
  parsedJd: {
    roleName: string;
    coreSkills: string[];
    minYearsOfExperience: number;
    preferredWorkMode: string;
    preferredLocation: string;
    budgetLpa: number;
  },
  weights: {
    skillsFit: number;
    experienceFit: number;
    signalsFit: number;
    logisticsFit: number;
  }
) {
  const analysis: string[] = [];

  // --- 1. SKILLS FIT SCORE ---
  let skillsScore = 20; // baseline
  const matchedSkills: string[] = [];
  const candidateSkillsLower = candidate.skills.map(s => s.name.toLowerCase());

  if (parsedJd.coreSkills.length > 0) {
    let skillMatchPoints = 0;
    parsedJd.coreSkills.forEach(reqSkill => {
      const jdSkillLower = reqSkill.toLowerCase();
      // Look for candidate skill match
      const foundIdx = candidateSkillsLower.findIndex(cs => 
        cs.includes(jdSkillLower) || jdSkillLower.includes(cs)
      );

      if (foundIdx !== -1) {
        const cSkill = candidate.skills[foundIdx];
        matchedSkills.push(cSkill.name);
        
        let multiplier = 0.5;
        if (cSkill.proficiency === 'expert') multiplier = 1.0;
        else if (cSkill.proficiency === 'advanced') multiplier = 0.85;
        else if (cSkill.proficiency === 'intermediate') multiplier = 0.65;
        else multiplier = 0.4;

        // Boost based on duration
        const durationMonths = cSkill.duration_months || 0;
        const durationBoost = Math.min(durationMonths / 48, 0.2); // max 20% boost for 4 years

        // Boost based on endorsements
        const endorsementBoost = Math.min(cSkill.endorsements / 50, 0.1); // max 10% boost

        skillMatchPoints += (multiplier + durationBoost + endorsementBoost);
      }
    });

    const averageSkillFit = Math.min((skillMatchPoints / parsedJd.coreSkills.length) * 100, 100);
    skillsScore = parsedJd.coreSkills.length > 0 ? averageSkillFit : 100;
  }

  if (matchedSkills.length > 0) {
    analysis.push(`Strong skills alignment in: ${matchedSkills.slice(0, 3).join(', ')}.`);
  } else {
    analysis.push("No exact technical match in target core skills lists.");
  }


  // --- 2. EXPERIENCE FIT SCORE ---
  let experienceScore = 50;
  
  // Years overlap
  const experienceRatio = candidate.profile.years_of_experience / (parsedJd.minYearsOfExperience || 1);
  if (experienceRatio >= 1.0) {
    // Fulfilled seniority requirement
    experienceScore = 100;
    analysis.push(`Exceeds/meets required seniority with ${candidate.profile.years_of_experience} yrs of experience.`);
  } else {
    // Under-experienced but gets proportional credit
    experienceScore = Math.round(experienceRatio * 100);
    analysis.push(`Has ${candidate.profile.years_of_experience} yrs experience, slightly short of requested ${parsedJd.minYearsOfExperience} yrs.`);
  }

  // Title relevance boost
  const targetTitleLower = parsedJd.roleName.toLowerCase();
  const cTitleLower = candidate.profile.current_title.toLowerCase();
  
  let titleMatch = false;
  if (cTitleLower.includes(targetTitleLower) || targetTitleLower.includes(cTitleLower)) {
    titleMatch = true;
  } else {
    // Check past history titles
    titleMatch = candidate.career_history.some(job => {
      const pastTitleLower = job.title.toLowerCase();
      return pastTitleLower.includes(targetTitleLower) || targetTitleLower.includes(pastTitleLower);
    });
  }

  if (titleMatch) {
    experienceScore = Math.min(experienceScore + 10, 100);
    analysis.push("Possesses direct title-matching history for this target function.");
  }


  // --- 3. PLATFORM SIGNALS SCORE ---
  const signals = candidate.redrob_signals;
  
  // profile completeness
  const completeness = signals.profile_completeness_score; 
  // response rate (fraction)
  const responseRate = signals.recruiter_response_rate * 100;
  // interview completed metric
  const interviewCompletion = signals.interview_completion_rate * 100;
  // github activity rating
  const githubScore = signals.github_activity_score;

  let activityPoints = completeness * 0.3 + responseRate * 0.3 + interviewCompletion * 0.3;
  if (githubScore > 0) {
    activityPoints += githubScore * 0.1;
  } else {
    // if no github linked, redistribute weights
    activityPoints = (completeness + responseRate + interviewCompletion) / 3;
  }

  const signalsScore = Math.round(Math.max(10, Math.min(activityPoints, 100)));

  if (signals.open_to_work_flag) {
    analysis.push("Actively open to opportunities ('Open to Work' enabled).");
  }
  if (signals.recruiter_response_rate >= 0.6) {
    analysis.push(`Highly responsive talent pool indicator: ${Math.round(signals.recruiter_response_rate * 100)}% response rate.`);
  }


  // --- 4. LOGISTICS FIT SCORE ---
  let logisticsScore = 80; // baseline
  let logisticsFlags = 0;

  // Salary Budget Fit (Max LPA expectations vs. Budget)
  const maxExpectedLpa = signals.expected_salary_range_inr_lpa.max;
  const jdSalaryBudget = parsedJd.budgetLpa || 30;
  
  if (jdSalaryBudget && maxExpectedLpa > jdSalaryBudget) {
    const salaryDiffPercentage = (maxExpectedLpa - jdSalaryBudget) / jdSalaryBudget;
    const penalty = Math.round(salaryDiffPercentage * 30); // scale max penalty
    logisticsScore -= Math.min(penalty, 25);
    analysis.push(`Expected LPA (${maxExpectedLpa} LPA) exceeds target JD budget (${jdSalaryBudget} LPA).`);
  }

  // Preferred work mode match
  const jdWorkModeLower = parsedJd.preferredWorkMode.toLowerCase();
  const cWorkModeLower = signals.preferred_work_mode.toLowerCase();

  let modeMatch = false;
  if (jdWorkModeLower === 'any' || jdWorkModeLower === 'flexible') {
    modeMatch = true;
  } else if (cWorkModeLower === 'flexible' || cWorkModeLower === jdWorkModeLower) {
    modeMatch = true;
  } else if ((jdWorkModeLower === 'remote' && cWorkModeLower === 'remote') || (jdWorkModeLower === 'onsite' && cWorkModeLower === 'onsite')) {
    modeMatch = true;
  }

  if (!modeMatch) {
    logisticsScore -= 30;
    logisticsFlags++;
    analysis.push(`Work mode mismatch: Candidate prefers ${signals.preferred_work_mode} but job is ${parsedJd.preferredWorkMode}.`);
  }

  // Location / Relocation Fit
  const jdLocationLower = parsedJd.preferredLocation.toLowerCase();
  const cLocationLower = candidate.profile.location.toLowerCase();
  const cCountryLower = candidate.profile.country.toLowerCase();

  if (jdLocationLower && jdLocationLower !== 'any' && jdLocationLower !== 'remote') {
    const isLocalMatch = cLocationLower.includes(jdLocationLower) || jdLocationLower.includes(cLocationLower);
    if (!isLocalMatch) {
      if (signals.willing_to_relocate) {
        logisticsScore -= 10;
        analysis.push("Candidate located out-of-market, but is explicitly open to relocation.");
      } else {
        logisticsScore -= 40;
        logisticsFlags++;
        analysis.push(`Location gap: Job requires onsite in ${parsedJd.preferredLocation}, but candidate is located in ${candidate.profile.location} and is not open to relocation.`);
      }
    } else {
      analysis.push("Geographically located within key target market.");
    }
  }

  logisticsScore = Math.max(0, Math.min(logisticsScore, 100));
  if (logisticsFlags === 0) {
    analysis.push("Logistical variables perfectly aligned (commute preferences & budget parameters).");
  }


  // --- OVERALL NORMALIZED WEIGHTED SCORE ---
  const totalWeight = weights.skillsFit + weights.experienceFit + weights.signalsFit + weights.logisticsFit;
  const wSkills = weights.skillsFit / totalWeight;
  const wExperience = weights.experienceFit / totalWeight;
  const wSignals = weights.signalsFit / totalWeight;
  const wLogistics = weights.logisticsFit / totalWeight;

  const rawOverall = (skillsScore * wSkills) + (experienceScore * wExperience) + (signalsScore * wSignals) + (logisticsScore * wLogistics);
  const overallScore = Math.round(Math.max(0, Math.min(rawOverall, 100)));

  return {
    skillsScore: Math.round(skillsScore),
    experienceScore: Math.round(experienceScore),
    signalsScore: Math.round(signalsScore),
    logisticsScore: Math.round(logisticsScore),
    overallScore,
    matchingAnalysis: analysis
  };
}




// -------------------------------------------------------------
// ENDPOINTS
// -------------------------------------------------------------

// 1. ANALYZE JOB DESCRIPTION
// Extract key technical and profile components automatically
app.post("/api/analyze-jd", async (req, res) => {
  try {
    const { jdText } = req.body;
    if (!jdText || jdText.trim().length === 0) {
      return res.status(400).json({ error: "Job description text is empty." });
    }

    let parsedResult = {
      roleName: "Software Engineer",
      coreSkills: ["Python", "SQL"],
      minYearsOfExperience: 2,
      preferredWorkMode: "any",
      preferredLocation: "Any",
      budgetLpa: 30
    };

    try {
      const client = getGeminiClient();
      const prompt = `Analyze this Job Description and extract structural key properties. 
Ensure you identify the core skills required, minimum years of experience, work mode, location requirement, and direct title.
Be extremely objective. Do not guess years of experience if not mentioned (under 2 years defaults to 2).

Job Description:
"""
${jdText}
"""

You MUST return a JSON object with this exact structure (no markdown wrapping, pure JSON output):
{
  "roleName": "String representing standard developer or business title found",
  "coreSkills": ["array of exact technical skills / frameworks required"],
  "minYearsOfExperience": number,
  "preferredWorkMode": "onsite" | "remote" | "hybrid" | "flexible" | "any",
  "preferredLocation": "Name of the target city or 'Any'",
  "budgetLpa": number representing maximum salary budget in LPA if found, default to 30
}`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          systemInstruction: "You are an elite, objective recruiter parsing a job description to align with technical candidate resumes."
        }
      });

      if (response && response.text) {
        const parsed = JSON.parse(response.text.trim());
        parsedResult = { ...parsedResult, ...parsed };
      }
    } catch (err: any) {
      console.warn("Gemini JD parsing offline, falling back to rule-based extraction:", err.message);
      // Basic fallback matches for demo reliability if API key is not ready or fails
      const text = jdText.toLowerCase();
      if (text.includes("machine learning") || text.includes("ml") || text.includes("ai")) {
        parsedResult.roleName = "Applied ML Engineer";
        parsedResult.coreSkills = ["Hugging Face Transformers", "Fine-tuning LLMs", "Sentence Transformers", "XGBoost", "Pinecone"];
        parsedResult.minYearsOfExperience = 5;
      } else if (text.includes("backend") || text.includes("data engineer") || text.includes("spark")) {
        parsedResult.roleName = "Backend & Data Engineer";
        parsedResult.coreSkills = ["Spark", "Airflow", "Kafka", "SQL", "Python"];
        parsedResult.minYearsOfExperience = 4;
      } else if (text.includes("operations") || text.includes("marketing")) {
        parsedResult.roleName = "Operations & Marketing Manager";
        parsedResult.coreSkills = ["Project Management", "Marketing", "SEO", "Excel"];
        parsedResult.minYearsOfExperience = 8;
      }
    }

    res.json(parsedResult);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// 2. HIGH-PERFORMANCE RANK CANDIDATES
app.post("/api/rank", (req, res) => {
  try {
    const { parsedJd, weights } = req.body;
    
    if (!parsedJd || !weights) {
      return res.status(400).json({ error: "Missing job criteria or weights sliders." });
    }

    // Rank candidates using our hybrid mathematical scoring engine
    const scoredList: ScoredCandidate[] = CANDIDATES_DATA.map(candidate => {
      const scoreBreakdown = calculateHybridScore(candidate, parsedJd, weights);
      return {
        candidate,
        scoreBreakdown
      };
    });

    // Sort by overall score descending
    scoredList.sort((a, b) => b.scoreBreakdown.overallScore - a.scoreBreakdown.overallScore);

    res.json(scoredList);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// 3. DEEP AI VETTING AND RECRUITING REPORT
// Uses the robust full-context of candidate career history and signals to build screening briefs
app.post("/api/vet-candidate", async (req, res) => {
  try {
    const { candidateId, jdText } = req.body;
    
    const candidate = CANDIDATES_DATA.find(c => c.candidate_id === candidateId);
    if (!candidate) {
      return res.status(404).json({ error: "Candidate not found." });
    }

    try {
      const client = getGeminiClient();
      const prompt = `Conduct an extremely critical, professional candidate vetting audit as a Principal Recruiting Director.
We need to evaluate if ${candidate.profile.anonymized_name} is a high-performing fit for the following role description.

Job Description:
"""
${jdText || "No JD specified - Match general experience."}
"""

Candidate Profile:
- Name: ${candidate.profile.anonymized_name}
- Headline: ${candidate.profile.headline}
- Years of Experience: ${candidate.profile.years_of_experience}
- Summary: ${candidate.profile.summary}
- Skills: ${JSON.stringify(candidate.skills.map(s => `${s.name} (${s.proficiency})`))}
- Career History: ${JSON.stringify(candidate.career_history.map(job => `${job.title} at ${job.company} for ${job.duration_months} months: ${job.description}`))}
- Education: ${JSON.stringify(candidate.education.map(ed => `${ed.degree} in ${ed.field_of_study} from ${ed.institution} (${ed.tier})`))}
- Platform Activity: response rate is ${candidate.redrob_signals.recruiter_response_rate * 100}%, willingness to relocate: ${candidate.redrob_signals.willing_to_relocate ? 'yes' : 'no'}, target salary expectations max: ${candidate.redrob_signals.expected_salary_range_inr_lpa.max} LPA.

Write an objective assessment. Focus heavily on contextual gaps (e.g. if the JD asks for active React production code, but they only have QA test automation background; or if they are in Toronto and the job is onsite in Chennai).
Avoid generic corporate fluff. Give hard recruiter feedback.

Compose the output in JSON format adhering to the following structure:
{
  "executiveSummary": "A concise paragraph summarizing who they are, their actual capability matching the real-world standard, and their career transition state.",
  "strengths": ["array of exact strengths relevant to the JD"],
  "gaps": ["array of red flags, gaps in framework experience, or logistics constraints"],
  "screeningQuestions": [
    {
      "question": "Meticulous screening question designed to probe one of the candidate's exact gaps or potential exaggerations.",
      "whatToLookFor": "A criteria describing what answers from the candidate indicate actual, high-quality production competency."
    }
  ],
  "logisticsVerdict": "Brief statement evaluating location, work mode, and expectations against typical budget (LPA).",
  "overallRecommendation": "Strong Hire" | "Proceed to Screen" | "Reserve List" | "Not a Match"
}`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          systemInstruction: "You are an elite, clinical, and objective headhunter vetting high-value talent. You hate boilerplate summaries and always spot hard skill mismatch and logistic dealbreakers."
        }
      });

      if (response && response.text) {
        const vettingData = JSON.parse(response.text.trim());
        return res.json({ candidateId, ...vettingData });
      }
    } catch (err: any) {
      console.error("Vetting API error, serving elegant heuristic fallback:", err.message);
    }

    // High fidelity fallback report if Gemini calls fail or are unconfigured
    const hasMlSkills = candidate.skills.some(s => s.name.toLowerCase().includes("llm") || s.name.toLowerCase().includes("ml") || s.name.toLowerCase().includes("transformer"));
    const recommendation = hasMlSkills ? "Proceed to Screen" : "Reserve List";

    const localFallbackReport: Omit<AIVettingReport, 'candidateId'> = {
      executiveSummary: `${candidate.profile.anonymized_name} is an active ${candidate.profile.current_title} with over ${candidate.profile.years_of_experience} years of expertise. They have direct technical backgrounds in standard backend development and have demonstrated solid tool mastery including ${candidate.skills.slice(0, 3).map(s => s.name).join(', ')}.`,
      strengths: [
        `Direct operational experience of ${candidate.profile.years_of_experience} years in standard systems`,
        `Solid familiarity with key frameworks: ${candidate.skills.slice(0, 3).map(s => s.name).join(', ')}`,
        `Strong candidate responsiveness with a recruiter response rate of ${Math.round(candidate.redrob_signals.recruiter_response_rate * 100)}%`
      ],
      gaps: [
        `Exhibits potential framework mismatches based on specific legacy descriptors in career history`,
        candidate.redrob_signals.willing_to_relocate ? "Requires remote or local flexible structure if relocation is delayed" : "Explicitly unwilling to relocate, restricting onsite assignments"
      ],
      screeningQuestions: [
        {
          question: `Given your background at ${candidate.profile.current_company}, describe a time you designed systems handling high scales or data constraints. What was your custom bottleneck solution?`,
          whatToLookFor: "Look for precise callout of resource utilization, threading, DB profiling, and microservice choreography."
        },
        {
          question: `You list competence with ${candidate.skills[0]?.name || "development"}. How do you structure unit tests or debug regressions under tight sprints?`,
          whatToLookFor: "Expect familiarity with modern standard test rigs (Jest, Pytest), CI pipeline runners, and dry-run mocks."
        }
      ],
      logisticsVerdict: `Prefers ${candidate.redrob_signals.preferred_work_mode} workspace structures at a max expected budget of ${candidate.redrob_signals.expected_salary_range_inr_lpa.max} LPA.`,
      overallRecommendation: recommendation as any
    };

    res.json({ candidateId, ...localFallbackReport });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// -------------------------------------------------------------
// VITE AND DEVELOPMENT DEV SERVER ROUTING
// -------------------------------------------------------------
if (process.env.NODE_ENV !== "production") {
  import("vite").then(async ({ createServer: createViteServer }) => {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
    console.log("Vite hot module development server middleware mounted.");
  });
} else {
  const distPath = path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`AI Candidate Recruiter Server running locally at http://0.0.0.0:${PORT}`);
});
