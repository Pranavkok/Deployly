"use client";

import { use, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import Link from "next/link";

type Status = "connecting" | "building" | "done" | "error";

export default function DeployPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = use(params);
  const [logs, setLogs] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("connecting");
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Check if build already finished (missed the live "Done" event)
  useEffect(() => {
    const poll = setInterval(async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000"}/status/${projectId}`);
        const { status } = await res.json();
        if (status === "done") {
          setStatus("done");
          setLogs((prev) => prev.some(l => l.includes("complete")) ? prev : [...prev, "✓  Deployment complete."]);
          clearInterval(poll);
        }
      } catch { /* api not reachable yet */ }
    }, 2000);
    return () => clearInterval(poll);
  }, [projectId]);

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:9002");

    socket.on("connect", () => {
      setStatus("building");
      socket.emit("subscribe", `logs:${projectId}`);
    });

    socket.on("message", (raw: string) => {
      let log = raw;
      try {
        const parsed = JSON.parse(raw);
        log = parsed.log ?? raw;
      } catch {
        // raw is already a plain string
      }

      if (log === "Done") {
        setStatus("done");
        setLogs((prev) => [...prev, "✓  Deployment complete."]);
      } else if (log.startsWith("Joined ")) {
        // ignore socket join confirmation
      } else {
        setLogs((prev) => [...prev, log]);
      }
    });

    socket.on("connect_error", () => setStatus("error"));

    return () => {
      socket.disconnect();
    };
  }, [projectId]);

  // Keep terminal scrolled to the bottom
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const proxyHost = process.env.NEXT_PUBLIC_PROXY_HOST || 'localhost';
  const projectURL = `http://${projectId}.${proxyHost}:8000`;

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="fixed inset-0 bg-grid pointer-events-none z-0" />

      {/* ─── Header ─── */}
      <header className="fixed top-0 inset-x-0 z-50 border-b border-white/[0.06] backdrop-blur-md bg-black/70">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 opacity-60 hover:opacity-100 transition-opacity duration-200"
          >
            <div className="w-2 h-2 rounded-full bg-violet-500 pulse-dot" />
            <span className="font-mono text-sm tracking-[0.22em] text-white/70">
              DEPLOYLY
            </span>
          </Link>

          {/* Live status badge */}
          <div className="flex items-center gap-2">
            {status === "connecting" && (
              <>
                <div className="w-2 h-2 rounded-full bg-white/20 pulse-dot" />
                <span className="font-mono text-[0.62rem] text-white/30 tracking-[0.25em] uppercase">
                  Connecting
                </span>
              </>
            )}
            {status === "building" && (
              <>
                <div className="w-2 h-2 rounded-full bg-yellow-400 pulse-dot" />
                <span className="font-mono text-[0.62rem] text-yellow-400/70 tracking-[0.25em] uppercase">
                  Building
                </span>
              </>
            )}
            {status === "done" && (
              <>
                <div className="w-2 h-2 rounded-full bg-green-400" />
                <span className="font-mono text-[0.62rem] text-green-400/70 tracking-[0.25em] uppercase">
                  Live
                </span>
              </>
            )}
            {status === "error" && (
              <>
                <div className="w-2 h-2 rounded-full bg-red-400" />
                <span className="font-mono text-[0.62rem] text-red-400/70 tracking-[0.25em] uppercase">
                  Error
                </span>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ─── Main ─── */}
      <main className="relative z-10 max-w-4xl mx-auto px-6 pt-32 pb-24">
        {/* Chapter header */}
        <div className="mb-12">
          <p className="anim-0 font-mono text-[0.65rem] tracking-[0.4em] text-violet-400/45 mb-6 uppercase">
            Chapter III — The Build
          </p>
          <h1 className="anim-1 text-[clamp(2rem,5vw,3.5rem)] font-bold tracking-tight leading-tight mb-4">
            <span className="text-gradient">{projectId}</span>
            <br />
            is being deployed.
          </h1>
          <p className="anim-2 text-white/30 text-base max-w-sm leading-relaxed">
            Watch your repository transform into a live deployment in real time.
          </p>
        </div>

        {/* ─── Terminal ─── */}
        <div className="terminal anim-2 mb-8">
          {/* Terminal chrome */}
          <div className="terminal-header">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/55" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/55" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/55" />
            <span className="font-mono text-[0.6rem] text-white/18 ml-auto tracking-wider">
              deployly build — {projectId}
            </span>
          </div>

          {/* Log output */}
          <div className="p-6 min-h-72 max-h-[55vh] overflow-y-auto">
            {status === "connecting" && (
              <div className="flex items-center gap-2.5 text-white/25 font-mono text-sm">
                <svg
                  className="w-3.5 h-3.5 spin flex-shrink-0"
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
                Connecting to build server…
              </div>
            )}

            {logs.map((log, i) => {
              const isSuccess =
                log.startsWith("✓") || log.toLowerCase().includes("done");
              const isError =
                log.startsWith("error") ||
                log.toLowerCase().startsWith("err");
              const isUpload =
                log.startsWith("upload") || log.startsWith("Starting");
              return (
                <div key={i} className="flex gap-3 mb-1.5 font-mono text-sm leading-relaxed">
                  <span className="text-green-400/25 select-none flex-shrink-0">
                    $
                  </span>
                  <span
                    className={
                      isSuccess
                        ? "text-green-400"
                        : isError
                          ? "text-red-400/80"
                          : isUpload
                            ? "text-violet-400/70"
                            : "text-green-300/55"
                    }
                  >
                    {log}
                  </span>
                </div>
              );
            })}

            {/* Blinking cursor while building */}
            {(status === "building" || status === "connecting") && logs.length > 0 && (
              <div className="flex gap-3 mt-2">
                <span className="text-green-400/25 font-mono text-sm select-none">$</span>
                <span className="cursor-blink inline-block w-2 h-[1em] bg-green-400/55 mt-0.5" />
              </div>
            )}

            <div ref={logsEndRef} />
          </div>
        </div>

        {/* ─── Success card ─── */}
        {status === "done" && (
          <div className="border border-green-500/18 rounded-2xl bg-green-500/[0.04] overflow-hidden">
            <div className="p-8">
              <div className="flex items-center gap-3 mb-7">
                <div className="w-2.5 h-2.5 rounded-full bg-green-400 pulse-dot" />
                <span className="font-mono text-[0.62rem] text-green-400/60 tracking-[0.3em] uppercase">
                  Deployment Complete
                </span>
              </div>

              <h2 className="text-2xl font-bold mb-2">
                Your project is live.
              </h2>
              <p className="text-white/30 text-sm mb-8 leading-relaxed">
                Your site is now accessible at the following URL. Share it, open
                it, or deploy another.
              </p>

              {/* URL display */}
              <div className="bg-black/50 rounded-xl border border-white/[0.06] p-4 mb-8 font-mono text-sm">
                <span className="text-white/20">http://</span>
                <span className="text-violet-400 font-bold">{projectId}</span>
                <span className="text-white/20">.{proxyHost}:8000</span>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={projectURL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-deploy flex-1 py-4 rounded-xl font-mono text-sm tracking-[0.15em] text-white/75 text-center"
                >
                  Visit your site →
                </a>
                <Link
                  href="/"
                  className="flex-1 py-4 rounded-xl font-mono text-sm tracking-[0.15em] text-white/35 text-center border border-white/[0.07] hover:border-white/15 hover:text-white/55 transition-all duration-200"
                >
                  Deploy another
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ─── Error card ─── */}
        {status === "error" && (
          <div className="border border-red-500/18 rounded-2xl bg-red-500/[0.04] p-8">
            <div className="font-mono text-[0.62rem] text-red-400/60 tracking-[0.3em] uppercase mb-3">
              Connection Error
            </div>
            <p className="text-white/40 text-sm leading-relaxed mb-6">
              Could not connect to the build server on port&nbsp;9002. Make sure
              the API server is running.
            </p>
            <Link
              href="/"
              className="font-mono text-sm text-white/35 hover:text-white/60 transition-colors duration-200"
            >
              ← Go back
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
