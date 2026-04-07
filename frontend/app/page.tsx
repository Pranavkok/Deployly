"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [gitURL, setGitURL] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  // Scroll-reveal via Intersection Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("in-view");
        }),
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gitURL.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000"}/project`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gitURL: gitURL.trim() }),
      });
      if (!res.ok) throw new Error("Server error");
      const { data } = await res.json();
      router.push(`/deploy/${data.projectSlug}`);
    } catch {
      setError(
        "Could not connect to the build server. Is it running on port 9000?"
      );
      setLoading(false);
    }
  };

  const scrollToDeploy = () => {
    document.getElementById("deploy")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">
      {/* Persistent grid background */}
      <div className="fixed inset-0 bg-grid pointer-events-none z-0" />

      {/* ─── Header ─── */}
      <header className="fixed top-0 inset-x-0 z-50 border-b border-white/[0.06] backdrop-blur-md bg-black/70">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-violet-500 pulse-dot" />
            <span className="font-mono text-sm tracking-[0.22em] text-white/60">
              DEPLOYLY
            </span>
          </div>
          <span className="font-mono text-xs text-white/20">v0.1.0-alpha</span>
        </div>
      </header>

      {/* ════════════════════════════════════════════
          PROLOGUE — Full-screen hero
      ════════════════════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-20">
        <div className="absolute inset-0 hero-glow pointer-events-none" />

        <div className="relative z-10 max-w-4xl mx-auto">
          <p className="anim-0 font-mono text-[0.65rem] tracking-[0.4em] text-violet-400/45 mb-10 uppercase">
            Prologue
          </p>

          <h1 className="anim-1 font-bold tracking-tighter leading-[0.88] mb-10 text-[clamp(3.2rem,9vw,6.5rem)]">
            Your code is a story
            <br />
            <span className="text-gradient">waiting to be told.</span>
          </h1>

          <p className="anim-2 text-lg md:text-xl text-white/30 max-w-sm mx-auto leading-relaxed">
            From a GitHub URL to a live deployment.
            <br />
            Seconds, not hours.
          </p>

          <div className="anim-3 mt-20 flex flex-col items-center gap-3">
            <span className="font-mono text-[0.6rem] text-white/15 tracking-[0.4em] uppercase">
              Scroll to begin
            </span>
            <div className="h-16 w-px bg-gradient-to-b from-white/15 to-transparent" />
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          CHAPTER I — The Repository (deploy form)
      ════════════════════════════════════════════ */}
      <section
        id="deploy"
        className="relative min-h-screen flex flex-col justify-center px-6 py-32"
      >
        <div className="reveal max-w-2xl mx-auto w-full">
          <p className="font-mono text-[0.65rem] tracking-[0.4em] text-violet-400/45 mb-8 uppercase">
            Chapter I — The Repository
          </p>

          <h2 className="text-[clamp(2.5rem,6vw,4.5rem)] font-bold tracking-tight leading-[0.92] mb-6">
            It begins with
            <br />a single URL.
          </h2>

          <p className="text-white/30 text-lg leading-relaxed mb-14 max-w-sm">
            Paste your GitHub repository below. We&rsquo;ll handle the build,
            the hosting, and the domain.
          </p>

          <form onSubmit={handleDeploy} className="space-y-4">
            {/* Input */}
            <div className="group relative">
              <div className="absolute -inset-px rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 opacity-0 blur-sm group-focus-within:opacity-25 transition-opacity duration-500 pointer-events-none" />
              <div className="relative flex items-center bg-white/[0.03] border border-white/[0.08] rounded-xl px-5 focus-within:border-violet-500/35 transition-colors duration-300">
                <span className="font-mono text-white/20 text-sm select-none flex-shrink-0 mr-1">
                  →
                </span>
                <input
                  type="text"
                  value={gitURL}
                  onChange={(e) => setGitURL(e.target.value)}
                  placeholder="https://github.com/username/repository"
                  className="flex-1 bg-transparent py-5 text-white placeholder-white/15 font-mono text-sm focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="font-mono text-xs text-red-400/70 flex items-start gap-2">
                <span className="mt-0.5 flex-shrink-0">✕</span>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !gitURL.trim()}
              className="btn-deploy w-full py-5 rounded-xl font-mono text-sm tracking-[0.18em] text-white/80 disabled:opacity-35 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-3">
                  <svg
                    className="w-4 h-4 spin"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-20"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <path
                      className="opacity-80"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Initializing build…
                </span>
              ) : (
                "Begin the Journey →"
              )}
            </button>
          </form>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          CHAPTER II — The Transformation (pipeline)
      ════════════════════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col justify-center px-6 py-32">
        <div className="reveal max-w-4xl mx-auto w-full">
          <p className="font-mono text-[0.65rem] tracking-[0.4em] text-violet-400/45 mb-8 uppercase">
            Chapter II — The Transformation
          </p>

          <h2 className="text-[clamp(2.5rem,6vw,4.5rem)] font-bold tracking-tight leading-[0.92] mb-6">
            Then, something
            <br />
            <span className="text-gradient">invisible happens.</span>
          </h2>

          <p className="text-white/30 text-lg leading-relaxed mb-20 max-w-sm">
            While you wait, your code moves through a pipeline. No servers to
            configure. No YAML to write.
          </p>

          {/* Pipeline cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-white/[0.04] rounded-2xl overflow-hidden border border-white/[0.06]">
            {[
              {
                n: "01",
                symbol: "◈",
                title: "Clone",
                desc: "Your repository is pulled from GitHub into an isolated build container.",
              },
              {
                n: "02",
                symbol: "◎",
                title: "Install",
                desc: "Every dependency your project needs, fetched via npm install.",
              },
              {
                n: "03",
                symbol: "◉",
                title: "Build",
                desc: "npm run build compiles and bundles your source code for production.",
              },
              {
                n: "04",
                symbol: "◆",
                title: "Ship",
                desc: "The output is uploaded to S3. Your project is instantly live.",
              },
            ].map(({ n, symbol, title, desc }) => (
              <div
                key={n}
                className="bg-black hover:bg-white/[0.025] transition-colors duration-300 p-7 flex flex-col gap-5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[0.6rem] text-violet-400/35 tracking-widest">
                    {n}
                  </span>
                  <span className="text-violet-400/50 text-base">{symbol}</span>
                </div>
                <div>
                  <div className="font-semibold text-white text-sm mb-2">
                    {title}
                  </div>
                  <div className="text-white/22 text-xs leading-relaxed">
                    {desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          CHAPTER III — Going Live (URL preview)
      ════════════════════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col justify-center px-6 py-32">
        <div className="reveal max-w-2xl mx-auto w-full">
          <p className="font-mono text-[0.65rem] tracking-[0.4em] text-violet-400/45 mb-8 uppercase">
            Chapter III — Going Live
          </p>

          <h2 className="text-[clamp(2.5rem,6vw,4.5rem)] font-bold tracking-tight leading-[0.92] mb-6">
            Your creation,
            <br />
            alive in the world.
          </h2>

          <p className="text-white/30 text-lg leading-relaxed mb-14 max-w-sm">
            Every project gets its own subdomain. Instantly accessible. No
            configuration. No servers to manage.
          </p>

          {/* Browser mockup */}
          <div className="border border-white/[0.07] rounded-2xl overflow-hidden">
            {/* Chrome bar */}
            <div className="px-5 py-3 bg-white/[0.03] border-b border-white/[0.05] flex items-center gap-3">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/45" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/45" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/45" />
              </div>
              <div className="flex-1 mx-4">
                <div className="bg-black/50 border border-white/[0.06] rounded-md px-3 py-1.5 flex items-center gap-2">
                  <div className="w-3 h-3 text-green-400/40">
                    <svg viewBox="0 0 16 16" fill="currentColor">
                      <path d="M8 1a5 5 0 00-5 5v1H2a1 1 0 00-1 1v5a1 1 0 001 1h12a1 1 0 001-1V8a1 1 0 00-1-1h-1V6a5 5 0 00-5-5zm3 6H5V6a3 3 0 116 0v1z" />
                    </svg>
                  </div>
                  <span className="font-mono text-xs text-white/20">
                    http://
                  </span>
                  <span className="font-mono text-xs text-violet-300/60 font-semibold">
                    your-project
                  </span>
                  <span className="font-mono text-xs text-white/20">
                    .localhost:8000
                  </span>
                </div>
              </div>
            </div>

            {/* Content area */}
            <div className="p-8 bg-black/40">
              <div className="font-mono text-[0.6rem] text-white/20 tracking-[0.3em] mb-4 uppercase">
                Your project lives at
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1 mb-8">
                <span className="text-white/18 font-mono text-2xl">http://</span>
                <span className="text-violet-400 font-mono text-2xl font-bold">
                  your-project
                </span>
                <span className="text-white/18 font-mono text-2xl">
                  .localhost:8000
                </span>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-white/[0.04]">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-400 pulse-dot" />
                  <span className="font-mono text-[0.65rem] text-white/25">
                    Served via reverse proxy from S3
                  </span>
                </div>
                <span className="font-mono text-[0.6rem] text-green-400/40 bg-green-400/8 border border-green-400/15 px-2.5 py-1 rounded-full">
                  200 OK
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          EPILOGUE
      ════════════════════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 py-32">
        <div className="absolute inset-0 hero-glow pointer-events-none opacity-60" />

        <div className="reveal relative z-10 max-w-3xl mx-auto">
          <p className="font-mono text-[0.65rem] tracking-[0.4em] text-violet-400/45 mb-10 uppercase">
            Epilogue
          </p>

          <h2 className="font-bold tracking-tighter leading-[0.88] mb-8 text-[clamp(2.8rem,7.5vw,6rem)]">
            Every great product
            <br />
            started exactly
            <br />
            <span className="text-gradient">like this.</span>
          </h2>

          <p className="text-white/28 text-xl mb-14">Yours is next.</p>

          <button
            onClick={scrollToDeploy}
            className="btn-deploy inline-block px-12 py-5 rounded-xl font-mono text-sm tracking-[0.18em] text-white/75"
          >
            Deploy your project →
          </button>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="relative z-10 border-t border-white/[0.04] py-8 text-center">
        <p className="font-mono text-[0.6rem] text-white/12 tracking-widest uppercase">
          Deployly — A mini Vercel clone
        </p>
      </footer>
    </div>
  );
}
