
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  FileText,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  LoaderCircle,
  ClipboardList,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

const PROJECTS_KEY = "briefready_active_projects";

function saveProject(project) {
  try {
    const projects = JSON.parse(
      localStorage.getItem(PROJECTS_KEY) || "[]"
    );

    const updatedProjects = [
      project,
      ...projects.filter(
        (item) => item.analysisId !== project.analysisId
      ),
    ];

    localStorage.setItem(
      PROJECTS_KEY,
      JSON.stringify(updatedProjects)
    );
  } catch (error) {
    console.error("Project tracking error:", error);
    toast.error("Unable to save project tracking information.");
  }
}

function updateProjectStatus(analysisId, status) {
  try {
    const projects = JSON.parse(
      localStorage.getItem(PROJECTS_KEY) || "[]"
    );

    const updatedProjects = projects.map((project) =>
      project.analysisId === analysisId
        ? { ...project, status }
        : project
    );

    localStorage.setItem(
      PROJECTS_KEY,
      JSON.stringify(updatedProjects)
    );
  } catch (error) {
    console.error("Project status update error:", error);
  }
}

function NewBrief() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const resumeAnalysisId = searchParams.get("analysisId");

  const [projectRequest, setProjectRequest] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingSavedAnalysis, setLoadingSavedAnalysis] = useState(false);
  const [analysisStage, setAnalysisStage] = useState(0);

  const analysisStages = [
    { title: "Understanding your idea", detail: "Reading your project description and identifying its main goal." },
    { title: "Extracting requirements", detail: "Organizing the features, needs and expected outcomes." },
    { title: "Checking for missing details", detail: "Looking for unclear points and questions that may need your input." },
    { title: "Preparing your project brief", detail: "Bringing the findings together into a clear project overview." },
  ];

  useEffect(() => {
    if (!loading) {
      setAnalysisStage(0);
      return;
    }

    const stageTimer = setInterval(() => {
      setAnalysisStage((current) => (current + 1) % analysisStages.length);
    }, 2200);

    return () => clearInterval(stageTimer);
  }, [loading]);

  const [analysis, setAnalysis] = useState(null);
  const [analysisId, setAnalysisId] = useState(null);

  const [approving, setApproving] = useState(false);
  const [approved, setApproved] = useState(false);

  // Restore a previously saved analysis.
  useEffect(() => {
    if (!resumeAnalysisId) return;

    const loadSavedAnalysis = async () => {
      try {
        setLoadingSavedAnalysis(true);

        const response = await api.get(
          `/ai/analyses/${resumeAnalysisId}`
        );

        const result = response.data.data;

        // Support both wrapped and direct analysis responses.
        const savedAnalysis = result.analysis || result;

        if (!savedAnalysis.summary) {
          throw new Error("Saved analysis data is incomplete.");
        }

        setAnalysis(savedAnalysis);
        setAnalysisId(savedAnalysis._id || resumeAnalysisId);
        setProjectRequest(savedAnalysis.originalRequest || "");

        // If it was already approved, don't approve it again.
        const isAlreadyApproved =
          savedAnalysis.status !== "pending_review";

        setApproved(isAlreadyApproved);

        if (isAlreadyApproved) {
          updateProjectStatus(resumeAnalysisId, "in_progress");
        }

        toast.success("Saved analysis loaded successfully!");
      } catch (error) {
        console.error("Saved analysis loading error:", error);

        toast.error(
          error.response?.data?.message ||
            error.message ||
            "Unable to load saved analysis."
        );
      } finally {
        setLoadingSavedAnalysis(false);
      }
    };

    loadSavedAnalysis();
  }, [resumeAnalysisId]);

  // Analyze a new project.
  const handleAnalyze = async (e) => {
    e.preventDefault();

    if (projectRequest.trim().length < 10) {
      toast.error("Please enter at least 10 characters.");
      return;
    }

    try {
      setLoading(true);
      setAnalysis(null);
      setAnalysisId(null);
      setApproved(false);

      const response = await api.post("/ai/analyze", {
        originalRequest: projectRequest.trim(),
      });

      const result = response.data.data;

      setAnalysis(result.analysis);
      setAnalysisId(result.analysisId);

      saveProject({
        analysisId: result.analysisId,
        title:
          result.analysis.summary?.slice(0, 70) ||
          "Untitled Project",
        originalRequest: projectRequest.trim(),
        status: "pending_review",
        createdAt: new Date().toISOString(),
      });

      toast.success("Your project has been analyzed!");
    } catch (error) {
      console.error("Analysis error:", error);

      toast.error(
        error.response?.data?.message ||
          "Unable to analyze your project. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Approve analysis and navigate to completion page.
  const handleApprove = async () => {
    if (!analysisId) {
      toast.error("Analysis ID is missing.");
      return;
    }

    try {
      setApproving(true);

      await api.post(`/ai/analyses/${analysisId}/approve`);

      updateProjectStatus(analysisId, "in_progress");

      setApproved(true);

      toast.success("Project analysis approved successfully!");

      navigate(`/completion/${analysisId}`);
    } catch (error) {
      console.error("Approval error:", error);

      toast.error(
        error.response?.data?.message ||
          "Unable to approve analysis."
      );
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F3] text-[#242622]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#EAE8E1] bg-[#F8F7F3]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center px-4 py-3 sm:px-6 sm:py-4">
          <Link
            to="/dashboard"
            className="mr-4 rounded-lg p-2 transition hover:bg-[#F3F2ED]"
          >
            <ArrowLeft size={20} />
          </Link>

          <Link to="/" className="text-xl font-bold tracking-tight">
            BriefReady<span className="text-[#788873]">.</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-14">
        {/* Page Introduction */}
        <div className="mb-9 max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E1E7DE] bg-white/80 px-3 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-[#788873]">
            <Sparkles size={17} />
            AI PROJECT ANALYSIS
          </div>

          <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[#242622] sm:text-5xl">
            Let's understand your project.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-[#85857D] sm:text-lg">
            Describe your idea in your own words. Our AI will identify
            requirements, missing details, ambiguities and deliverables.
          </p>
        </div>

        {/* Saved Analysis Loading */}
        {loadingSavedAnalysis && (
          <div className="mb-6 rounded-xl border border-[#E1E7DE] bg-[#F1F4EE] p-6 text-center">
            <LoaderCircle
              size={28}
              className="mx-auto mb-3 animate-spin text-[#788873]"
            />

            <h3 className="text-base font-semibold tracking-tight text-[#30332D]">
              Restoring your saved analysis...
            </h3>

            <p className="mt-2 text-sm text-[#85857D]">
              Fetching your previously generated project results.
            </p>
          </div>
        )}

        {/* Project Description Form */}
        <form
          onSubmit={handleAnalyze}
          className="rounded-2xl border border-[#EAE8E1] bg-white p-4 shadow-[0_16px_50px_rgba(36,38,34,0.045)] sm:rounded-3xl sm:p-9"
        >
          <div className="overflow-hidden rounded-[1.75rem] border border-[#E7EAE5] bg-[#FBFCFA] shadow-[0_8px_30px_rgba(36,38,34,0.035)] transition duration-300 focus-within:border-[#C8D2C2] focus-within:shadow-[0_12px_36px_rgba(111,132,103,0.09)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0EC] px-5 py-4 sm:px-6">
              <label htmlFor="project-request" className="flex items-center gap-2.5 text-sm font-semibold text-[#34372F]">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EDF2E9] text-[#788873]">
                  <Sparkles size={16} />
                </span>
                Your project prompt
              </label>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7ECE3] bg-white px-3 py-1.5 text-[11px] font-medium tracking-wide text-[#788873]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#91A48A]" />
                AI-assisted analysis
              </span>
            </div>

            <textarea
              id="project-request"
              value={projectRequest}
              onChange={(e) => setProjectRequest(e.target.value)}
              placeholder="Tell us what you want to build, who it is for, what it should do, and any ideas or constraints you already have..."
              rows={9}
              maxLength={10000}
              disabled={loading || loadingSavedAnalysis}
              className="min-h-[200px] w-full resize-y border-0 bg-transparent px-4 py-4 text-[15px] leading-7 sm:min-h-[230px] sm:px-6 sm:py-6 sm:leading-8 text-[#242622] outline-none placeholder:text-[#A0A49B] focus:ring-0 disabled:opacity-60 sm:px-6 sm:py-6"
            />

            <div className="flex flex-col gap-2 border-t border-[#EEF0EC] px-5 py-3.5 text-xs text-[#92958C] sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <span className="flex items-center gap-2">
                <HelpCircle size={14} className="text-[#9AA392]" />
                More detail helps us create a clearer project brief.
              </span>
              <span className="self-end tabular-nums sm:self-auto">
                <span className={projectRequest.length > 9500 ? "font-semibold text-[#A66F68]" : "text-[#666D61]"}>{projectRequest.length.toLocaleString()}</span>
                <span> / 10,000 characters</span>
              </span>
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#74786E]">Need a starting point?</span>
              <span className="text-xs text-[#A0A197]">Try an example</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                {
                  label: "E-commerce website",
                  prompt: "I want to build an e-commerce website where customers can browse and search products, view product details, add items to a cart, make secure payments, and track their orders. An admin should be able to manage products, inventory, customers, and orders. The website should work well on mobile and desktop."
                },
                {
                  label: "Portfolio website",
                  prompt: "I want to create a personal portfolio website to showcase my work, skills, and experience. Visitors should be able to browse my projects, read about me, download my resume, and contact me through a form. I want a clean, modern design that works smoothly on mobile and desktop."
                },
                {
                  label: "Appointment booking app",
                  prompt: "I want to build an appointment booking application where customers can view available services, check time slots, book or cancel appointments, and receive booking confirmations. Staff should be able to manage their availability and appointments. The system should prevent double bookings and be easy to use on mobile."
                }
              ].map((example) => (
                <button
                  key={example.label}
                  type="button"
                  disabled={loading || loadingSavedAnalysis}
                  onClick={() => setProjectRequest(example.prompt)}
                  className="min-h-10 rounded-full border border-[#E6EAE2] bg-white px-3.5 py-2 text-xs font-medium text-[#687260] transition duration-200 hover:-translate-y-0.5 hover:border-[#C9D4C3] hover:bg-[#F3F6F0] hover:text-[#53634D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  + {example.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#999990]">
              Minimum 10 characters required.
            </p>

            <button
              type="submit"
              disabled={
                loading ||
                loadingSavedAnalysis ||
                projectRequest.trim().length < 10
              }
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#899783] px-6 py-3.5 text-sm sm:w-auto font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#74836F] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Analyzing project...
                </>
              ) : (
                <>
                  <Sparkles size={17} />
                  Analyze Project
                </>
              )}
            </button>
          </div>
        </form>

        {/* Analysis Loading */}
        {loading && (
          <div className="mt-8 overflow-hidden rounded-3xl border border-[#E5EAE1] bg-white p-6 shadow-[0_12px_36px_rgba(36,38,34,0.04)] sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F0F4ED] text-[#788873]">
                <span className="absolute inset-0 animate-ping rounded-2xl border border-[#DCE6D7] opacity-50" />
                <Sparkles size={27} className="animate-pulse" />
              </div>

              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#899783]">
                BRIEFREADY AI
              </p>

              <h3 className="mt-2 text-xl font-semibold tracking-tight text-[#30332D]">
                {analysisStages[analysisStage].title}
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-[#85857D]">
                {analysisStages[analysisStage].detail}
              </p>

              <div className="mt-7 flex w-full max-w-sm items-center gap-2">
                {analysisStages.map((stage, index) => (
                  <div
                    key={stage.title}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${index <= analysisStage ? "bg-[#899783]" : "bg-[#E9EDE6]"}`}
                  />
                ))}
              </div>

              <div className="mt-3 flex w-full max-w-sm justify-between text-[10px] font-medium tracking-wide text-[#A0A398]">
                <span>ANALYZING REQUEST</span>
                <span className="inline-flex items-center gap-1.5">
                  <LoaderCircle size={12} className="animate-spin" />
                  PLEASE WAIT
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Analysis Results */}
        {analysis && (
          <section className="mt-12 space-y-5 sm:mt-16 sm:space-y-6">
            {/* Analysis Heading */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8E9E2] pb-5">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-[#899783]">
                  {resumeAnalysisId
                    ? "SAVED ANALYSIS RESTORED"
                    : "ANALYSIS COMPLETE"}
                </p>

                <h2 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-[#292C26] sm:text-4xl">
                  Project analysis
                </h2>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E9DE] bg-[#F3F6F0] px-3.5 py-2 text-xs font-semibold text-[#657B60]">
                <CheckCircle2 className="mr-1 inline" size={14} />
                Generated
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Requirements", value: analysis.requirements?.length || 0 },
                { label: "Confirmed", value: analysis.requirements?.filter((item) => item.status === "confirmed").length || 0 },
                { label: "Open questions", value: analysis.clarificationQuestions?.length || 0 },
                { label: "Deliverables", value: analysis.deliverables?.length || 0 },
              ].map((metric) => (
                <div key={metric.label} className="rounded-2xl border border-[#EAECE6] bg-white px-4 py-4">
                  <p className="text-2xl font-semibold tracking-tight text-[#34382F]">{metric.value}</p>
                  <p className="mt-1 text-xs font-medium text-[#898D82]">{metric.label}</p>
                </div>
              ))}
            </div>

            {/* Project Summary */}
            <div className="rounded-2xl border border-[#EAE8E1] bg-white p-4 shadow-[0_8px_28px_rgba(36,38,34,0.025)] sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <FileText className="text-[#788873]" size={20} />
                <h3 className="text-base font-semibold tracking-tight text-[#30332D]">Project summary</h3>
              </div>

              <p className="text-sm leading-7 text-[#66675F]">
                {analysis.summary}
              </p>
            </div>

            {/* Requirements */}
            <div className="rounded-2xl border border-[#EAE8E1] bg-white p-6 shadow-[0_8px_28px_rgba(36,38,34,0.025)] sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <ClipboardList className="text-[#788873]" size={20} />
                <h3 className="text-base font-semibold tracking-tight text-[#30332D]">
                  Identified requirements
                </h3>
              </div>

              {analysis.requirements?.length ? (
                <div className="space-y-4">
                  {analysis.requirements.map((item, index) => (
                    <div
                      key={index}
                      className={`rounded-xl border p-4 transition-colors sm:p-5 ${
                        item.status === "missing"
                          ? "border-[#EAD8D4] bg-[#FDF8F6]"
                          : item.status === "unclear"
                          ? "border-[#EDE4CF] bg-[#FCFAF4]"
                          : "border-[#F0EEE8] bg-[#FDFDFC] hover:bg-[#FAFBF8]"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm font-medium">
                          {item.text}
                        </p>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs capitalize ${
                            item.status === "confirmed"
                              ? "bg-[#EAF1E7] text-[#5F7659]"
                              : item.status === "missing"
                              ? "bg-[#F5E7E3] text-[#A66F68]"
                              : "bg-[#F4EEDC] text-[#927B4D]"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      {item.reason && (
                        <p className="mt-2 text-xs leading-6 text-[#85857D]">
                          {item.reason}
                        </p>
                      )}

                      {item.impact && (
                        <p className="mt-1 text-xs text-[#85857D]">
                          <span className="font-medium">Impact:</span>{" "}
                          {item.impact}
                        </p>
                      )}

                      {item.evidence && (
                        <p className="mt-1 text-xs text-[#85857D]">
                          <span className="font-medium">Evidence:</span>{" "}
                          {item.evidence}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#85857D]">
                  No requirements returned.
                </p>
              )}
            </div>

            {/* Ambiguities */}
            <div className="rounded-2xl border border-[#EAE8E1] bg-white p-6 shadow-[0_8px_28px_rgba(36,38,34,0.025)] sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <AlertCircle className="text-[#A18A5E]" size={20} />
                <h3 className="text-base font-semibold tracking-tight text-[#30332D]">
                  Ambiguities to resolve
                </h3>
              </div>

              {analysis.ambiguities?.length ? (
                <ul className="space-y-3">
                  {analysis.ambiguities.map((item, index) => (
                    <li
                      key={index}
                      className="rounded-xl border border-[#EDE4CF] bg-[#FCFAF4] p-4 text-sm text-[#5F5C50] shadow-[inset_3px_0_0_#C5AE7B] sm:p-5"
                    >
                      <p>
                        {typeof item === "string" ? item : item.text}
                      </p>

                      {typeof item === "object" && item.reason && (
                        <p className="mt-2 text-xs text-[#85857D]">
                          {item.reason}
                        </p>
                      )}

                      {typeof item === "object" && item.impact && (
                        <p className="mt-1 text-xs text-[#85857D]">
                          Impact: {item.impact}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#85857D]">
                  No major ambiguities identified.
                </p>
              )}
            </div>

            {/* Deliverables */}
            <div className="rounded-2xl border border-[#EAE8E1] bg-white p-6 shadow-[0_8px_28px_rgba(36,38,34,0.025)] sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <CheckCircle2 className="text-[#748A6E]" size={20} />
                <h3 className="text-base font-semibold tracking-tight text-[#30332D]">
                  Expected deliverables
                </h3>
              </div>

              {analysis.deliverables?.length ? (
                <ul className="space-y-3">
                  {analysis.deliverables.map((item, index) => (
                    <li
                      key={index}
                      className="flex gap-3 rounded-xl border border-[#EEF0EA] bg-[#FBFCFA] p-4 text-sm leading-6 text-[#66675F]"
                    >
                      <CheckCircle2
                        size={17}
                        className="mt-0.5 shrink-0 text-[#748A6E]"
                      />
                      {typeof item === "string" ? item : item.text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#85857D]">
                  No deliverables returned.
                </p>
              )}
            </div>

            {/* Clarification Questions */}
            <div className="rounded-2xl border border-[#EAE8E1] bg-white p-6 shadow-[0_8px_28px_rgba(36,38,34,0.025)] sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <HelpCircle className="text-[#788873]" size={20} />

                <h3 className="text-base font-semibold tracking-tight text-[#30332D]">
                  Clarification questions
                </h3>
              </div>

              {analysis.clarificationQuestions?.length ? (
                <div className="space-y-3">
                  {analysis.clarificationQuestions.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-[#EEF0EA] bg-[#FBFCFA] p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">
                          {item.question}
                        </p>

                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                          item.priority?.toLowerCase() === "high"
                            ? "bg-[#F5E7E3] text-[#A66F68]"
                            : item.priority?.toLowerCase() === "medium"
                            ? "bg-[#F4EEDC] text-[#927B4D]"
                            : "bg-[#EEF3EC] text-[#657B60]"
                        }`}>
                          {item.priority} priority
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#85857D]">
                  No clarification questions returned.
                </p>
              )}
            </div>

            {/* Saved Analysis Information */}
            <div className="flex flex-col gap-3 rounded-2xl border border-[#DCE4D8] bg-[#F1F4EE] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#687A63] shadow-sm">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#566650]">
                    Your analysis is safely saved
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#788873]">
                    You can return to these findings later.
                  </p>
                  <p className="mt-2 break-all font-mono text-[10px] text-[#929C8B]">
                    ID: {analysisId}
                  </p>
                </div>
              </div>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#DCE6D7] bg-white/80 px-3 py-1.5 text-[11px] font-medium text-[#687A63]">
                <CheckCircle2 size={13} />
                Saved
              </span>
            </div>

            {/* Approval Section */}
            <div className="relative overflow-hidden rounded-3xl border border-[#E3E8DF] bg-white p-6 shadow-[0_14px_45px_rgba(36,38,34,0.045)] sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#F0F4ED] blur-3xl" />
              <div className="relative flex flex-col gap-6">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EFF4EB] text-[#748A6E]">
                    {approved ? <CheckCircle2 size={21} /> : <ShieldCheck size={21} />}
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.16em] text-[#899783]">
                      {approved ? "APPROVAL COMPLETE" : "YOUR NEXT STEP"}
                    </p>
                    <h3 className="mt-1 text-xl font-semibold tracking-tight text-[#30332D] sm:text-2xl">
                      {approved ? "You're ready for the next stage." : "Does this brief reflect your idea?"}
                    </h3>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#85857D]">
                      {approved
                        ? "Your analysis is approved. Continue by answering the remaining clarification questions."
                        : "Take a moment to review the requirements, gaps and deliverables. Once you approve, you'll move on to complete any missing project details."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-[#EEF0EA] pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-md text-xs leading-5 text-[#92958C]">
                    {approved
                      ? "Your approved analysis is ready. Your original project request and findings remain saved."
                      : "Approval confirms that the analysis is a good starting point. You can still provide additional details in the next step."}
                  </p>

                  {approved ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/completion/${analysisId}`)}
                      className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#899783] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#74836F] hover:shadow-md"
                    >
                      Continue to clarification
                      <ArrowLeft size={17} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleApprove}
                      disabled={approving}
                      className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#899783] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#74836F] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {approving ? (
                        <>
                          <LoaderCircle size={17} className="animate-spin" />
                          Approving analysis...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={17} />
                          Approve and continue
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default NewBrief;
