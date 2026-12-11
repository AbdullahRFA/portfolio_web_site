export type OfflineFaq = {
  id: string;
  title: string;
  answer: string;
  href?: string;
  triggers: string[];
};

export const OFFLINE_FAQS: OfflineFaq[] = [
  {
    id: "greeting",
    title: "Welcome",
    answer:
      "Hi! I can answer common questions about Abdullah's background, skills, projects, availability, and contact options. Ask me anything about the portfolio.",
    triggers: ["hello", "hi there", "hey there", "salam", "assalamu alaikum"],
  },
  {
    id: "about",
    title: "About Abdullah",
    answer:
      "Abdullah Nazmus Sakib is a Computer Science and Engineering graduate from Jahangirnagar University. He builds full-stack and mobile applications and is exploring AI/ML and software quality engineering.",
    href: "/#about",
    triggers: ["who are you", "who is abdullah", "about you", "introduce yourself"],
  },
  {
    id: "skills",
    title: "Skills and technologies",
    answer:
      "His toolkit includes TypeScript, JavaScript, Python, React, Next.js, Node.js, Django, Flutter, PostgreSQL, Supabase, Playwright, Selenium, machine learning, LLMs, and RAG. Browse the Skills section for the full list.",
    href: "/#skills",
    triggers: ["skills", "tech stack", "technologies", "programming languages", "tools do you use"],
  },
  {
    id: "projects",
    title: "Projects",
    answer:
      "You can browse Abdullah's portfolio projects in the Projects section. Ask about a particular project and I’ll look for its details in the portfolio knowledge base.",
    href: "/#projects",
    triggers: ["what projects", "list projects", "show projects", "project overview", "portfolio projects"],
  },
  {
    id: "experience",
    title: "Experience",
    answer:
      "Abdullah's experience includes full-stack software development, AI/ML engineering, software quality assurance, and IoT/robotics work. The About section has the current experience timeline.",
    href: "/#about",
    triggers: ["work experience", "professional experience", "work history", "experience overview"],
  },
  {
    id: "education",
    title: "Education",
    answer:
      "Abdullah graduated in Computer Science and Engineering from Jahangirnagar University with a CGPA of 3.67 out of 4.00. See the About section for his academic history.",
    href: "/#about",
    triggers: ["education", "degree", "university", "cgpa", "gpa", "graduated"],
  },
  {
    id: "availability",
    title: "Availability",
    answer:
      "Abdullah is available for Software Engineering internship opportunities. Use the Contact section to discuss a role or collaboration.",
    href: "/#contact",
    triggers: ["are you available", "availability", "open to work", "looking for an internship", "internship availability"],
  },
  {
    id: "resume",
    title: "Resume",
    answer:
      "Use the Download Resume button in the home section to preview the available resume versions and download the one you need.",
    href: "/#home",
    triggers: ["resume", "cv", "download your cv", "download your resume"],
  },
  {
    id: "contact",
    title: "Contact",
    answer:
      "You can contact Abdullah through the form in the Contact section. It’s also the best place to discuss opportunities and collaborations.",
    href: "/#contact",
    triggers: ["contact", "email address", "hire you", "reach you", "get in touch"],
  },
];

function normalizeQuestion(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function isProjectCatalogQuestion(question: string) {
  const normalized = normalizeQuestion(question);
  if (!/\bprojects?\b/.test(normalized)) return false;

  return (
    /\b(all|every|each|entire|complete|full|list|show|enumerate|name|names|give|provide)\b/.test(normalized) ||
    /\b(what|which) projects?\b/.test(normalized)
  );
}

export function matchOfflineFaq(question: string): OfflineFaq | null {
  const normalizedQuestion = normalizeQuestion(question);
  if (!normalizedQuestion) return null;

  const rankedMatches = OFFLINE_FAQS.map((faq) => ({
    faq,
    score: faq.triggers.reduce((score, trigger) => {
      const normalizedTrigger = normalizeQuestion(trigger);
      return score + (normalizedQuestion.includes(normalizedTrigger) ? normalizedTrigger.split(" ").length : 0);
    }, 0),
  }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score);

  if (!rankedMatches.length) return null;
  if (rankedMatches.length > 1 && rankedMatches[0].score === rankedMatches[1].score) return null;
  return rankedMatches[0].faq;
}
