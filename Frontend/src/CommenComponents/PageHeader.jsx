import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

const PageHeader = ({ title, subtitle, background }) => {
  const bgImage = background || "/PageHeaderIMG/3.png";
  const canvasRef = useRef(null);

  // Particle animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const resizeCanvas = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    resizeCanvas();

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const particleCount = window.innerWidth < 640 ? 24 : 55;
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2 + 0.5,
      dx: (Math.random() - 0.5) * 0.4,
      dy: (Math.random() - 0.5) * 0.4,
      alpha: Math.random() * 0.5 + 0.2,
    }));

    let animId;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${p.alpha})`;
        ctx.fill();
        p.x += p.dx;
        p.y += p.dy;
        if (p.x < 0 || p.x > width) p.dx *= -1;
        if (p.y < 0 || p.y > height) p.dy *= -1;
      });
      if (!reducedMotion) animId = requestAnimationFrame(draw);
    };
    const handleResize = () => {
      resizeCanvas();
      if (reducedMotion) draw();
    };
    window.addEventListener("resize", handleResize);
    draw();
    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div
      className="relative flex min-h-[220px] w-full items-center justify-center overflow-hidden px-3 py-10 sm:min-h-[250px] sm:py-12 md:min-h-[280px] md:py-14"
      style={{
        backgroundImage: `url(${bgImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Layered dark overlays */}
      <div className="absolute inset-0 bg-gradient-to-br from-black/85 via-[#081A59]/70 to-black/60"></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>

      {/* Animated particle canvas */}
      <canvas aria-hidden="true" ref={canvasRef} className="absolute inset-0 h-full w-full opacity-60" />

      {/* Left glowing vertical accent */}
      <div className="absolute left-0 top-0 h-full w-1.5 bg-gradient-to-b from-transparent via-[#0c5940] to-transparent"></div>

      {/* Top shimmer bar */}
      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[var(--secondary)] to-transparent opacity-70"></div>

      {/* Bottom shimmer bar */}
      <div className="absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#0c5940] via-[var(--secondary)] to-transparent"></div>

      {/* Big glowing orbs */}
      <div className="absolute -top-16 -right-16 w-72 h-72 rounded-full bg-[var(--secondary)] opacity-10 blur-3xl pointer-events-none animate-pulse"></div>
      <div className="absolute -bottom-16 -left-16 w-72 h-72 rounded-full bg-[#0c5940] opacity-15 blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-40 rounded-full bg-[var(--primary)] opacity-10 blur-3xl pointer-events-none"></div>

      {/* Main Content */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center gap-3 px-3 text-center sm:gap-4 sm:px-6">

        {/* Eyebrow badge */}
        <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 shadow-lg backdrop-blur-md sm:px-5">
          <span className="w-2 h-2 rounded-full bg-[#0c5940] animate-ping"></span>
          <span className="text-xs font-bold tracking-[0.2em] text-white/80 uppercase">Ozone Enterprises</span>
        </div>

        {/* Title with gradient highlight */}
        <h1 className="break-words text-3xl font-black leading-tight tracking-tight text-white drop-shadow-2xl sm:text-4xl md:text-5xl lg:text-6xl">
          <span className="relative">
            {title}
            {/* Underline glow */}
            <span className="absolute -bottom-2 left-0 w-full h-[3px] bg-gradient-to-r from-[#0c5940] via-[var(--secondary)] to-transparent rounded-full"></span>
          </span>
        </h1>

        {/* Subtitle */}
        {subtitle && (
          <p className="max-w-xl text-xs leading-relaxed text-gray-300 sm:text-sm md:text-base">
            {subtitle}
          </p>
        )}

        {/* Breadcrumb pill */}
        <div className="mt-1 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs text-gray-300 shadow-md backdrop-blur-md sm:px-5 sm:text-sm">
          <Link to="/" className="flex items-center gap-1 hover:text-white transition-colors font-semibold text-white">
            <Home size={13} />
            Home
          </Link>
          <ChevronRight size={13} className="text-gray-400" />
          <span className="text-[#06C167] font-bold">{title}</span>
        </div>

      </div>

      {/* Corner decorative dots grid */}
      <div className="absolute bottom-6 right-6 grid grid-cols-4 gap-1.5 opacity-20 pointer-events-none">
        {Array.from({ length: 16 }).map((_, i) => (
          <div key={i} className="w-1.5 h-1.5 rounded-full bg-white"></div>
        ))}
      </div>
      <div className="absolute top-6 left-8 grid grid-cols-3 gap-1.5 opacity-15 pointer-events-none">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="w-1.5 h-1.5 rounded-full bg-white"></div>
        ))}
      </div>

    </div>
  );
};

export default PageHeader;