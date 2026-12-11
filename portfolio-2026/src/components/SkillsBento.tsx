
"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import skillsCatalog from "../data/skillsCatalog.json";

const SkillsBento = () => {
  const [expanded, setExpanded] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const ITEMS_TO_SHOW = 3;
  const MAX_VISIBLE_SKILLS = 8;
  const DESCRIPTION_COLLAPSE_LIMIT = 130;

  const skillCategories = skillsCatalog;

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
