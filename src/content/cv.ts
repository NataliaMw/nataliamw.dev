export type CvRole = {
  title: string;
  organization: string;
  place: string;
  period: string;
  points: string[];
};

export type CvSkillGroup = {
  heading: string;
  items: string;
};

export const cvHeader = {
  name: "Natalia Mawyin Cabay",
  place: "Guayaquil, Guayas, Ecuador",
  links: [
    { label: "linkedin.com/in/nmawyin", href: "https://www.linkedin.com/in/nmawyin" },
    { label: "github.com/NataliaMw", href: "https://github.com/NataliaMw" },
  ],
};

export const cvRoles: CvRole[] = [
  {
    title: "Tech Lead",
    organization: "Jelou AI",
    place: "Guayaquil, Ecuador",
    period: "April 2023 to present",
    points: [
      "Led the architecture and development of Jelou's core Workflow Engine Service, an RPA engine with AI-powered nodes processing thousands of automated workflows daily for enterprise clients.",
      "Designed and built a multi-LLM orchestration layer supporting OpenAI, Claude, Gemini and DeepSeek, with semantic routing through Pinecone vector search, reducing response latency by 35% and improving answer relevance.",
      "Owned the AI Agents microservice (FastAPI, LangChain, LangGraph), enabling tool-calling, RAG retrieval and autonomous decision-making for enterprise chatbots.",
      "Mentored a team of developers on microservice patterns, code review practices and NestJS/TypeScript best practices across 18+ production services.",
      "Built an AI product recommendation system using PyTorch neural encoders and Word2Vec embeddings, deployed via FastAPI for real-time e-commerce inference.",
    ],
  },
  {
    title: "Laboratory Technician",
    organization: "ESPOL",
    place: "Ecuador",
    period: "May 2023 to present",
    points: [
      "Configured and maintained lab environments for software engineering courses, including Python setups, microservice toolchains and containerized workstations; supported students with technical guidance on debugging and deployment.",
      "Contributed to research projects involving data collection, experiment design and ML model prototyping in collaboration with faculty.",
    ],
  },
  {
    title: "Logical Security Intern",
    organization: "Telconet",
    place: "Guayaquil, Ecuador",
    period: "Feb 2022 to Aug 2022",
    points: [
      "Developed an Angular-based inventory management system for the security operations team, streamlining asset tracking and reducing manual data entry.",
      "Assisted in vulnerability assessment workflows and security policy documentation for enterprise network infrastructure.",
    ],
  },
];

export const cvEducation = {
  degree: "Bachelor of Science in Computer Science",
  school: "Escuela Superior Politecnica del Litoral",
  period: "2019 to 2023",
};

export const cvCertifications: string[] = [
  "EF SET English Certificate, C1 Advanced (Sept 2025): C2 Reading, C2 Listening",
  "AWS IAM Introduction, Amazon Web Services (Mar 2025)",
  "Hacking Arsenal Setup, Academia Hacker (Mar 2025)",
  "Agile Testing, LinkedIn Learning (Jan 2025)",
  "NLP With Transformers in Python, Udemy (Apr 2024)",
];

export const cvSkills: CvSkillGroup[] = [
  { heading: "Programming languages", items: "Python, TypeScript, Go, PHP, Java, Dart, C" },
  {
    heading: "AI/ML and data",
    items: "LangChain, LangGraph, HuggingFace Transformers, PyTorch, TensorFlow, scikit-learn, Vercel AI SDK, RAG, Word2Vec",
  },
  {
    heading: "Frameworks and runtimes",
    items: "FastAPI, NestJS, Flask, Django, Angular, React, Flutter, Laravel",
  },
  {
    heading: "Databases and vector stores",
    items: "PostgreSQL, MongoDB, MySQL, Pinecone, DynamoDB, Redis",
  },
  {
    heading: "DevOps and cloud",
    items: "AWS (S3, Lambda, Comprehend, Step Functions), Docker, Fly.io, Git, GitHub Actions",
  },
  {
    heading: "Leadership",
    items: "Technical leadership, team mentoring, cross-functional collaboration, architectural decision-making, clear technical communication, analytical problem-solving, adaptability, continuous learning",
  },
  { heading: "Languages", items: "English, C1 Advanced (C2 Reading, C2 Listening, EF SET); Spanish, native" },
];
