
"use client";

import { motion, Variants } from "framer-motion";
import Image from "next/image";
import { createPortal } from "react-dom";
import React, { useEffect, useState } from "react";
import VisitorCounter from "./VisitorCounter";
import skillsCatalog from "../data/skillsCatalog.json";

type ResumeOption = {
  id: string;
  display_name: string;
};

const MIN_PREVIEW_ZOOM = 50;
const MAX_PREVIEW_ZOOM = 150;
const rollingSkills = Array.from(
  new Set(
    skillsCatalog.flatMap((category) =>
      category.skills.map((skill) => skill.name)
    )
  )
);

const Hero = () => {
  const [typedTitle, setTypedTitle] = useState("");
  const [isResumePickerOpen, setIsResumePickerOpen] = useState(false);
  const [selectedResume, setSelectedResume] =
    useState<ResumeOption | null>(null);
  const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(100);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [isLoadingResumes, setIsLoadingResumes] = useState(false);
  const [resumeLoadError, setResumeLoadError] = useState("");

  // Keep the typing animation in React so it cannot mutate the hydrated DOM.
  useEffect(() => {
    const titles = [
      "Full-Stack Web Developer",
      "Flutter & Mobile App Developer",
      "AI/ML & LLM Engineer",
      "SQA & Test Automation Engineer",
    ];
    let titleIndex = 0;
    let characterIndex = 0;
    let deleting = false;
    let timeout: ReturnType<typeof setTimeout>;

    const updateTitle = () => {
      const title = titles[titleIndex];
      characterIndex += deleting ? -1 : 1;
      setTypedTitle(title.slice(0, characterIndex));

      let delay = deleting ? 40 : 60;
      if (!deleting && characterIndex === title.length) {
        deleting = true;
        delay = 1200;
      } else if (deleting && characterIndex === 0) {
        deleting = false;
        titleIndex = (titleIndex + 1) % titles.length;
        delay = 300;
      }

      timeout = setTimeout(updateTitle, delay);
    };

    timeout = setTimeout(updateTitle, 60);
    return () => clearTimeout(timeout);
  }, []);

  // Load available resumes when the resume picker opens
  useEffect(() => {
    if (!isResumePickerOpen) return;

    let isCurrent = true;

    const loadResumes = async () => {
      setIsLoadingResumes(true);
      setResumeLoadError("");

      try {
        const response = await fetch("/api/resumes", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Could not load available resumes.");
        }

        const data = await response.json();

        if (isCurrent) {
          setResumes(data.resumes ?? []);
        }
      } catch {
        if (isCurrent) {
          setResumeLoadError(
            "Resumes are temporarily unavailable. Please try again."
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoadingResumes(false);
        }
      }
    };

    void loadResumes();

    return () => {
      isCurrent = false;
    };
  }, [isResumePickerOpen]);

  // Keyboard controls and background scroll management
  useEffect(() => {
    if (!isResumePickerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsResumePickerOpen(false);
      }

      if (event.key.toLowerCase() === "f" && selectedResume) {
        setIsFullscreenPreview((fullscreen) => !fullscreen);
      }

      if ((event.key === "+" || event.key === "=") && selectedResume) {
        setPreviewZoom((zoom) =>
          Math.min(MAX_PREVIEW_ZOOM, zoom + 10)
        );
      }

      if (event.key === "-" && selectedResume) {
        setPreviewZoom((zoom) =>
          Math.max(MIN_PREVIEW_ZOOM, zoom - 10)
        );
      }
    };

    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isResumePickerOpen, selectedResume]);

  function closeResumePicker() {
    setIsResumePickerOpen(false);
    setSelectedResume(null);
    setIsFullscreenPreview(false);
  }

  function openResumePreview(resume: ResumeOption) {
    setSelectedResume(resume);
    setPreviewZoom(100);
    setIsPreviewLoading(true);
  }

  function backToResumeList() {
    setSelectedResume(null);
    setIsFullscreenPreview(false);
    setIsPreviewLoading(false);
  }

  const handleScroll = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string
  ) => {
    e.preventDefault();

    const targetElement = document.querySelector(targetId);

    if (targetElement) {
      targetElement.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  // Framer Motion animation variants
  const containerVariants: Variants = {
    hidden: {
      opacity: 0,
    },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: {
      opacity: 0,
      y: 30,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1],
      },
    },
  };

  const floatAnimation = (delay: number): Variants => ({
    initial: {
      y: 0,
    },
    animate: {
      y: [0, -10, 0],
      transition: {
        duration: 4,
        repeat: Infinity,
        repeatType: "reverse",
        ease: "easeInOut",
        delay,
      },
    },
  });

  return (
    <section className="relative min-h-[85vh] flex flex-col justify-center py-16 overflow-visible">

      {/* Background Neon Glow */}
      <div className="absolute top-10 left-10 -z-10 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none animate-pulse" />

      <div className="absolute bottom-10 right-20 -z-10 h-80 w-80 rounded-full bg-fuchsia-500/10 blur-3xl pointer-events-none" />

      {/* Cybernetic Grid Overlay */}
      <div className="absolute inset-0 -z-20 opacity-[0.03] bg-[radial-gradient(#00f2fe_1px,transparent_1px)] bg-size-[20px_20px] pointer-events-none" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

        {/* LEFT COLUMN */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="lg:col-span-7 space-y-6 z-10"
        >

          {/* Visitor Counter */}
          <motion.div
            variants={itemVariants}
            className="flex flex-wrap items-center gap-4"
          >
            <VisitorCounter />
          </motion.div>

          {/* Name Introduction */}
          <motion.div
            variants={itemVariants}
            className="space-y-2"
          >
            <p className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight text-cyan-300">
              Hi, I&apos;m
            </p>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-zinc-50 leading-none">
              Abdullah Nazmus Sakib
            </h1>
          </motion.div>

          {/* Animated Professional Title */}
          <motion.div
            variants={itemVariants}
            className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-zinc-100 min-h-10"
          >
            I&apos;m a{" "}
            <span
              role="status"
              aria-live="polite"
              className="text-transparent bg-gradient-to-r from-cyan-400 via-blue-400 to-fuchsia-400 bg-clip-text drop-shadow-[0_0_12px_rgba(6,182,212,0.3)]"
            >
              {typedTitle}
              <span aria-hidden="true" className="animate-pulse">
                |
              </span>
            </span>
          </motion.div>

          {/* Academic Background */}
          {/* <motion.p
            variants={itemVariants}
            className="text-sm sm:text-base font-medium text-zinc-400"
          >
            B.Sc. in Computer Science & Engineering
            <span className="mx-2 text-cyan-500">•</span>
            Jahangirnagar University
          </motion.p> */}

          {/* Professional Introduction */}
          <motion.p
            variants={itemVariants}
            className="text-base text-zinc-300 font-normal leading-relaxed max-w-2xl"
          >
            Building practical software solutions through{" "}
            <span className="font-bold text-transparent bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text">
              full-stack web development
            </span>
            , cross-platform mobile applications,{" "}
            <span className="font-bold text-transparent bg-gradient-to-r from-cyan-400 via-blue-400 to-fuchsia-400 bg-clip-text">
              AI/ML and LLM engineering
            </span>
            , and{" "}
            <span className="font-bold text-transparent bg-gradient-to-r from-fuchsia-400 to-pink-400 bg-clip-text">
              software quality engineering
            </span>
            . Passionate about solving real-world problems, designing reliable
            systems, and continuously exploring emerging technologies.
          </motion.p>

          {/* Skills Marquee */}
          <motion.div
            variants={itemVariants}
            className="w-full overflow-hidden py-3 relative border-y border-zinc-900/60 bg-zinc-950/20 max-w-xl rounded-xl"
          >
            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-zinc-950 to-transparent z-10 pointer-events-none" />

            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-zinc-950 to-transparent z-10 pointer-events-none" />

            <div className="animate-marquee flex w-max items-center whitespace-nowrap">
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  className="flex shrink-0 items-center gap-8 pr-8"
                  aria-hidden={copy === 1}
                >
                  {rollingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="text-xs font-bold tracking-wide text-zinc-300 transition-colors duration-200 hover:text-cyan-300 sm:text-sm"
                    >
                      {skill}
                      <span className="ml-8 select-none text-cyan-500/50" aria-hidden="true">
                        •
                      </span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Social Media Links */}
          <motion.div
            variants={itemVariants}
            className="flex items-center gap-4 pt-1"
          >

            {/* LinkedIn */}
            <a
              href="https://www.linkedin.com/in/abdullah-nazmus-sakib-04024b261/"
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 w-10 rounded-full border border-zinc-800 bg-zinc-900/60 flex items-center justify-center text-zinc-300 hover:text-cyan-400 hover:border-cyan-500/40 hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all duration-300"
              aria-label="LinkedIn Profile"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
              </svg>
            </a>

            {/* GitHub */}
            <a
              href="https://github.com/AbdullahRFA"
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 w-10 rounded-full border border-zinc-800 bg-zinc-900/60 flex items-center justify-center text-zinc-300 hover:text-fuchsia-400 hover:border-fuchsia-500/40 hover:shadow-[0_0_15px_rgba(232,121,249,0.4)] transition-all duration-300"
              aria-label="GitHub Profile"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.008.069-.008 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
            </a>

            {/* Facebook */}
            <a
              href="https://www.facebook.com/abdullah.nazmus.sakib.2024"
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 w-10 rounded-full border border-zinc-800 bg-zinc-900/60 flex items-center justify-center text-zinc-300 hover:text-blue-400 hover:border-blue-500/40 hover:shadow-[0_0_15px_rgba(59,130,246,0.4)] transition-all duration-300"
              aria-label="Facebook Profile"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M22 12c0-5.523-4.477-10-10-10s-10 4.477-10 10c0 4.991 3.657 9.128 8.438 9.878v-6.987h-3.543v-2.891h3.543v-2.2c0-3.497 2.136-5.422 5.26-5.422 1.497 0 3.058.268 3.058.268v3.363h-1.722c-1.733 0-2.264 1.076-2.264 2.179v2.38h3.79l-.606 2.891h-3.184v6.987c4.781-.75 8.438-4.887 8.438-9.878z" />
              </svg>
            </a>

            {/* YouTube */}
            <a
              href="https://www.youtube.com/@383_abdullahnazmus-sakib6"
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 w-10 rounded-full border border-zinc-800 bg-zinc-900/60 flex items-center justify-center text-zinc-300 hover:text-red-400 hover:border-red-500/40 hover:shadow-[0_0_15px_rgba(239,68,68,0.4)] transition-all duration-300"
              aria-label="YouTube Channel"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.163a3.003 3.003 0 00-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 00-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 002.11 2.11c1.871.508 9.388.508 9.388.508s7.517 0 9.388-.508a3.003 3.003 0 002.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.136z" />
              </svg>
            </a>
          </motion.div>

          {/* Call To Action Buttons */}
          <motion.div
            variants={itemVariants}
            className="flex flex-col sm:flex-row items-center gap-4 pt-2"
          >
            <a
              href="#projects"
              onClick={(e) => handleScroll(e, "#projects")}
              className="group relative px-7 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 transition-all shadow-[0_0_20px_rgba(6,182,212,0.15)] hover:shadow-[0_0_30px_rgba(6,182,212,0.35)] text-center w-full sm:w-auto flex items-center justify-center gap-2 transform hover:-translate-y-0.5 duration-200"
            >
              Explore My Work

              <svg
                className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
            </a>

            <a
              href="#contact"
              onClick={(e) => handleScroll(e, "#contact")}
              className="px-7 py-3.5 rounded-xl text-sm font-bold text-zinc-300 border border-zinc-800 bg-zinc-950/40 hover:bg-zinc-900 hover:text-zinc-100 hover:border-cyan-500/40 transition-all duration-300 shadow-xs text-center w-full sm:w-auto hover:shadow-[0_0_20px_rgba(6,182,212,0.1)]"
            >
              Get In Touch
            </a>

            <button
              type="button"
              onClick={() => setIsResumePickerOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={isResumePickerOpen}
              aria-controls="resume-picker-dialog"
              className="inline-flex items-center justify-center px-7 py-3.5 rounded-xl text-sm font-bold text-zinc-50 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-cyan-500/40 hover:text-cyan-200 transition-all duration-300 shadow-[0_0_25px_rgba(15,23,42,0.25)] w-full sm:w-auto gap-2"
            >
              Download Resume

              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3v12" />
                <path d="M8 11l4 4 4-4" />
                <path d="M4 19h16" />
              </svg>
            </button>
          </motion.div>
        </motion.div>

        {/* RIGHT COLUMN: PROFILE AND FLOATING BADGES */}
        <div className="lg:col-span-5 relative flex justify-center lg:justify-end mt-12 lg:mt-0">

          {/* Badge 1: Full-Stack Development */}
          <motion.div
            variants={floatAnimation(0)}
            initial="initial"
            animate="animate"
            className="absolute -top-6 left-6 lg:-left-4 z-25 bg-zinc-900/90 backdrop-blur-md border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)] p-3 rounded-2xl flex items-center gap-2.5 hover:scale-105 transition-transform"
          >
            <div className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#00f2fe]" />
            <span className="text-xs font-bold text-zinc-200">
              Next.js / Django
            </span>
          </motion.div>

          {/* Badge 2: Mobile Development */}
          <motion.div
            variants={floatAnimation(0.8)}
            initial="initial"
            animate="animate"
            className="absolute top-[45%] -left-12 z-25 bg-zinc-900/90 backdrop-blur-md border border-fuchsia-500/20 shadow-[0_0_15px_rgba(240,147,251,0.15)] p-3 rounded-2xl flex items-center gap-2.5 hover:scale-105 transition-transform"
          >
            <div className="h-2 w-2 rounded-full bg-fuchsia-400 shadow-[0_0_8px_#f093fb]" />
            <span className="text-xs font-bold text-zinc-200">
              Flutter & Mobile Apps
            </span>
          </motion.div>

          {/* Badge 3: AI/ML and LLM Engineering */}
          <motion.div
            variants={floatAnimation(1.6)}
            initial="initial"
            animate="animate"
            className="absolute bottom-4 right-6 lg:-right-4 z-25 bg-zinc-900/90 backdrop-blur-md border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)] p-3 rounded-2xl flex items-center gap-2.5 hover:scale-105 transition-transform"
          >
            <div className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#00f2fe]" />
            <span className="text-xs font-bold text-zinc-200">
              AI/ML, LLM & RAG
            </span>
          </motion.div>

          {/* Badge 4: SQA and Automation */}
          <motion.div
            variants={floatAnimation(2.4)}
            initial="initial"
            animate="animate"
            className="absolute top-12 right-4 lg:-right-19 z-25 bg-zinc-900/90 backdrop-blur-md border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)] p-3 rounded-2xl flex items-center gap-2.5 hover:scale-105 transition-transform"
          >
            <div className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#00f2fe]" />
            <span className="text-xs font-bold text-zinc-200">
              SQA & Test Automation
            </span>
          </motion.div>

          {/* Profile Portrait */}
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.9,
              rotate: -1,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              rotate: 0,
            }}
            transition={{
              type: "spring",
              stiffness: 50,
              damping: 20,
              delay: 0.3,
            }}
            className="relative w-full max-w-[290px] sm:max-w-[320px] aspect-[3/4] rounded-[2.5rem] flex items-center justify-center group overflow-visible z-10 shadow-2xl"
          >
            {/* Animated Gradient Border */}
            <div className="absolute inset-0 rounded-[2.5rem] overflow-hidden pointer-events-none">
              <div
                className="absolute inset-[-50%] bg-gradient-to-tr from-cyan-400 via-blue-500 to-fuchsia-500 animate-spin opacity-90"
                style={{
                  animationDuration: "8s",
                }}
              />
            </div>

            {/* Portrait Image */}
            <div className="absolute inset-[2px] rounded-[2.4rem] overflow-hidden bg-zinc-950 z-10">
              <div className="absolute inset-0 z-20 bg-gradient-to-t from-zinc-950/40 via-transparent to-transparent pointer-events-none" />

              <Image
                src="/profile_picture/profile_pic_2.jpg"
                alt="Abdullah Nazmus Sakib Portrait"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              />
            </div>
          </motion.div>
        </div>
      </div>

      {/* RESUME PICKER PORTAL */}
      {isResumePickerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeResumePicker();
              }
            }}
          >
            <section
              id="resume-picker-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="resume-picker-title"
              className={`flex flex-col overflow-hidden rounded-2xl border shadow-2xl ${
                selectedResume
                  ? isFullscreenPreview
                    ? "h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none border-zinc-200 bg-white"
                    : "h-[min(88vh,64rem)] max-h-[90vh] w-full max-w-6xl border-zinc-200 bg-white"
                  : "max-h-[min(80vh,36rem)] w-full max-w-lg border-zinc-700 bg-zinc-900"
              }`}
            >
              {/* Dialog Header */}
              <header
                className={`flex shrink-0 items-center justify-between gap-4 border-b p-4 sm:p-5 ${
                  selectedResume
                    ? "border-zinc-200 bg-white"
                    : "border-zinc-800"
                }`}
              >
                <div className="min-w-0">
                  <h2
                    id="resume-picker-title"
                    className={`truncate text-lg font-bold sm:text-xl ${
                      selectedResume ? "text-slate-900" : "text-zinc-50"
                    }`}
                  >
                    {selectedResume?.display_name ?? "Choose a resume"}
                  </h2>

                  <p
                    className={`mt-1 text-sm ${
                      selectedResume ? "text-slate-500" : "text-zinc-400"
                    }`}
                  >
                    {selectedResume
                      ? "Preview your resume before downloading."
                      : "Select the version you want to preview."}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {selectedResume && (
                    <>
                      <button
                        type="button"
                        onClick={backToResumeList}
                        className="inline-flex rounded-lg border border-zinc-300 px-2 py-2 text-sm text-slate-600 hover:bg-slate-100 sm:px-3"
                      >
                        <span className="sm:hidden">Back</span>
                        <span className="hidden sm:inline">
                          All resumes
                        </span>
                      </button>

                      <a
                        href={`/api/resumes/${selectedResume.id}/download`}
                        className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-cyan-400"
                      >
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <path d="m7 10 5 5 5-5M12 15V3" />
                        </svg>

                        <span className="hidden sm:inline">
                          Download
                        </span>
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          setIsFullscreenPreview((fullscreen) => !fullscreen)
                        }
                        aria-label={
                          isFullscreenPreview
                            ? "Exit fullscreen preview"
                            : "Open fullscreen preview"
                        }
                        title={
                          isFullscreenPreview
                            ? "Exit fullscreen"
                            : "Fullscreen"
                        }
                        className="rounded-lg border border-zinc-300 p-2 text-slate-500 hover:bg-slate-100"
                      >
                        {isFullscreenPreview ? (
                          <svg
                            className="h-5 w-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3m13-5h-3a2 2 0 0 0-2 2v3" />
                          </svg>
                        ) : (
                          <svg
                            className="h-5 w-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3" />
                          </svg>
                        )}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={closeResumePicker}
                    aria-label="Close resume preview"
                    className={`rounded-lg border px-3 py-1.5 text-lg leading-6 ${
                      selectedResume
                        ? "border-zinc-300 text-slate-500 hover:bg-slate-100"
                        : "border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                    }`}
                  >
                    ✕
                  </button>
                </div>
              </header>

              {/* PDF Preview */}
              {selectedResume ? (
                <>
                  <div className="relative min-h-0 flex-1 overflow-auto bg-zinc-200 p-3 sm:p-5">
                    {isPreviewLoading && (
                      <div
                        className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-100 text-sm text-zinc-600"
                        role="status"
                      >
                        Loading PDF preview…
                      </div>
                    )}

                    <div
                      className="bg-white shadow-lg"
                      style={{
                        width: `${previewZoom}%`,
                        height: `${previewZoom}%`,
                      }}
                    >
                      <iframe
                        key={selectedResume.id}
                        title={`PDF preview: ${selectedResume.display_name}`}
                        src={`/api/resumes/${selectedResume.id}/preview`}
                        onLoad={() => setIsPreviewLoading(false)}
                        className="h-full w-full border-0 bg-white"
                      />
                    </div>
                  </div>

                  {/* PDF Preview Controls */}
                  <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-4 py-3 text-zinc-700 sm:px-5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewZoom((zoom) =>
                            Math.max(MIN_PREVIEW_ZOOM, zoom - 10)
                          )
                        }
                        disabled={previewZoom <= MIN_PREVIEW_ZOOM}
                        aria-label="Zoom out"
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-lg leading-5 disabled:opacity-40"
                      >
                        −
                      </button>

                      <span
                        className="min-w-14 text-center text-sm font-medium"
                        aria-live="polite"
                      >
                        {previewZoom}%
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setPreviewZoom((zoom) =>
                            Math.min(MAX_PREVIEW_ZOOM, zoom + 10)
                          )
                        }
                        disabled={previewZoom >= MAX_PREVIEW_ZOOM}
                        aria-label="Zoom in"
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-lg leading-5 disabled:opacity-40"
                      >
                        +
                      </button>

                      <button
                        type="button"
                        onClick={() => setPreviewZoom(100)}
                        className="ml-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                      >
                        Reset
                      </button>
                    </div>

                    <p className="text-xs text-zinc-500">
                      Esc to close · +/− to zoom · F for fullscreen
                    </p>
                  </footer>
                </>
              ) : (
                /* Resume Selection List */
                <div className="max-h-[min(60vh,32rem)] space-y-2 overflow-y-auto p-5 sm:p-6">
                  {isLoadingResumes && (
                    <p
                      role="status"
                      className="py-4 text-center text-sm text-zinc-400"
                    >
                      Loading available resumes…
                    </p>
                  )}

                  {resumeLoadError && (
                    <p
                      role="alert"
                      className="rounded-xl bg-red-500/10 p-4 text-sm text-red-300"
                    >
                      {resumeLoadError}
                    </p>
                  )}

                  {!isLoadingResumes &&
                    !resumeLoadError &&
                    resumes.length === 0 && (
                      <p className="py-4 text-center text-sm text-zinc-400">
                        No resumes are available right now.
                      </p>
                    )}

                  {resumes.map((resume) => (
                    <button
                      key={resume.id}
                      type="button"
                      onClick={() => openResumePreview(resume)}
                      className="flex w-full items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3.5 text-left text-sm font-semibold text-zinc-100 transition-colors hover:border-cyan-500/50 hover:bg-zinc-800"
                    >
                      <span className="break-words">
                        {resume.display_name}
                      </span>

                      <svg
                        className="h-4 w-4 shrink-0 text-cyan-300"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 3v12" />
                        <path d="m8 11 4 4 4-4" />
                        <path d="M4 19h16" />
                      </svg>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>,
          document.body
        )}
    </section>
  );
};

export default Hero;
