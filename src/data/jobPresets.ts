export interface JobPreset {
  id: string;
  title: string;
  description: string;
  roleName: string;
  coreSkills: string[];
  minYearsOfExperience: number;
  preferredWorkMode: 'remote' | 'hybrid' | 'onsite' | 'flexible' | 'any';
  preferredLocation: string;
  budgetLpa: number;
  weights: {
    skillsFit: number;
    experienceFit: number;
    signalsFit: number;
    logisticsFit: number;
  };
}

export const JOB_PRESETS: JobPreset[] = [
  {
    id: "ml-engineer",
    title: "Senior Applied ML & Search Engineer",
    description: "Looking for an expert AI/ML Engineer who has built large-scale semantic vector retrieval models, recommendation systems, and worked actively with embeddings. Must have experience with Pinecone, FAISS, sentence transformers, Milvus, and fine-tuning LLMs. Production scale experience (Swiggy/Zomato level) is highly desirable.",
    roleName: "Recommendation Systems Engineer",
    coreSkills: ["Pinecone", "Embeddings", "Information Retrieval", "Sentence Transformers", "Fine-tuning LLMs", "Milvus", "NLP"],
    minYearsOfExperience: 5,
    preferredWorkMode: "remote",
    preferredLocation: "Any",
    budgetLpa: 50,
    weights: {
      skillsFit: 40,
      experienceFit: 25,
      signalsFit: 20,
      logisticsFit: 15
    }
  },
  {
    id: "data-backend",
    title: "Distributed Data & Cloud Engineer",
    description: "Seeking a hybrid Software Engineer with a deep comfort zone in backend infrastructure, distributed stream grids, and big data pipelines. Must be hands-on with Apache Kafka, Spark Streaming, dbt, Airflow, and Postgres/Snowflake inside AWS/GCP environments. Will build scalable feature store backends adjacent to model execution tiers.",
    roleName: "Backend Engineer",
    coreSkills: ["Spark", "Airflow", "Kafka", "SQL", "Data Pipelines", "PostgreSQL", "dbt", "AWS"],
    minYearsOfExperience: 4,
    preferredWorkMode: "hybrid",
    preferredLocation: "Hyderabad",
    budgetLpa: 30,
    weights: {
      skillsFit: 35,
      experienceFit: 35,
      signalsFit: 15,
      logisticsFit: 15
    }
  },
  {
    id: "ops-manager",
    title: "Operations & Business Strategy Lead",
    description: "Seeking a senior Operations or Project Manager with 10+ years of high-ownership metrics scaling, people leadership, and marketing seo transformation workflows. Ideal candidates have managed SLA tickets, owned full brand close cycles, managed massive customer relations, and demonstrated strong process discipline.",
    roleName: "Operations Manager",
    coreSkills: ["Project Management", "Marketing", "SEO", "Excel", "Accounting", "Tally"],
    minYearsOfExperience: 10,
    preferredWorkMode: "onsite",
    preferredLocation: "Chennai",
    budgetLpa: 15,
    weights: {
      skillsFit: 20,
      experienceFit: 40,
      signalsFit: 20,
      logisticsFit: 20
    }
  }
];
