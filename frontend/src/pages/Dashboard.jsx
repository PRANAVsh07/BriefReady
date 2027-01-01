
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Plus,
  LogOut,
  LoaderCircle,
  ArrowUpRight,
  ClipboardList,
  Clock3,
  CheckCircle2,
  PlayCircle,
  Sparkles,
  Search,
  SlidersHorizontal,
  X,
  FolderOpen,
  TrendingUp,
  RotateCcw,
  BarChart3,
  Activity,
  ShieldCheck,
  LayoutDashboard,
  ChevronRight,
  CalendarDays,
  Zap,
  Command,
  Target,
  Menu,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const PROJECTS_KEY = "briefready_active_projects";

const PROJECT_STAGES = [
  "AI Analysis",
  "Approval",
  "Clarification",
  "Final Brief",
];

const FILTERS = [
  { label: "All Projects", value: "all" },
  { label: "Pending Review", value: "pending_review" },
  { label: "In Progress", value: "in_progress" },
  { label: "Clarification Done", value: "completed" },
  { label: "Brief Generated", value: "brief_generated" },
];

function getTrackedProjects() {
  try {
    const projects = JSON.parse(
      localStorage.getItem(PROJECTS_KEY) || "[]"
    );
    return Array.isArray(projects) ? projects : [];
  } catch (error) {
    console.error("Unable to read projects:", error);
    return [];
  }
}

function getProjectProgress(status) {
  switch (status) {
    case "pending_review": return 25;
    case "in_progress": return 50;
    case "completed": return 75;
    case "brief_generated": return 100;
    default: return 0;
  }
}

function getCompletedStages(status) {
  switch (status) {
    case "pending_review": return 1;
    case "in_progress": return 2;
    case "completed": return 3;
    case "brief_generated": return 4;
    default: return 0;
  }
}

function getStatusLabel(status) {
  switch (status) {
    case "pending_review": return "Pending review";
    case "in_progress": return "In progress";
    case "completed": return "Clarification completed";
    case "brief_generated": return "Brief generated";
    default: return "Active";
  }
}

function getStatusStyle(status) {
  switch (status) {
    case "pending_review":
      return "bg-amber-50 text-[#967644] ring-amber-200";
    case "in_progress":
      return "bg-[#f2f4ef] text-[#71816b] ring-[#dfe5d9]";
    case "completed":
      return "bg-sky-50 text-sky-700 ring-sky-200";
    case "brief_generated":
      return "bg-emerald-50 text-[#657d5c] ring-emerald-200";
    default:
      return "bg-[#f1f0eb] text-[#777970] ring-[#e5e2da]";
  }
}

function getProjectAction(project) {
  switch (project.status) {
    case "pending_review":
      return {
        label: "Review Analysis",
        to: `/new-brief?analysisId=${project.analysisId}`,
        icon: <ClipboardList size={16} />,
      };
    case "in_progress":
      return {
        label: "Continue Clarification",
        to: `/completion/${project.analysisId}`,
        icon: <PlayCircle size={16} />,
      };
    case "completed":
      return {
        label: "Generate Project Brief",
        to: `/completion/${project.analysisId}`,
        icon: <Sparkles size={16} />,
      };
    case "brief_generated":
      return {
        label: "View Project Brief",
        to: project.briefId ? `/brief/${project.briefId}` : "/dashboard",
        icon: <FileText size={16} />,
      };
    default:
      return {
        label: "Continue Project",
        to: `/completion/${project.analysisId}`,
        icon: <ArrowUpRight size={16} />,
      };
  }
}

function getProjectDate(project) {
  const date =
    project.createdAt ||
    project.updatedAt ||
    project.generatedAt ||
    project.completedAt;

  if (!date) return 0;

  const timestamp = new Date(date).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function formatActivityDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";

  return parsedDate.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getActivityDetails(action) {
  switch (action) {
    case "brief_created":
      return {
        label: "Brief created",
        description: "A new project brief was generated.",
        icon: <FileText size={17} />,
        style: "bg-[#edf1e9] text-[#71816b]",
      };
    case "submitted_for_review":
      return {
        label: "Submitted for review",
        description: "The brief was submitted for approval.",
        icon: <Clock3 size={17} />,
        style: "bg-[#f7f1e5] text-[#967644]",
      };
    case "approved":
      return {
        label: "Brief approved",
        description: "The project brief was approved.",
        icon: <CheckCircle2 size={17} />,
        style: "bg-[#edf3e9] text-[#657d5c]",
      };
    default:
      return {
        label: "Project updated",
        description: "A project activity was recorded.",
        icon: <Activity size={17} />,
        style: "bg-[#f1f0eb] text-[#777970]",
      };
  }
}

function SectionHeading({ icon, title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-[#71816b]">{icon}</span>
          <h2 className="text-lg font-bold tracking-tight text-[#292c26]">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="mt-1 text-sm text-[#85867d]">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function StatCard({ title, value, description, icon, iconStyle, trend }) {
  return (
    <article className="stat-card group relative isolate overflow-visible rounded-2xl border border-[#e9e8e1] bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#cbd4c4] hover:shadow-[0_12px_34px_-16px_rgba(113,129,107,0.3)] before:pointer-events-none before:absolute before:-inset-3 before:-z-10 before:rounded-[28px] before:bg-[#aebba5]/50 before:scale-[0.82] before:opacity-0 before:blur-2xl before:transition-opacity before:duration-300 hover:before:animate-[stat-glow-out_1.8s_ease-out_infinite]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-[#85867d]">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#292c26]">
            {value}
          </p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${iconStyle}`}>
          {icon}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <p className="text-xs text-[#85867d]">{description}</p>
        {trend && (
          <span className="text-xs font-semibold text-emerald-600">{trend}</span>
        )}
      </div>
      <div className="absolute bottom-0 left-0 h-0.5 w-0 bg-[#899783] transition-all duration-500 group-hover:w-full" />
    </article>
  );
}

function ProjectProgress({ status }) {
  const progress = getProjectProgress(status);
  const completedStages = getCompletedStages(status);

  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-[#85867d]">
          Workflow progress
        </span>
        <span className="text-xs font-bold text-[#71816b]">{progress}%</span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-[#f0f0eb]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#899783] to-[#71816b] transition-all duration-1000"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-4 gap-1">
        {PROJECT_STAGES.map((stage, index) => {
          const isCompleted = index < completedStages;
          const isCurrent = index === completedStages;

          return (
            <div key={stage} className="min-w-0">
              <div
                className={`mb-2 h-1 rounded-full ${
                  isCompleted
                    ? "bg-[#899783]"
                    : isCurrent
                      ? "bg-[#cbd4c4]"
                      : "bg-[#f0f0eb]"
                }`}
              />
              <span className={`block truncate text-[9px] ${
                isCompleted || isCurrent
                  ? "font-semibold text-[#65695f]"
                  : "text-[#92938a]"
              }`}>
                {stage}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProjectCard({ project }) {
  const action = getProjectAction(project);
  const completed = project.status === "brief_generated";
  const progress = getProjectProgress(project.status);

  return (
    <article className={`group relative isolate rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_36px_-18px_rgba(57,68,49,0.32)] before:pointer-events-none before:absolute before:-inset-3 before:-z-10 before:rounded-[28px] before:opacity-0 before:blur-2xl before:transition-opacity before:duration-300 hover:before:opacity-100 sm:p-6 ${completed ? "border-[#e3e9df] bg-[#fdfefc] hover:border-[#cbd8c5] before:bg-[#c4d2bd]/40" : "border-[#e9e8e1] bg-white hover:border-[#cbd4c4] before:bg-[#aebba5]/45"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            completed ? "bg-[#edf3e9] text-[#657d5c]" : "bg-[#f1f3ed] text-[#71816b]"
          }`}>
            {completed ? <CheckCircle2 size={19} strokeWidth={1.8} /> : <FileText size={19} strokeWidth={1.8} />}
          </div>
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a0a197]">
              {completed ? "Final brief" : "Project brief"}
            </p>
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset ${getStatusStyle(project.status)}`}>
              {getStatusLabel(project.status)}
            </span>
          </div>
        </div>
        <span className="shrink-0 pt-1 text-xs font-semibold tabular-nums text-[#a0a197]">{progress}%</span>
      </div>

      <div className="mt-5 min-h-[82px]">
        <h3 className="line-clamp-1 text-[16px] font-semibold tracking-tight text-[#292c26] transition-colors group-hover:text-[#65775f]">
          {project.title || "Untitled Project"}
        </h3>
        <p className="mt-2 line-clamp-2 text-[13px] leading-[1.65] text-[#85867d]">
          {project.originalRequest || "Continue working on your project."}
        </p>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#92938a]">Workflow progress</span>
          <span className="text-[11px] font-semibold text-[#71816b]">{completed ? "Ready to use" : "In progress"}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[#f0f0eb]">
          <div
            className={`h-full rounded-full transition-all duration-700 ${completed ? "bg-[#71816b]" : "bg-[#899783]"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-3 grid grid-cols-4 gap-1.5" aria-label={`Workflow ${progress}% complete`}>
          {PROJECT_STAGES.map((stage, index) => (
            <span
              key={stage}
              title={stage}
              className={`h-1 rounded-full ${index < getCompletedStages(project.status) ? "bg-[#899783]" : "bg-[#eeeee9]"}`}
            />
          ))}
        </div>
      </div>

      <div className="mt-6 border-t border-[#f0efe9] pt-4">
        <Link
          to={action.to}
          className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-[13px] font-semibold transition-all duration-200 ${
            completed
              ? "border border-[#e8e7df] bg-white text-[#55594f] hover:border-[#cbd4c4] hover:bg-[#f8f9f6]"
              : "bg-[#71816b] text-white hover:bg-[#65775f]"
          }`}
        >
          <span className="flex items-center gap-2">
            {action.icon}
            {action.label}
          </span>
          <ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </article>
  );
}

function ProjectAnalytics({ projects, completionRate }) {
  const statusItems = [
    { label: "Pending review", status: "pending_review", color: "bg-amber-500", dot: "bg-amber-500" },
    { label: "In progress", status: "in_progress", color: "bg-[#899783]", dot: "bg-[#899783]" },
    { label: "Clarification done", status: "completed", color: "bg-[#b7c3ad]", dot: "bg-[#b7c3ad]" },
    { label: "Brief generated", status: "brief_generated", color: "bg-emerald-600", dot: "bg-emerald-600" },
  ];

  const total = projects.length;
  const counts = statusItems.map((item) => ({
    ...item,
    count: projects.filter((project) => project.status === item.status).length,
  }));

  return (
    <section data-dashboard-reveal className="mb-10 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
      <div className="rounded-2xl border border-[#e9e8e1] bg-white p-6 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1f3ed] text-[#71816b]">
              <BarChart3 size={19} strokeWidth={1.8} />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[#292c26]">Project overview</h2>
              <p className="mt-0.5 text-xs text-[#92938a]">A snapshot of where your work stands</p>
            </div>
          </div>
          <span className="rounded-lg border border-[#eeede7] bg-[#fafaf8] px-3 py-1.5 text-[11px] font-semibold tabular-nums text-[#777970]">
            {total} {total === 1 ? "project" : "projects"}
          </span>
        </div>

        {total === 0 ? (
          <div className="mt-7 flex min-h-[174px] flex-col items-center justify-center rounded-xl border border-dashed border-[#e9e8e1] bg-[#fcfcfa] px-5 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1f3ed] text-[#899783]">
              <FolderOpen size={19} />
            </div>
            <p className="text-sm font-semibold text-[#55594f]">Your project overview will appear here</p>
            <p className="mt-1 max-w-xs text-xs leading-5 text-[#92938a]">Create your first brief to start tracking progress across your workflow.</p>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {counts.map((item) => {
              const percentage = total > 0 ? (item.count / total) * 100 : 0;
              return (
                <div key={item.status}>
                  <div className="mb-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                      <span className="text-[13px] font-medium text-[#55594f]">{item.label}</span>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[#777970]">
                      {item.count} <span className="font-normal text-[#a0a197]">· {Math.round(percentage)}%</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#f1f1ec]">
                    <div className={`h-full rounded-full transition-all duration-700 ${item.color}`} style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-[#e5e9df] bg-[#f1f3ed] p-6 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full border-[30px] border-white/45" />
        <div className="pointer-events-none absolute -bottom-20 -left-12 h-48 w-48 rounded-full bg-white/50 blur-3xl" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-[#7c8975]">Workspace health</p>
              <h2 className="mt-1 text-[15px] font-semibold text-[#343a30]">Completion rate</h2>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 text-[#71816b]">
              <Target size={19} />
            </div>
          </div>

          <div className="mt-8 flex items-baseline gap-2">
            <span className="font-['Manrope'] text-5xl font-bold tracking-tight text-[#343a30]">{completionRate}%</span>
            <span className="text-xs text-[#858f7e]">completed</span>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/80">
            <div className="h-full rounded-full bg-[#71816b] transition-all duration-1000" style={{ width: `${completionRate}%` }} />
          </div>

          <p className="mt-4 min-h-[42px] text-[13px] leading-6 text-[#687363]">
            {total === 0
              ? "Once you create projects, this space will show how many have reached a final brief."
              : completionRate === 100
                ? "Every tracked project has reached a finished brief. Excellent work."
                : "Keep moving projects forward. Each completed brief brings more clarity to the work ahead."}
          </p>

          <div className="mt-6 flex items-center gap-2 border-t border-[#dfe5d9] pt-4 text-[11px] font-medium text-[#7c8975]">
            <Zap size={14} />
            <span>Clear work. Better outcomes.</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function RecentActivity({ briefs }) {
  const activities = useMemo(() => {
    return briefs
      .flatMap((brief) =>
        (Array.isArray(brief.activity) ? brief.activity : []).map((event, index) => ({
          ...event,
          briefId: brief._id,
          briefTitle: brief.title || "Untitled Project",
          uniqueKey: `${brief._id}-${event.action}-${event.performedAt || index}`,
        }))
      )
      .sort(
        (a, b) =>
          new Date(b.performedAt || 0).getTime() -
          new Date(a.performedAt || 0).getTime()
      )
      .slice(0, 6);
  }, [briefs]);

  return (
    <section data-dashboard-reveal className="mb-10 rounded-2xl border border-[#e9e8e1] bg-white p-6 shadow-sm sm:p-7">
      <SectionHeading
        icon={<Activity size={18} />}
        title="Recent activity"
        subtitle="The latest updates across your workspace."
        action={
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e7ebe2] bg-[#f7f8f5] px-3 py-1.5 text-[11px] font-semibold text-[#71816b]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#899783]" />
            Live timeline
          </span>
        }
      />

      {activities.length === 0 ? (
        <div className="mt-6 flex min-h-[150px] flex-col items-center justify-center rounded-xl border border-dashed border-[#e9e8e1] bg-[#fcfcfa] px-5 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1f3ed] text-[#899783]">
            <Activity size={19} />
          </div>
          <p className="text-sm font-semibold text-[#55594f]">No activity just yet</p>
          <p className="mt-1 text-xs text-[#92938a]">Project updates will appear here as you work.</p>
        </div>
      ) : (
        <div className="mt-6">
          {activities.map((event, index) => {
            const details = getActivityDetails(event.action);
            return (
              <div key={event.uniqueKey} className="group relative flex gap-4">
                <div className="relative flex w-10 shrink-0 flex-col items-center">
                  <div className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-xl ring-4 ring-white ${details.style}`}>
                    {details.icon}
                  </div>
                  {index !== activities.length - 1 && (
                    <div className="absolute bottom-[-12px] top-10 w-px bg-[#eae9e3]" />
                  )}
                </div>

                <div className="mb-3 min-w-0 flex-1 rounded-xl border border-transparent px-4 py-3 transition-colors duration-200 group-hover:border-[#efeee8] group-hover:bg-[#fcfcfa]">
                  <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#454940]">{details.label}</p>
                      <Link
                        to={`/brief/${event.briefId}`}
                        className="mt-1 block truncate text-[13px] font-medium text-[#71816b] transition-colors hover:text-[#53634d] hover:underline"
                      >
                        {event.briefTitle}
                      </Link>
                    </div>
                    <span className="shrink-0 pt-0.5 text-[11px] tabular-nums text-[#a0a197]">
                      {formatActivityDate(event.performedAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-[#92938a]">
                    {details.description}
                    {event.performedBy?.name && (
                      <span className="font-semibold text-[#686d62]">{" "}By {event.performedBy.name}</span>
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Dashboard() {
  const { user, logout } = useAuth();

  const [briefs, setBriefs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeProjects, setActiveProjects] = useState(getTrackedProjects);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const fetchBriefs = async () => {
      try {
        const response = await api.get("/briefs");
        setBriefs(response.data?.data?.briefs || []);
      } catch (error) {
        console.error("Fetch dashboard briefs:", error);
        toast.error(error.response?.data?.message || "Unable to load briefs");
      } finally {
        setLoading(false);
      }
    };

    fetchBriefs();
  }, []);

  useEffect(() => {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

    const observeSections = () => {
      document.querySelectorAll("[data-dashboard-reveal]:not(.is-visible)").forEach((section) => {
        revealObserver.observe(section);
      });
    };

    observeSections();
    const mutationObserver = new MutationObserver(observeSections);
    mutationObserver.observe(document.querySelector("main") || document.body, { childList: true, subtree: true });

    return () => {
      mutationObserver.disconnect();
      revealObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const refreshProjects = () => setActiveProjects(getTrackedProjects());

    window.addEventListener("focus", refreshProjects);
    window.addEventListener("storage", refreshProjects);

    return () => {
      window.removeEventListener("focus", refreshProjects);
      window.removeEventListener("storage", refreshProjects);
    };
  }, []);

  const stats = useMemo(() => ({
    total: activeProjects.length,
    active: activeProjects.filter((p) => p.status !== "brief_generated").length,
    completed: activeProjects.filter((p) => p.status === "brief_generated").length,
    briefs: briefs.length,
  }), [activeProjects, briefs]);

  const pendingReviews = useMemo(
    () => briefs.filter((b) => (b.status || "").toLowerCase() === "under_review").length,
    [briefs]
  );

  const approvedBriefs = useMemo(
    () => briefs.filter((b) => (b.status || "").toLowerCase() === "approved").length,
    [briefs]
  );

  const completionRate = useMemo(() => {
    if (!activeProjects.length) return 0;
    return Math.round((stats.completed / stats.total) * 100);
  }, [activeProjects, stats]);

  const filterCounts = useMemo(() => {
    const counts = { all: activeProjects.length };

    FILTERS.forEach((filter) => {
      if (filter.value !== "all") {
        counts[filter.value] = activeProjects.filter(
          (project) => project.status === filter.value
        ).length;
      }
    });

    return counts;
  }, [activeProjects]);

  const filteredProjects = useMemo(() => {
    let result = [...activeProjects];
    const query = searchQuery.trim().toLowerCase();

    if (query) {
      result = result.filter((project) =>
        (project.title || "").toLowerCase().includes(query) ||
        (project.originalRequest || "").toLowerCase().includes(query)
      );
    }

    if (statusFilter !== "all") {
      result = result.filter((project) => project.status === statusFilter);
    }

    result.sort((a, b) => {
      if (sortOrder === "alphabetical") {
        return (a.title || "Untitled").localeCompare(b.title || "Untitled");
      }
      if (sortOrder === "oldest") return getProjectDate(a) - getProjectDate(b);
      return getProjectDate(b) - getProjectDate(a);
    });

    return result;
  }, [activeProjects, searchQuery, statusFilter, sortOrder]);

  const ongoingProjects = filteredProjects.filter(
    (project) => project.status !== "brief_generated"
  );

  const generatedProjects = filteredProjects.filter(
    (project) => project.status === "brief_generated"
  );

  const hasFilters = searchQuery.trim() !== "" || statusFilter !== "all";

  function clearFilters() {
    setSearchQuery("");
    setStatusFilter("all");
    setSortOrder("newest");
  }

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="min-h-screen bg-[#f8f7f3] text-[#292c26]">

      {/* Mobile header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[#eae8e1] bg-[#fbfaf7]/95 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:hidden">
        <Link to="/" className="text-xl font-extrabold tracking-tight">
          BriefReady<span className="text-[#71816b]">.</span>
        </Link>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="rounded-xl border border-[#e9e8e1] bg-white p-2.5 text-[#55594f] shadow-sm transition-colors hover:bg-[#f1f3ed]"
          aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileMenuOpen}
          aria-controls="dashboard-sidebar"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      <div className="flex min-h-0 lg:min-h-screen">

        {/* Sidebar */}
        <aside id="dashboard-sidebar" className={`fixed inset-y-0 left-0 z-50 flex w-[min(264px,85vw)] flex-col border-r border-[#eae8e1] bg-[#fbfaf7] text-[#34372f] shadow-[8px_0_30px_-28px_rgba(42,48,37,0.22)] transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}>
          <div className="flex h-[76px] items-center gap-3 border-b border-[#eeede7] px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e5e9df] bg-[#f1f4ed] text-[#71816b]">
              <Command size={22} />
            </div>
            <Link to="/" className="text-xl font-extrabold tracking-tight">
              BriefReady<span className="text-[#899783]">.</span>
            </Link>
          </div>

          <div className="px-4 pt-7">
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl border border-[#71816b] bg-[#71816b] px-4 py-3 text-sm font-semibold text-white shadow-[0_5px_14px_rgba(113,129,107,0.18)]"
            >
              <LayoutDashboard size={18} />
              Dashboard
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />
            </Link>

            <Link
              to="/new-brief"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-1.5 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#777970] transition-all duration-200 hover:translate-x-0.5 hover:bg-white hover:text-[#34372f]"
            >
              <Plus size={18} />
              Create New Brief
            </Link>

            <Link
              to="/review"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-1.5 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#777970] transition-all duration-200 hover:translate-x-0.5 hover:bg-white hover:text-[#34372f]"
            >
              <ClipboardList size={18} />
              Review Dashboard
              {pendingReviews > 0 && (
                <span className="ml-auto rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-inset ring-rose-100">
                  {pendingReviews}
                </span>
              )}
            </Link>
          </div>

          <div className="mx-5 mt-7 border-t border-[#eeede7]" />

          {/* Saved Briefs */}
          <div className="px-5 pt-7">
            <div className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-[#777970] transition-colors hover:bg-white">
              <span className="flex items-center gap-3">
                <FileText size={17} />
                Saved briefs
              </span>
              <span className="text-xs text-[#85867d]">{stats.briefs}</span>
            </div>
          </div>

          <div className="mt-auto p-5">
            <div className="mb-4 overflow-hidden rounded-2xl border border-[#e9e8e1] bg-white p-4 shadow-[0_4px_18px_-14px_rgba(42,48,37,0.18)]">
              <div className="mb-3 flex items-center gap-2 text-[#899783]">
                <Sparkles size={16} />
                <span className="text-xs font-bold">BRIEFREADY TIP</span>
              </div>
              <p className="text-xs leading-5 text-[#777970]">
                Clear requirements make better projects. Keep your briefs organized and up to date.
              </p>
            </div>

            <div className="flex items-center gap-3 border-t border-[#eeede7] pt-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#dfe5d9] bg-[#edf1e9] text-sm font-bold text-[#53634d]">
                {(user?.name || "U").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#34372f]">
                  {user?.name || "User"}
                </p>
                <p className="text-[11px] text-[#92938a]">Workspace member</p>
              </div>
              <button
                onClick={logout}
                title="Logout"
                className="rounded-lg p-2 text-[#92938a] transition hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut size={17} />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile overlay */}
        {mobileMenuOpen && (
          <button
            className="fixed inset-0 z-40 bg-[#292c26]/25 backdrop-blur-[2px] lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
          />
        )}

        {/* Main content */}
        <main className="min-w-0 flex-1">

          {/* Top bar */}
          <div className="hidden items-center justify-between border-b border-[#eae8e1] bg-[#fbfaf7] px-8 py-4 lg:flex">
            <div>
              <p className="text-xs text-[#92938a]">Workspace / Dashboard</p>
              <p className="mt-1 text-sm font-semibold text-[#55594f]">
                Your project overview
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 rounded-xl bg-[#f7f7f3] px-3 py-2 text-xs font-medium text-[#85867d]">
                <CalendarDays size={15} />
                {today}
              </div>
              <div className="h-8 w-px bg-[#e9e8e1]" />
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#edf1e9] text-sm font-bold text-[#71816b]">
                  {(user?.name || "U").charAt(0).toUpperCase()}
                </div>
                <span className="max-w-36 truncate text-sm font-semibold text-[#55594f]">
                  {user?.name || "Welcome"}
                </span>
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 sm:py-7 md:px-8 lg:px-10 lg:py-9">

            {/* Welcome hero */}
            <section data-dashboard-reveal className="relative mb-9 overflow-hidden rounded-[28px] border border-[#e8e6de] bg-white px-6 py-8 shadow-sm sm:px-9 sm:py-9">
              <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[42px] border-[#f2f4ef]" />
              <div className="pointer-events-none absolute -bottom-28 right-24 h-56 w-56 rounded-full bg-[#edf1e9] blur-3xl" />

              <div className="relative flex flex-col justify-between gap-8 md:flex-row md:items-center">
                <div className="max-w-2xl">
                  <div className="welcome-item welcome-badge mb-5 inline-flex items-center gap-2 rounded-full border border-[#e5e9df] bg-[#f6f7f3] px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] text-[#71816b]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#899783]" />
                    YOUR WORKSPACE
                  </div>

                  <p className="welcome-item welcome-date mb-2 text-sm font-medium text-[#85867d]">{today}</p>
                  <h1 className="font-['Manrope'] text-3xl font-bold tracking-tight text-[#242622] sm:text-[2.65rem]">
                    Welcome back, <span className="welcome-name">{user?.name?.split(" ")[0] || "there"}</span>.
                  </h1>
                  <p className="welcome-item welcome-copy mt-3 max-w-lg text-sm leading-6 text-[#777970] sm:text-base">
                    Your workspace is ready. Pick up where you left off or bring a new idea to life.
                  </p>

                  <div className="welcome-item welcome-actions mt-7 flex flex-wrap items-center gap-3">
                    <Link
                      to="/new-brief"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#71816b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#65775f] hover:shadow-md active:translate-y-0"
                    >
                      <Plus size={17} />
                      Create new brief
                      <ArrowUpRight size={15} />
                    </Link>

                    <Link
                      to="/review"
                      className="inline-flex items-center gap-2 rounded-xl border border-[#e7e5de] bg-white px-5 py-3 text-sm font-semibold text-[#55594f] transition duration-200 hover:border-[#cbd4c4] hover:bg-[#f8f9f6]"
                    >
                      <ClipboardList size={17} />
                      Review workspace
                    </Link>
                  </div>
                </div>

                <div className="welcome-progress w-full max-w-[230px] shrink-0 rounded-2xl border border-[#e9e8e1] bg-[#fafaf8] p-5 md:mr-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#777970]">Workspace progress</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf1e9] text-[#71816b]">
                      <TrendingUp size={16} />
                    </div>
                  </div>
                  <p className="mt-4 font-['Manrope'] text-4xl font-bold tracking-tight text-[#242622]">{completionRate}%</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#e9e9e3]">
                    <div
                      className="h-full rounded-full bg-[#899783] transition-all duration-1000"
                      style={{ width: `${completionRate}%` }}
                    />
                  </div>
                  <p className="mt-3 text-[11px] leading-5 text-[#85867d]">
                    Of your tracked projects have reached a finished brief.
                  </p>
                </div>
              </div>
            </section>

            {/* Stats */}
            <section data-dashboard-reveal className="mb-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Projects"
                value={stats.total}
                description="All tracked projects"
                icon={<FolderOpen size={21} />}
                iconStyle="bg-[#edf1e9] text-[#71816b]"
              />
              <StatCard
                title="Active Projects"
                value={stats.active}
                description="Projects still in progress"
                icon={<Clock3 size={21} />}
                iconStyle="bg-[#f7f1e5] text-[#967644]"
              />
              <StatCard
                title="Completed Projects"
                value={stats.completed}
                description="Final briefs generated"
                icon={<TrendingUp size={21} />}
                iconStyle="bg-[#edf3e9] text-[#657d5c]"
              />
              <StatCard
                title="Saved Briefs"
                value={stats.briefs}
                description="Documents in your workspace"
                icon={<FileText size={21} />}
                iconStyle="bg-[#edf1e9] text-[#71816b]"
              />
            </section>

            {/* Analytics */}
            <SectionHeading
              icon={<BarChart3 size={19} />}
              title="Workspace insights"
              subtitle="Understand how your projects are progressing."
            />

            <ProjectAnalytics
              projects={activeProjects}
              completionRate={completionRate}
            />

            {/* Review statistics */}
            <section data-dashboard-reveal className="mb-10 grid gap-4 sm:grid-cols-2">
              <Link
                to="/review"
                className="group flex items-center justify-between rounded-2xl border border-[#e9e8e1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#e7d8b7] hover:shadow-lg"
              >
                <div>
                  <p className="text-sm font-medium text-[#85867d]">Pending Reviews</p>
                  <p className="mt-2 text-3xl font-bold text-[#292c26]">{pendingReviews}</p>
                  <p className="mt-1 text-xs text-[#92938a]">Briefs awaiting approval</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#967644]">
                    Open review dashboard <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f7f1e5] text-[#967644]">
                  <Clock3 size={23} />
                </div>
              </Link>

              <Link
                to="/review"
                className="group flex items-center justify-between rounded-2xl border border-[#e9e8e1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#cbd8c5] hover:shadow-lg"
              >
                <div>
                  <p className="text-sm font-medium text-[#85867d]">Approved Briefs</p>
                  <p className="mt-2 text-3xl font-bold text-[#292c26]">{approvedBriefs}</p>
                  <p className="mt-1 text-xs text-[#92938a]">Successfully approved</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#657d5c]">
                    View approvals <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf3e9] text-[#657d5c]">
                  <ShieldCheck size={23} />
                </div>
              </Link>
            </section>

            {/* Recent Activity */}
            <RecentActivity briefs={briefs} />

            {/* Project filters */}
            <section data-dashboard-reveal className="mb-10">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-[#899783]">
                    <SlidersHorizontal size={15} />
                    <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Workspace</span>
                  </div>
                  <h2 className="text-xl font-semibold tracking-tight text-[#292c26]">Manage your projects</h2>
                  <p className="mt-1 text-[13px] text-[#92938a]">Find a project, filter by progress, and pick up where you left off.</p>
                </div>
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#e9e8e1] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#777970]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#899783]" />
                  {filteredProjects.length} {filteredProjects.length === 1 ? "result" : "results"}
                </span>
              </div>

              <div className="rounded-2xl border border-[#e9e8e1] bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="relative min-w-0 flex-1">
                    <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a0a197]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Search by project name or description..."
                      aria-label="Search projects"
                      className="w-full rounded-xl border border-[#eeede7] bg-[#fafaf8] py-3 pl-11 pr-11 text-[13px] text-[#454940] outline-none transition-all placeholder:text-[#a0a197] focus:border-[#aebba5] focus:bg-white focus:ring-4 focus:ring-[#edf1e9]"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear search"
                        className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#a0a197] transition-colors hover:bg-[#f1f3ed] hover:text-[#55594f]"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[#f0efe9] pt-3 lg:border-0 lg:pt-0">
                    <label htmlFor="project-sort" className="shrink-0 text-[11px] font-medium text-[#92938a]">
                      Sort projects
                    </label>
                    <select
                      id="project-sort"
                      value={sortOrder}
                      onChange={(event) => setSortOrder(event.target.value)}
                      className="min-w-0 rounded-lg border border-[#eeede7] bg-[#fafaf8] px-3 py-2.5 text-xs font-medium text-[#55594f] outline-none transition focus:border-[#aebba5] focus:ring-2 focus:ring-[#edf1e9]"
                    >
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="alphabetical">Alphabetical</option>
                    </select>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#f0efe9] pt-4">
                  <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#a0a197]">Status</span>
                  {FILTERS.map((filter) => {
                    const selected = statusFilter === filter.value;
                    return (
                      <button
                        key={filter.value}
                        onClick={() => setStatusFilter(filter.value)}
                        aria-pressed={selected}
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-semibold transition-all duration-200 active:scale-[0.98] ${
                          selected
                            ? "border-[#71816b] bg-[#71816b] text-white shadow-sm shadow-[#71816b]/15"
                            : "border-[#eeede7] bg-white text-[#777970] hover:border-[#cbd4c4] hover:bg-[#f8f9f6] hover:text-[#53634d]"
                        }`}
                      >
                        {filter.label}
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                          selected ? "bg-white/15 text-white" : "bg-[#f3f3ef] text-[#92938a]"
                        }`}>
                          {filterCounts[filter.value] ?? 0}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0efe9] pt-3">
                  <p className="text-[11px] text-[#92938a]">
                    Showing <strong className="font-semibold text-[#55594f]">{filteredProjects.length}</strong> of {activeProjects.length} projects
                  </p>
                  {hasFilters && (
                    <button
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[#71816b] transition-colors hover:bg-[#f1f3ed] hover:text-[#53634d]"
                    >
                      <RotateCcw size={12} />
                      Clear filters
                    </button>
                  )}
                </div>
              </div>
            </section>
            {/* Active Projects */}
            <section data-dashboard-reveal className="mb-12">
              <SectionHeading
                icon={<Clock3 size={19} />}
                title="Active projects"
                subtitle="Pick up where you left off."
                action={
                  <span className="rounded-full bg-[#edf1e9] px-3 py-1.5 text-xs font-bold text-[#71816b]">
                    {ongoingProjects.length} projects
                  </span>
                }
              />

              {ongoingProjects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#dedfd6] bg-white px-6 py-12 text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edf1e9] text-[#71816b]">
                    <ClipboardList size={27} />
                  </div>
                  <h3 className="font-bold text-[#34372f]">
                    {hasFilters ? "No matching active projects" : "No active projects yet"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-[#85867d]">
                    {hasFilters
                      ? "Try another search term or change your status filter."
                      : "Start by analyzing your first project idea."}
                  </p>
                  {hasFilters ? (
                    <button
                      onClick={clearFilters}
                      className="mt-5 rounded-xl bg-[#71816b] px-4 py-2.5 text-sm font-semibold text-[#34372f] hover:bg-[#65775f]"
                    >
                      Clear filters
                    </button>
                  ) : (
                    <Link
                      to="/new-brief"
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#71816b] px-4 py-2.5 text-sm font-semibold text-[#34372f] hover:bg-[#65775f]"
                    >
                      <Plus size={16} />
                      Create your first project
                    </Link>
                  )}
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {ongoingProjects.map((project) => (
                    <ProjectCard key={project.analysisId} project={project} />
                  ))}
                </div>
              )}
            </section>

            {/* Completed Projects */}
            {generatedProjects.length > 0 && (
              <section data-dashboard-reveal className="mb-12">
                <SectionHeading
                  icon={<CheckCircle2 size={19} />}
                  title="Completed projects"
                  subtitle="Your final project briefs are ready."
                  action={
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-[#657d5c]">
                      {generatedProjects.length} completed
                    </span>
                  }
                />
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {generatedProjects.map((project) => (
                    <ProjectCard key={project.analysisId} project={project} />
                  ))}
                </div>
              </section>
            )}

            {/* Recent Briefs */}
            <section data-dashboard-reveal className="mb-10">
              <SectionHeading
                icon={<FileText size={19} />}
                title="Recent briefs"
                subtitle="Access your generated project documents."
                action={
                  <span className="rounded-lg border border-[#e9e8e1] bg-white px-3 py-1.5 text-xs font-semibold text-[#777970]">
                    {briefs.length} total
                  </span>
                }
              />

              {loading ? (
                <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#e9e8e1] bg-white py-12 text-sm text-[#85867d]">
                  <LoaderCircle className="animate-spin text-[#71816b]" size={20} />
                  Loading your briefs...
                </div>
              ) : briefs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#dedfd6] bg-white px-6 py-12 text-center">
                  <FileText size={32} className="mx-auto mb-4 text-[#777970]" />
                  <h3 className="font-bold text-[#34372f]">No briefs yet</h3>
                  <p className="mt-2 text-sm text-[#85867d]">
                    Your generated project documents will appear here.
                  </p>
                  <Link
                    to="/new-brief"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#71816b] hover:text-[#53634d]"
                  >
                    Create your first brief <ArrowUpRight size={16} />
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {briefs.map((brief) => (
                    <Link
                      to={`/brief/${brief._id}`}
                      key={brief._id}
                      className="group block rounded-2xl outline-none focus:ring-2 focus:ring-[#899783] focus:ring-offset-2"
                    >
                      <article className="relative h-full overflow-hidden rounded-2xl border border-[#e9e8e1] bg-white p-5 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-[#cbd4c4] group-hover:shadow-[0_16px_38px_-20px_rgba(57,68,49,0.28)] sm:p-6">
                        <div className="mb-6 flex items-start justify-between gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e8ece3] bg-[#f3f5f0] text-[#71816b] transition-all duration-300 group-hover:scale-105 group-hover:bg-[#eaf0e5]">
                            <FileText size={20} strokeWidth={1.7} />
                          </div>
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold capitalize ring-1 ring-inset ${
                            brief.status === "approved"
                              ? "bg-emerald-50 text-[#657d5c] ring-emerald-200"
                              : brief.status === "under_review"
                                ? "bg-amber-50 text-[#967644] ring-amber-200"
                                : "bg-[#f5f5f1] text-[#777970] ring-[#e9e8e1]"
                          }`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              brief.status === "approved" ? "bg-emerald-500" : brief.status === "under_review" ? "bg-amber-500" : "bg-[#a0a197]"
                            }`} />
                            {brief.status?.replaceAll("_", " ") || "Draft"}
                          </span>
                        </div>

                        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a0a197]">Project document</p>
                        <h3 className="line-clamp-1 text-[15px] font-semibold tracking-tight text-[#292c26] transition-colors group-hover:text-[#65775f]">
                          {brief.title || "Untitled Brief"}
                        </h3>

                        <p className="mt-2 line-clamp-3 min-h-[66px] text-[13px] leading-[1.7] text-[#85867d]">
                          {brief.summary || "No summary available."}
                        </p>

                        <div className="mt-6 flex items-center justify-between border-t border-[#f0efe9] pt-4">
                          <span className="text-[12px] font-semibold text-[#71816b]">Open project brief</span>
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3f5f0] text-[#71816b] transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-[#71816b] group-hover:text-white">
                            <ArrowUpRight size={15} />
                          </span>
                        </div>
                      </article>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Footer */}
            <footer className="flex flex-col items-center justify-between gap-3 border-t border-[#e9e8e1] py-6 text-xs text-[#92938a] sm:flex-row">
              <p>© {new Date().getFullYear()} BriefReady. All rights reserved.</p>
              <p className="flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#899783]" />
                Turn vague ideas into clear project briefs.
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
