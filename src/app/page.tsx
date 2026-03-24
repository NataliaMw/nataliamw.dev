"use client";

import { motion } from "framer-motion";

const projects = [
  {
    title: "palette-thief",
    description:
      "Extract dominant color palettes from any image. Built with smart color quantization algorithms for accurate, beautiful results.",
    tags: ["TypeScript", "Canvas API", "Color Science"],
    link: "https://github.com/NataliaMw/palette-thief",
  },
  {
    title: "mood-playlist",
    description:
      "Generate Spotify playlists based on your current mood using sentiment analysis and the Spotify API.",
    tags: ["Python", "Spotify API", "NLP"],
    link: "https://github.com/NataliaMw/mood-playlist",
  },
  {
    title: "pixel-passport",
    description:
      "A travel journal app that turns your adventures into a visual pixel-art map. Track, share, and relive your journeys.",
    tags: ["React", "Node.js", "Mapbox"],
    link: "https://github.com/NataliaMw/pixel-passport",
  },
  {
    title: "cli-focus",
    description:
      "A minimal CLI tool for timed focus sessions with ambient soundscapes. Stay in flow without leaving the terminal.",
    tags: ["Rust", "CLI", "Audio"],
    link: "https://github.com/NataliaMw/cli-focus",
  },
];

const navLinks = [
  { label: "About", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Contact", href: "#contact" },
];

const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-[#0a0a0a]/80 border-b border-white/5">
      <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
        <a
          href="#"
          className="text-lg font-semibold tracking-tight text-white hover:text-amber-400 transition-colors"
        >
          nm.
        </a>
        <div className="flex gap-8">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-zinc-400 hover:text-amber-400 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}

function HeroSection() {
  return (
    <section className="animated-gradient relative min-h-screen flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(251,191,36,0.04)_0%,_transparent_70%)]" />
      <motion.div
        className="relative text-center max-w-3xl"
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        <motion.h1
          className="text-6xl sm:text-8xl font-bold tracking-tight text-white mb-6"
          variants={fadeInUp}
          transition={{ duration: 0.8 }}
        >
          Natalia Mawyin
        </motion.h1>
        <motion.p
          className="text-xl sm:text-2xl text-zinc-400 font-light tracking-wide"
          variants={fadeInUp}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          Software Engineer. Builder. Creator.
        </motion.p>
        <motion.div
          className="mt-10"
          variants={fadeInUp}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <a
            href="#projects"
            className="inline-block px-8 py-3 rounded-full border border-amber-400/30 text-amber-400 text-sm font-medium hover:bg-amber-400/10 transition-all"
          >
            View My Work
          </a>
        </motion.div>
      </motion.div>
    </section>
  );
}

function AboutSection() {
  return (
    <section id="about" className="py-32 px-6">
      <div className="max-w-3xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
        >
          <motion.h2
            className="text-sm font-mono text-amber-400 tracking-widest uppercase mb-4"
            variants={fadeInUp}
            transition={{ duration: 0.6 }}
          >
            About
          </motion.h2>
          <motion.div
            className="space-y-6 text-lg text-zinc-400 leading-relaxed"
            variants={fadeInUp}
            transition={{ duration: 0.6 }}
          >
            <p>
              I&apos;m a software engineer who thrives at the intersection of
              clean code and creative problem-solving. I build tools, apps, and
              experiences that are as thoughtful under the hood as they are on
              the surface.
            </p>
            <p>
              When I&apos;m not writing code, you&apos;ll find me exploring new
              technologies, contributing to open source, or sketching out ideas
              for the next thing to build.
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function ProjectCard({
  project,
  index,
}: {
  project: (typeof projects)[0];
  index: number;
}) {
  return (
    <motion.a
      href={project.link}
      target="_blank"
      rel="noopener noreferrer"
      className="group block p-6 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] hover:border-amber-400/20 transition-all duration-300"
      variants={fadeInUp}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <h3 className="text-xl font-semibold text-white group-hover:text-amber-400 transition-colors mb-3">
        {project.title}
      </h3>
      <p className="text-zinc-500 text-sm leading-relaxed mb-4">
        {project.description}
      </p>
      <div className="flex flex-wrap gap-2">
        {project.tags.map((tag) => (
          <span
            key={tag}
            className="text-xs px-3 py-1 rounded-full bg-white/5 text-zinc-400"
          >
            {tag}
          </span>
        ))}
      </div>
    </motion.a>
  );
}

function ProjectsSection() {
  return (
    <section id="projects" className="py-32 px-6">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
        >
          <motion.h2
            className="text-sm font-mono text-amber-400 tracking-widest uppercase mb-12"
            variants={fadeInUp}
            transition={{ duration: 0.6 }}
          >
            Projects
          </motion.h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {projects.map((project, index) => (
              <ProjectCard key={project.title} project={project} index={index} />
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function ContactSection() {
  return (
    <section id="contact" className="py-32 px-6 border-t border-white/5">
      <div className="max-w-3xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
        >
          <motion.h2
            className="text-sm font-mono text-amber-400 tracking-widest uppercase mb-4"
            variants={fadeInUp}
            transition={{ duration: 0.6 }}
          >
            Contact
          </motion.h2>
          <motion.p
            className="text-lg text-zinc-400 mb-10"
            variants={fadeInUp}
            transition={{ duration: 0.6 }}
          >
            Want to collaborate or just say hello? Reach out through any of
            these channels.
          </motion.p>
          <motion.div
            className="flex flex-wrap gap-6"
            variants={fadeInUp}
            transition={{ duration: 0.6 }}
          >
            <a
              href="https://github.com/NataliaMw"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-400 hover:text-amber-400 transition-colors text-sm font-medium"
            >
              GitHub
            </a>
            <a
              href="https://linkedin.com/in/nataliamawyin"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-400 hover:text-amber-400 transition-colors text-sm font-medium"
            >
              LinkedIn
            </a>
            <a
              href="mailto:hello@nataliamw.dev"
              className="text-zinc-400 hover:text-amber-400 transition-colors text-sm font-medium"
            >
              hello@nataliamw.dev
            </a>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="py-8 px-6 text-center">
      <p className="text-xs text-zinc-600">
        Built with Next.js and care.
      </p>
    </footer>
  );
}

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <ProjectsSection />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
