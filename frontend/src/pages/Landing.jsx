import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircleHelp,
  ClipboardCheck,
  Download,
  FileText,
  Layers3,
  MessageSquareText,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

const features = [
  { icon: ScanSearch, title: "Understand the request", description: "Turn an unstructured client message into clear goals, requirements, scope, and open questions." },
  { icon: MessageSquareText, title: "Resolve the unknowns", description: "Work through guided clarification questions and make missing details visible before work begins." },
  { icon: ClipboardCheck, title: "Create a structured brief", description: "Bring scope, deliverables, constraints, timeline, and budget together in one useful document." },
  { icon: ShieldCheck, title: "Review with confidence", description: "Review the AI analysis, approve the direction, and keep the brief lifecycle organized." },
  { icon: Download, title: "Share a polished brief", description: "Generate a final brief and export the result as a PDF when it is ready to share." },
  { icon: Workflow, title: "Follow every stage", description: "Keep track of progress from the first request through clarification and final brief generation." },
];

const steps = [
  { number: "01", icon: FileText, title: "Bring the request", description: "Start with the client's message, project idea, or rough requirements." },
  { number: "02", icon: Sparkles, title: "Review the analysis", description: "AI organizes the request and highlights gaps. You stay in control of approval." },
  { number: "03", icon: CircleHelp, title: "Clarify the details", description: "Answer focused questions to resolve uncertainty and complete the requirements." },
  { number: "04", icon: ClipboardCheck, title: "Create the brief", description: "Generate a structured brief that is ready to review, manage, and share." },
];

function ProductPreview() {
  const [activeStage, setActiveStage] = useState(0);

  const stages = [
    { label: "Understanding the request", detail: "Reading the client's message and identifying the project goal.", status: "Analyzing", items: ["Project goal detected", "Core intent understood", "Context organized"] },
    { label: "Extracting requirements", detail: "Turning broad ideas into clear, actionable requirements.", status: "Extracting", items: ["Product catalogue", "Customer accounts", "Shopping cart", "Secure checkout"] },
    { label: "Finding what is missing", detail: "Spotting unanswered questions before anyone starts building.", status: "Clarifying", items: ["Payment provider", "Delivery locations", "Launch timeline"] },
    { label: "Building your project brief", detail: "Bringing the decisions together into one structured brief.", status: "Structuring", items: ["Scope & deliverables", "Constraints & timeline", "Open questions resolved"] },
  ];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveStage((current) => (current + 1) % stages.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, []);

  const current = stages[activeStage];

  return (
    <div className="relative mx-auto w-full max-w-[540px]">
      <style>{`
        @keyframes briefready-scan { 0% { transform: translateY(-8px); opacity: 0; } 18% { opacity: .8; } 82% { opacity: .8; } 100% { transform: translateY(170px); opacity: 0; } }
        @keyframes briefready-orbit { to { transform: rotate(360deg); } }
        @keyframes briefready-dot { 0%, 100% { opacity: .35; transform: scale(.85); } 50% { opacity: 1; transform: scale(1); } }
        @keyframes briefready-enter { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: translateY(0); } }
        .briefready-scan { animation: briefready-scan 2.8s ease-in-out infinite; }
        .briefready-orbit { animation: briefready-orbit 12s linear infinite; }
        .briefready-enter { animation: briefready-enter .35s ease both; }
        @media (prefers-reduced-motion: reduce) {
          .briefready-scan, .briefready-orbit { animation: none !important; }
          .briefready-enter { animation: none !important; }
        }
      `}</style>
      <div className="absolute -inset-6 rounded-[36px] bg-[#dfe5d9]/60 blur-3xl" />
      <div className="relative overflow-hidden rounded-[24px] border border-[#eae8e1] bg-white shadow-[0_28px_80px_rgba(44,48,39,0.10)]">
        <div className="flex items-center justify-between border-b border-[#efeee9] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef1eb] text-[#71816b]"><Layers3 size={17} /></div>
            <div><p className="text-[13px] font-bold text-[#292b26]">BriefReady AI workspace</p><p className="mt-0.5 text-[11px] text-[#999a91]">Website redesign · Live preview</p></div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#edf2e9] px-3 py-1.5 text-[10px] font-semibold text-[#65775f]"><span className="h-1.5 w-1.5 rounded-full bg-[#899783]" style={{ animation: "briefready-dot 1.4s ease-in-out infinite" }} /> AI at work</span>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[1.7px] text-[#999a91]">01 / Client request</p>
            <p className="mt-2 rounded-xl bg-[#f8f7f3] p-4 text-[12px] leading-6 text-[#666960]">“I need a modern website for my online store. Customers should be able to browse products and place orders easily.”</p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#e8ebe4] bg-[#fbfcfa] p-4">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#e6ecdf]/70 to-transparent" />
            <div className="briefready-scan pointer-events-none absolute inset-x-4 top-0 h-px bg-[#899783] shadow-[0_0_12px_2px_rgba(137,151,131,0.35)]" />
            <div className="relative flex items-center gap-2 text-[#71816b]"><Sparkles size={15} /><span className="text-[12px] font-bold text-[#34372f]">AI is working through the brief</span><span className="ml-auto text-[10px] text-[#8c9585]">{current.status}</span></div>
            <div key={activeStage} className="briefready-enter mt-4">
              <p className="text-[13px] font-semibold text-[#34372f]">{current.label}</p>
              <p className="mt-1 text-[11px] leading-5 text-[#777970]">{current.detail}</p>
              <div className="mt-3 space-y-2">
                {current.items.map((item, index) => <div key={item} className="flex items-center gap-2 text-[11px] text-[#686b62]" style={{ animation: "briefready-enter .35s ease both", animationDelay: `${index * 90}ms` }}><CheckCircle2 size={13} className="shrink-0 text-[#899783]" />{item}</div>)}
              </div>
            </div>
            <div className="mt-4 flex gap-1.5">
              {stages.map((stage, index) => <div key={stage.status} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${index <= activeStage ? "bg-[#899783]" : "bg-[#e7e8e1]"}`} />)}
            </div>
            <div className="mt-2 flex justify-between text-[9px] text-[#a0a197]"><span>AI workflow</span><span>Stage {activeStage + 1} of {stages.length}</span></div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#efeee9] p-3"><div className="flex items-center gap-2 text-[#71816b]"><ScanSearch size={14} /><span className="text-[10px] font-semibold text-[#55584f]">Request analysis</span></div><p className="mt-2 text-[10px] text-[#999a91]">Understand the real goal</p></div>
            <div className="rounded-xl border border-[#efeee9] p-3"><div className="flex items-center gap-2 text-[#71816b]"><CircleHelp size={14} /><span className="text-[10px] font-semibold text-[#55584f]">Gap detection</span></div><p className="mt-2 text-[10px] text-[#999a91]">Surface missing details</p></div>
            <div className="rounded-xl border border-[#efeee9] p-3"><div className="flex items-center gap-2 text-[#71816b]"><ClipboardCheck size={14} /><span className="text-[10px] font-semibold text-[#55584f]">Guided completion</span></div><p className="mt-2 text-[10px] text-[#999a91]">Resolve open questions</p></div>
            <div className="rounded-xl border border-[#efeee9] p-3"><div className="flex items-center gap-2 text-[#71816b]"><FileText size={14} /><span className="text-[10px] font-semibold text-[#55584f]">Brief generation</span></div><p className="mt-2 text-[10px] text-[#999a91]">Create a shareable brief</p></div>
          </div>
          <div className="flex items-center justify-between border-t border-[#efeee9] pt-4">
            <div><p className="text-[11px] font-semibold text-[#55584f]">Human-approved workflow</p><p className="mt-1 text-[10px] text-[#999a91]">AI assists. You make the decisions.</p></div>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#edf2e9] text-[#71816b]"><ShieldCheck size={16} /></span>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-2xl border border-[#eae8e1] bg-white px-4 py-3 shadow-[0_12px_35px_rgba(44,48,39,0.10)] sm:flex">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#edf2e9] text-[#71816b]"><Check size={16} /></span>
        <div><p className="text-[11px] font-bold text-[#34372f]">Clarity, before execution</p><p className="mt-0.5 text-[10px] text-[#999a91]">A shared understanding of the work</p></div>
      </div>
    </div>
  );
}

export default function Landing() {
  useEffect(() => {
    const elements = document.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -45px 0px" });

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen overflow-hidden bg-[#f8f7f3]">
      <Navbar />
      <main>
        <section className="page-container grid items-center gap-16 py-20 lg:min-h-[690px] lg:grid-cols-[0.95fr_1.05fr] lg:py-24">
          <div className="animate-fade-in" data-reveal="left">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#e3e6de] bg-white/70 px-3.5 py-2 text-[11px] font-semibold tracking-wide text-[#71816b]"><Sparkles size={13} /> A clearer way to start every project</div>
            <h1 className="font-display max-w-[620px] text-[44px] font-semibold leading-[1.12] tracking-[-2.4px] text-[#242622] sm:text-6xl lg:text-[66px]">
              Make the work clear <span className="text-[#899783]">before it begins.</span>
            </h1>
            <p className="mt-7 max-w-[510px] text-[15px] leading-8 text-[#777970] sm:text-base">
              BriefReady turns vague client requests into structured, actionable project briefs. Understand the request, uncover what is missing, and align on the details before development starts.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/signup" className="primary-button px-6 py-3.5">Create your first brief <ArrowUpRight size={16} /></Link>
              <a href="#how-it-works" className="secondary-button px-6 py-3.5">See how it works <ArrowRight size={15} /></a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-[11px] font-medium text-[#777970]">
              {["AI-assisted, human-approved", "Guided clarification", "Shareable final briefs"].map((item) => <span key={item} className="flex items-center gap-2"><CheckCircle2 size={14} className="text-[#899783]" />{item}</span>)}
            </div>
          </div>
          <div className="px-2 py-6 sm:px-5" data-reveal="right"><ProductPreview /></div>
        </section>

        <section className="border-y border-[#eae8e1] bg-white/70 py-7" data-reveal="up">
          <div className="page-container grid gap-6 sm:grid-cols-3">
            {[["Less guesswork", "Make expectations visible"], ["One guided process", "From request to final brief"], ["People stay in control", "Review before moving forward"]].map(([title, subtitle]) => <div key={title} className="text-center"><p className="text-[13px] font-semibold text-[#34372f]">{title}</p><p className="mt-1.5 text-[11px] text-[#92938a]">{subtitle}</p></div>)}
          </div>
        </section>

        <section className="page-container grid items-center gap-14 py-24 lg:grid-cols-2 lg:py-28">
          <div data-reveal="left">
            <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#899783]">The problem</p>
            <h2 className="font-display mt-4 max-w-lg text-3xl font-semibold leading-tight tracking-[-1px] text-[#242622] sm:text-[40px]">A good project can get lost in an unclear request.</h2>
            <p className="mt-6 max-w-lg text-sm leading-8 text-[#777970]">Clients often know what they want to achieve, but the details are scattered across messages, assumptions, and conversations. That leaves freelancers guessing about scope, deliverables, and expectations.</p>
            <p className="mt-4 max-w-lg text-sm leading-8 text-[#777970]">BriefReady creates a shared point of clarity, so everyone can understand the work before it moves forward.</p>
          </div>
          <div className="rounded-[22px] border border-[#eae8e1] bg-white p-6 sm:p-8" data-reveal="right">
            <p className="text-[10px] font-bold uppercase tracking-[1.6px] text-[#999a91]">From uncertainty to alignment</p>
            <div className="mt-5 space-y-3">{["Incomplete requirements", "Unclear scope and deliverables", "Open questions and assumptions", "Information spread across messages"].map((item) => <div key={item} className="flex items-center gap-3 rounded-xl bg-[#f8f7f3] px-4 py-3 text-[12px] text-[#686b62]"><CircleHelp size={15} className="text-[#a58b5d]" />{item}</div>)}</div>
            <div className="my-5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[1.3px] text-[#899783]"><ArrowRight size={14} /> Organized with BriefReady</div>
            <div className="rounded-xl border border-[#e4e9df] bg-[#f7f9f5] p-4"><div className="flex items-center gap-2 text-[#71816b]"><CheckCircle2 size={16} /><span className="text-[12px] font-semibold text-[#34372f]">A brief everyone can work from</span></div><p className="mt-2 text-[11px] leading-6 text-[#777970]">Goals, scope, deliverables, constraints, timeline, budget, and unresolved questions brought together.</p></div>
          </div>
        </section>

        <section id="features" className="border-y border-[#eae8e1] bg-white py-24">
          <div className="page-container">
            <div className="max-w-xl" data-reveal="up"><p className="text-[10px] font-bold uppercase tracking-[2px] text-[#899783]">A connected workspace</p><h2 className="font-display mt-4 text-3xl font-semibold tracking-[-1px] text-[#242622] sm:text-[40px]">Everything needed to get on the same page.</h2><p className="mt-4 text-sm leading-7 text-[#777970]">A practical workflow that takes a project from an initial request to a brief that is ready to share.</p></div>
            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, description }, index) => <article key={title} className="group rounded-2xl border border-[#eeece6] bg-[#fdfdfa] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#d9dfd3] hover:shadow-[0_14px_35px_rgba(44,48,39,0.06)]" data-reveal="up" style={{ "--reveal-delay": `${index * 90}ms` }}><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf1e9] text-[#71816b] transition-colors group-hover:bg-[#899783] group-hover:text-white"><Icon size={18} /></span><span className="text-[10px] font-semibold tracking-widest text-[#c2c3ba]">0{index + 1}</span></div><h3 className="mt-6 text-[14px] font-semibold text-[#34372f]">{title}</h3><p className="mt-2 text-[12px] leading-6 text-[#85867d]">{description}</p></article>)}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="page-container py-24 lg:py-28">
          <div className="mx-auto max-w-xl text-center" data-reveal="up"><p className="text-[10px] font-bold uppercase tracking-[2px] text-[#899783]">How it works</p><h2 className="font-display mt-4 text-3xl font-semibold tracking-[-1px] text-[#242622] sm:text-[40px]">Four steps to a clearer brief.</h2><p className="mt-4 text-sm leading-7 text-[#777970]">AI helps organize the information. You guide the decisions at every stage.</p></div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ number, icon: Icon, title, description }) => <article key={number} className="rounded-2xl border border-[#eae8e1] bg-white p-6" data-reveal="up" style={{ "--reveal-delay": `${Number(number) * 75}ms` }}><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf1e9] text-[#71816b]"><Icon size={18} /></span><span className="font-display text-xl font-semibold text-[#d6d7ce]">{number}</span></div><h3 className="mt-7 text-[14px] font-semibold text-[#34372f]">{title}</h3><p className="mt-2 text-[12px] leading-6 text-[#85867d]">{description}</p></article>)}
          </div>
        </section>

        <section id="about" className="page-container pb-24">
          <div className="rounded-[24px] border border-[#e5e7df] bg-[#eef1eb] px-7 py-16 text-center sm:px-14" data-reveal="up">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#71816b]"><Layers3 size={21} /></span>
            <h2 className="font-display mx-auto mt-6 max-w-2xl text-3xl font-semibold tracking-[-1px] text-[#242622] sm:text-[40px]">Start with clarity. Build with confidence.</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#777970]">Bring the request. Work through the unknowns. Create a brief that gives everyone a clearer direction.</p>
            <Link to="/signup" className="primary-button mt-8 px-6 py-3.5">Get started with BriefReady <ArrowUpRight size={16} /></Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#eae8e1] bg-white py-8">
        <div className="page-container flex flex-col items-center justify-between gap-3 sm:flex-row">
          <Link to="/" className="font-display text-[16px] font-extrabold tracking-tight text-[#242622]">BriefReady<span className="text-[#899783]">.</span></Link>
          <span className="text-[11px] text-[#999a91]">Turn project uncertainty into clarity.</span>
          <span className="text-[11px] text-[#999a91]">© 2027 BriefReady. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
