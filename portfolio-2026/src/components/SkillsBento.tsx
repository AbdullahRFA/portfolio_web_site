
"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

const SkillsBento = () => {
  const [expanded, setExpanded] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const ITEMS_TO_SHOW = 3;
  const MAX_VISIBLE_SKILLS = 8;
  const DESCRIPTION_COLLAPSE_LIMIT = 130;

  const skillCategories = [
    {
      title: "Programming Languages",
      description:
        "Programming languages for problem-solving, web development, backend systems, and cross-platform applications.",
      icon: "https://img.icons8.com/fluency/48/code.png",
      skills: [
        { name: "Python", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg" },
        { name: "JavaScript ES6+", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg" },
        { name: "TypeScript", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg" },
        { name: "Dart", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/dart/dart-original.svg" },
        { name: "Java", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/java/java-original.svg" },
        { name: "C++", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/cplusplus/cplusplus-original.svg" },
        { name: "C", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/c/c-original.svg" },
        { name: "SQL", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/azuresqldatabase/azuresqldatabase-original.svg" },
      ],
    },
    {
      title: "Full-Stack Web Development",
      description:
        "Modern frontend and backend technologies for building responsive, scalable, and database-driven web applications.",
      icon: "https://img.icons8.com/fluency/48/source-code.png",
      skills: [
        { name: "Next.js", level: "Framework", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nextjs/nextjs-original.svg" },
        { name: "React.js", level: "Library", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" },
        { name: "Redux", level: "State Management", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/redux/redux-original.svg" },
        { name: "TypeScript", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg" },
        { name: "Tailwind CSS", level: "Styling", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tailwindcss/tailwindcss-original.svg" },
        { name: "HTML5", level: "Frontend", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/html5/html5-original.svg" },
        { name: "CSS3", level: "Frontend", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/css3/css3-original.svg" },
        { name: "Bootstrap", level: "Framework", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/bootstrap/bootstrap-original.svg" },
        { name: "Django", level: "Backend", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/django/django-plain.svg" },
        { name: "Django REST", level: "API Framework", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/djangorest/djangorest-original.svg" },
        { name: "FastAPI", level: "API Framework", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg" },
        { name: "Flask", level: "Backend", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/flask/flask-original.svg" },
        { name: "Node.js", level: "Runtime", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nodejs/nodejs-original.svg" },
        { name: "Express.js", level: "Backend", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/express/express-original.svg" },
      ],
    },
    {
      title: "AI, Machine Learning & LLM Engineering",
      description:
        "End-to-end AI/ML workflows covering classical ML, deep learning, computer vision, NLP, LLM applications, RAG, and multi-agent systems.",
      icon: "https://img.icons8.com/fluency/48/artificial-intelligence.png",
      skills: [
        { name: "TensorFlow", level: "Deep Learning", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tensorflow/tensorflow-original.svg" },
        { name: "Keras", level: "Deep Learning", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/keras/keras-original.svg" },
        { name: "Scikit-learn", level: "Machine Learning", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/scikitlearn/scikitlearn-original.svg" },
        { name: "NumPy", level: "Data Science", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/numpy/numpy-original.svg" },
        { name: "Pandas", level: "Data Science", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pandas/pandas-original.svg" },
        { name: "Hugging Face", level: "NLP / Transformers", icon: "https://huggingface.co/front/assets/huggingface_logo-noborder.svg" },
        { name: "LangChain", level: "LLM Framework", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/langchain/langchain-original.svg" },
        { name: "OpenAI API", level: "LLM Integration", icon: "https://img.icons8.com/fluency/48/chatgpt.png" },
        { name: "Google Gemini", level: "LLM Integration", icon: "https://img.icons8.com/color/48/google-logo.png" },
        { name: "CrewAI", level: "Multi-Agent AI", icon: "https://img.icons8.com/fluency/48/artificial-intelligence.png" },
        { name: "AutoGen", level: "Multi-Agent AI", icon: "https://img.icons8.com/fluency/48/robot-2.png" },
        { name: "FAISS", level: "Vector Search", icon: "https://img.icons8.com/fluency/48/database.png" },
        { name: "ChromaDB", level: "Vector Database", icon: "https://img.icons8.com/fluency/48/database.png" },
        { name: "YOLO", level: "Object Detection", icon: "https://img.icons8.com/color/48/neural-network.png" },
        { name: "Roboflow", level: "Computer Vision", icon: "https://img.icons8.com/color/48/image.png" },
        { name: "ONNX", level: "Model Optimization", icon: "https://img.icons8.com/color/48/artificial-intelligence.png" },
        { name: "TensorRT", level: "Model Optimization", icon: "https://img.icons8.com/color/48/artificial-intelligence.png" },
        { name: "MLflow", level: "MLOps", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mlflow/mlflow-original.svg" },
        { name: "Docker", level: "Deployment", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg" },
      ],
    },
    {
      title: "Mobile App Development",
      description:
        "Cross-platform mobile application development with scalable architecture, state management, backend integration, and production-ready features.",
      icon: "https://img.icons8.com/fluency/48/flutter.png",
      skills: [
        { name: "Flutter", level: "Framework", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/flutter/flutter-original.svg" },
        { name: "Dart", level: "Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/dart/dart-original.svg" },
        { name: "Riverpod", level: "State Management", icon: "https://img.icons8.com/color/48/flutter.png" },
        { name: "Hooks Riverpod", level: "State Management", icon: "https://img.icons8.com/color/48/flutter.png" },
        { name: "go_router", level: "Navigation", icon: "https://img.icons8.com/color/48/flutter.png" },
        { name: "Feature-First", level: "Architecture", icon: "https://img.icons8.com/fluency/48/flow-chart.png" },
        { name: "MVCR", level: "Architecture", icon: "https://img.icons8.com/fluency/48/flow-chart.png" },
        { name: "Material Design", level: "UI Design", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/materialui/materialui-original.svg" },
        { name: "Firebase Auth", level: "Authentication", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/firebase/firebase-original.svg" },
        { name: "Cloud Firestore", level: "Database", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/firebase/firebase-original.svg" },
        { name: "Firebase Storage", level: "Cloud Storage", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/firebase/firebase-original.svg" },
        { name: "Supabase", level: "Backend Service", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/supabase/supabase-original.svg" },
        { name: "REST API", level: "Integration", icon: "https://img.icons8.com/fluency/48/api.png" },
        { name: "FL Chart", level: "Data Visualization", icon: "https://img.icons8.com/fluency/48/combo-chart.png" },
      ],
    },
    {
      title: "Software Quality Assurance",
      description:
        "Manual testing, test planning, UI automation, API validation, defect management, and automated test reporting.",
      icon: "https://img.icons8.com/fluency/48/test-tube.png",
      skills: [
        { name: "Playwright", level: "UI Automation", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/playwright/playwright-original.svg" },
        { name: "Selenium", level: "UI Automation", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/selenium/selenium-original.svg" },
        { name: "TypeScript", level: "Automation Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg" },
        { name: "JavaScript", level: "Automation Language", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg" },
        { name: "Postman", level: "API Testing", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postman/postman-original.svg" },
        { name: "Newman CLI", level: "API Automation", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postman/postman-original.svg" },
        { name: "Jira", level: "Defect Tracking", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/jira/jira-original.svg" },
        { name: "TestRail", level: "Test Management", icon: "https://img.icons8.com/fluency/48/task.png" },
        { name: "Allure Report", level: "Test Reporting", icon: "https://img.icons8.com/fluency/48/combo-chart.png" },
        { name: "Page Object Model", level: "Design Pattern", icon: "https://img.icons8.com/fluency/48/flow-chart.png" },
        { name: "Manual Testing", level: "QA Methodology", icon: "https://img.icons8.com/color/48/inspection.png" },
        { name: "Agile / Scrum", level: "Methodology", icon: "https://img.icons8.com/fluency/48/agile.png" },
      ],
    },
    {
      title: "Databases & Backend Services",
      description:
        "Relational and NoSQL databases, schema design, data modeling, transactions, and backend-as-a-service platforms.",
      icon: "https://img.icons8.com/fluency/48/database.png",
      skills: [
        { name: "PostgreSQL", level: "Relational DB", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postgresql/postgresql-original.svg" },
        { name: "MySQL", level: "Relational DB", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mysql/mysql-original.svg" },
        { name: "SQLite", level: "Relational DB", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/sqlite/sqlite-original.svg" },
        { name: "MongoDB", level: "NoSQL DB", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mongodb/mongodb-original.svg" },
        { name: "Firebase", level: "Backend Service", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/firebase/firebase-original.svg" },
        { name: "Supabase", level: "Backend Service", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/supabase/supabase-original.svg" },
      ],
    },
    {
      title: "Development Tools, Cloud & IoT",
      description:
        "Development environments, version control, containerization, cloud platforms, and hardware prototyping tools.",
      icon: "https://img.icons8.com/fluency/48/toolbox.png",
      skills: [
        { name: "Git", level: "Version Control", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/git/git-original.svg" },
        { name: "GitHub", level: "Code Hosting", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/github/github-original.svg" },
        { name: "Linux", level: "Operating System", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/linux/linux-original.svg" },
        { name: "Docker", level: "Containerization", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg" },
        { name: "Jupyter", level: "Development Tool", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/jupyter/jupyter-original.svg" },
        { name: "Google Colab", level: "Development Tool", icon: "https://img.icons8.com/color/48/google-colab.png" },
        { name: "VS Code", level: "IDE", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vscode/vscode-original.svg" },
        { name: "Android Studio", level: "IDE", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/androidstudio/androidstudio-original.svg" },
        { name: "Arduino", level: "IoT Platform", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/arduino/arduino-original.svg" },
        { name: "ESP32", level: "IoT Hardware", icon: "https://img.icons8.com/color/48/microcontroller.png" },
        { name: "AWS", level: "Cloud Platform", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/amazonwebservices/amazonwebservices-original-wordmark.svg" },
        { name: "Google Cloud", level: "Cloud Platform", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/googlecloud/googlecloud-original.svg" },
        { name: "Figma", level: "UI / UX Tool", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/figma/figma-original.svg" },
      ],
    },
  ];

  const displayedCategories = expanded
    ? skillCategories
    : skillCategories.slice(0, ITEMS_TO_SHOW);

  return (
    <section className="relative py-20 border-t border-zinc-900 scroll-mt-20 overflow-visible">
      {/* Background Cyberpunk Ambient Glow Orbs */}
      <div className="absolute top-1/2 left-10 -z-10 h-72 w-72 rounded-full bg-fuchsia-500/[0.03] blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-10 -z-10 h-72 w-72 rounded-full bg-cyan-500/[0.03] blur-3xl pointer-events-none animate-pulse" />

      {/* Section Header */}
      <div className="mb-12">
        <h2 className="text-4xl font-black tracking-tight mt-1 text-zinc-50">
          Technical Toolkit
        </h2>

        <p className="text-zinc-400 max-w-xl text-sm mt-2 leading-relaxed">
          A comprehensive overview of my engineering toolkit across
          full-stack development, artificial intelligence, mobile
          application development, software quality assurance,
          databases, and development infrastructure.
        </p>
      </div>

      {/* Skills Bento Grid */}
      <div className="relative grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {displayedCategories.map((category, index) => (
            <motion.div
              key={category.title}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{
                duration: 0.5,
                delay: (index % 3) * 0.1,
                type: "spring",
                stiffness: 100,
                damping: 16,
              }}
              whileHover={{
                y: -6,
                scale: 1.02,
                boxShadow: "0 24px 70px rgba(232, 121, 249, 0.14)",
                transition: { duration: 0.25, ease: "easeOut" },
              }}
              whileTap={{ scale: 0.99 }}
              className={`group relative flex w-full min-w-0 flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950/40 p-6 shadow-xl backdrop-blur-md transition-all duration-300 hover:border-fuchsia-500/20 hover:shadow-[0_0_25px_rgba(232,121,249,0.08)] ${
                expandedCategory === category.title ? "h-auto min-h-[31rem]" : "h-[31rem]"
              }`}
            >
              {/* Subtle Hover Spotlight */}
              <div className="absolute -top-12 -right-12 h-24 w-24 rounded-full bg-fuchsia-500/5 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

              {/* Icon and Header */}
              <div className="relative z-10 flex min-h-36 items-start gap-3">
                <img
                  src={category.icon}
                  alt={`${category.title} icon`}
                  className="h-12 w-12 shrink-0 rounded-2xl bg-zinc-950 p-2 shadow-inner object-contain"
                />

                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 min-h-[3.5rem] text-lg font-bold tracking-tight text-zinc-100 transition-all duration-300 group-hover:bg-gradient-to-r group-hover:from-fuchsia-400 group-hover:to-cyan-400 group-hover:bg-clip-text group-hover:text-transparent">
                    {category.title}
                  </h3>

                  <p className={`mt-1 max-w-sm text-xs font-normal leading-relaxed text-zinc-400 ${
                    expandedCategory === category.title ? "line-clamp-none" : "line-clamp-3"
                  }`}>
                    {category.description}
                  </p>
                </div>
              </div>

              {/* Skills Badges */}
              <div className="mt-4 flex min-h-0 flex-1 flex-col border-t border-zinc-800/50 pt-4 transition-colors duration-300 group-hover:border-fuchsia-500/20">
                <div className="flex flex-wrap content-start gap-2">
                {category.skills
                  .slice(0, expandedCategory === category.title ? undefined : MAX_VISIBLE_SKILLS)
                  .map((skill) => (
                  <div
                    key={skill.name}
                    className="bg-zinc-950/90 pl-2 pr-3 py-1.5 rounded-xl border border-zinc-800/80 flex items-center gap-2.5 shadow-inner group-hover:border-cyan-500/20 transition-colors duration-300 z-10"
                  >
                    <div className="flex items-center justify-center w-6 h-6 rounded-md bg-zinc-900 border border-zinc-800 shrink-0">
                      <img
                        src={skill.icon}
                        alt={skill.name}
                        className="w-3.5 h-3.5 object-contain"
                        loading="lazy"
                      />
                    </div>

                    <div className="flex flex-col items-start justify-center">
                      <span className="text-xs font-bold text-zinc-200 group-hover:text-cyan-400 transition-colors duration-200 leading-none">
                        {skill.name}
                      </span>

                      <span className="text-[8px] text-zinc-500 font-black uppercase tracking-wider mt-1 leading-none">
                        {skill.level}
                      </span>
                    </div>
                  </div>
                ))}
                </div>

                {(category.skills.length > MAX_VISIBLE_SKILLS ||
                  category.description.length > DESCRIPTION_COLLAPSE_LIMIT) && (
                  <button
                    type="button"
                    aria-expanded={expandedCategory === category.title}
                    onClick={() =>
                      setExpandedCategory((current) =>
                        current === category.title ? null : category.title,
                      )
                    }
                    className="mt-auto inline-flex min-h-10 items-center gap-2 self-start pt-3 text-xs font-semibold text-cyan-300 transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                  >
                    {expandedCategory === category.title ? "See less" : "See more"}
                    {expandedCategory !== category.title && category.skills.length > MAX_VISIBLE_SKILLS && (
                      <span className="text-zinc-500">+{category.skills.length - MAX_VISIBLE_SKILLS} skills</span>
                    )}
                    <span aria-hidden="true">{expandedCategory === category.title ? "↑" : "↓"}</span>
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Show More / Show Less Button */}
      {skillCategories.length > ITEMS_TO_SHOW && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex justify-center pt-12"
        >
          <motion.button
            onClick={() => setExpanded(!expanded)}
            whileHover={{
              scale: 1.05,
              boxShadow: "0 0 30px rgba(232, 121, 249, 0.3)",
            }}
            whileTap={{ scale: 0.95 }}
            className="group relative px-8 py-3 rounded-full font-bold text-sm uppercase tracking-widest overflow-hidden"
          >
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-fuchsia-500/20 to-cyan-500/20 rounded-full"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 3, repeat: Infinity }}
            />

            <div className="absolute inset-0 rounded-full border border-fuchsia-400/40 group-hover:border-fuchsia-400/80 transition-all duration-300" />

            <span className="relative flex items-center justify-center gap-2 text-fuchsia-400 group-hover:text-fuchsia-300 transition-colors duration-300">
              <span>
                {expanded ? "Show Less" : "Explore Full Toolkit"}
              </span>

              <motion.svg
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={{
                  duration: 0.4,
                  type: "spring",
                  stiffness: 200,
                  damping: 15,
                }}
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 14l-7 7m0 0l-7-7m7 7V3"
                />
              </motion.svg>
            </span>
          </motion.button>
        </motion.div>
      )}
    </section>
  );
};

export default SkillsBento;
