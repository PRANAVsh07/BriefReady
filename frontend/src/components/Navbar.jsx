import { Link } from "react-router-dom";
import { ArrowUpRight, Layers3 } from "lucide-react";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#eae8e1]/80 bg-[#f8f7f3]/90 backdrop-blur-xl">
      <nav className="page-container flex h-[76px] items-center justify-between">
        <Link to="/" className="flex items-center gap-3" aria-label="BriefReady home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#899783] text-white">
            <Layers3 size={18} strokeWidth={2} />
          </span>
          <span className="font-display text-[19px] font-extrabold tracking-[-0.7px] text-[#242622]">
            BriefReady<span className="text-[#899783]">.</span>
          </span>
        </Link>

        <div className="hidden items-center gap-9 text-[13px] font-medium text-[#777970] md:flex">
          <a href="#features" className="transition-colors hover:text-[#242622]">Features</a>
          <a href="#how-it-works" className="transition-colors hover:text-[#242622]">How it works</a>
          <a href="#about" className="transition-colors hover:text-[#242622]">About</a>
        </div>

        <div className="flex items-center gap-5">
          <Link to="/login" className="hidden text-[13px] font-semibold text-[#55584f] transition-colors hover:text-[#242622] sm:block">
            Log in
          </Link>
          <Link to="/signup" className="primary-button">
            Get started <ArrowUpRight size={15} />
          </Link>
        </div>
      </nav>
    </header>
  );
}
