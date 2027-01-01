
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Search,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  RefreshCw,
  Eye,
  ShieldCheck,
  Inbox,
  Circle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

const formatDateTime = (date) => {
  if (!date) return "Date not recorded";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// Real activity timeline using MongoDB activity data
function WorkflowTimeline({ brief }) {
  const status = (brief.status || "draft").toLowerCase();

  const activity = Array.isArray(brief.activity)
    ? brief.activity
    : [];

  const findEvent = (action) =>
    activity.find((event) => event.action === action);

  const createdEvent = findEvent("brief_created");
  const submittedEvent = findEvent("submitted_for_review");
  const approvedEvent = findEvent("approved");

  const stages = [
    {
      label: "Draft Created",
      description: "Brief prepared",
      complete: true,
      current: status === "draft",
      date: createdEvent?.performedAt || brief.createdAt,
      performedBy: createdEvent?.performedBy,
    },
    {
      label: "Under Review",
      description: "Awaiting approval",
      complete:
        status === "under_review" ||
        status === "approved" ||
        Boolean(submittedEvent || brief.submittedAt),
      current: status === "under_review",
      date:
        submittedEvent?.performedAt ||
        brief.submittedAt ||
        null,
      performedBy: submittedEvent?.performedBy,
    },
    {
      label: "Approved",
      description: "Review completed",
      complete:
        status === "approved" ||
        Boolean(approvedEvent || brief.approvedAt),
      current: status === "approved",
      date:
        approvedEvent?.performedAt ||
        brief.approvedAt ||
        null,
      performedBy: approvedEvent?.performedBy,
    },
  ];

  return (
    <div className="mt-6 rounded-xl border border-[#EEECE5] bg-[#F7F7F2] p-4">
      <div className="mb-5 flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#85857D]">
          Activity History
        </p>

        <span className="text-xs font-semibold text-[#788873]">
          {status === "approved"
            ? "Completed"
            : status === "under_review"
              ? "In progress"
              : "Draft"}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {stages.map((stage, index) => (
          <div key={stage.label} className="min-w-0">
            <div className="flex items-center">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                  stage.complete
                    ? "border-[#899783] bg-[#899783] text-white"
                    : "border-[#E1DED5] bg-white text-[#A2A397]"
                } ${
                  stage.current ? "ring-4 ring-[#E8EDE4]" : ""
                }`}
              >
                {stage.complete ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <Circle size={15} />
                )}
              </div>

              {index !== stages.length - 1 && (
                <div
                  className={`h-0.5 flex-1 ${
                    stage.complete && stages[index + 1].complete
                      ? "bg-[#F0F4ED]0"
                      : "bg-gray-200"
                  }`}
                />
              )}
            </div>

            <p
              className={`mt-3 text-xs font-semibold ${
                stage.complete
                  ? "text-[#30332D]"
                  : "text-[#A2A397]"
              }`}
            >
              {stage.label}
            </p>

            <p className="mt-1 text-[10px] leading-4 text-[#A2A397]">
              {stage.description}
            </p>

            <p className="mt-2 text-[10px] leading-4 text-[#85857D]">
              {formatDateTime(stage.date)}
            </p>

            <p className="mt-1 text-[10px] leading-4 text-[#788873]">
              {stage.performedBy?.name
                ? `By ${stage.performedBy.name}`
                : "User unavailable"}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewDashboard() {
  const [briefs, setBriefs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [activeTab, setActiveTab] = useState("pending");
  const [search, setSearch] = useState("");

  const fetchBriefs = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await api.get("/briefs");
      const fetchedBriefs = response.data?.data?.briefs;

      setBriefs(
        Array.isArray(fetchedBriefs) ? fetchedBriefs : []
      );
    } catch (error) {
      console.error("Fetch review briefs error:", error);

      toast.error(
        error.response?.data?.message ||
          "Unable to load project briefs."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBriefs();
  }, [fetchBriefs]);

  const pendingBriefs = useMemo(
    () =>
      briefs.filter(
        (brief) =>
          (brief.status || "").toLowerCase() === "under_review"
      ),
    [briefs]
  );

  const approvedBriefs = useMemo(
    () =>
      briefs.filter(
        (brief) =>
          (brief.status || "").toLowerCase() === "approved"
      ),
    [briefs]
  );

  const visibleBriefs = useMemo(() => {
    const source =
      activeTab === "pending"
        ? pendingBriefs
        : approvedBriefs;

    const query = search.trim().toLowerCase();

    if (!query) return source;

    return source.filter((brief) =>
      `${brief.title || ""} ${brief.summary || ""} ${
        brief.originalRequest || ""
      }`
        .toLowerCase()
        .includes(query)
    );
  }, [activeTab, pendingBriefs, approvedBriefs, search]);

  const handleApprove = async (briefId) => {
    const confirmed = window.confirm(
      "Are you sure you want to approve this project brief?"
    );

    if (!confirmed) return;

    try {
      setApprovingId(briefId);

      const response = await api.post(
        `/briefs/${briefId}/approve`
      );

      const updatedBrief = response.data?.data?.brief;

      setBriefs((previous) =>
        previous.map((brief) =>
          brief._id === briefId
            ? {
                ...brief,
                ...(updatedBrief || {}),
                status: updatedBrief?.status || "approved",
              }
            : brief
        )
      );

      toast.success("Project brief approved successfully!");
    } catch (error) {
      console.error(
        "Approve brief error:",
        error.response?.data || error
      );

      toast.error(
        error.response?.data?.message ||
          "Unable to approve this project brief."
      );
    } finally {
      setApprovingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F3]">
        <div className="flex items-center gap-3 text-[#85857D]">
          <LoaderCircle className="animate-spin" size={22} />
          Loading review dashboard...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F3] text-[#292B26]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#EAE8E1] bg-white/90 shadow-[0_2px_16px_rgba(36,38,34,0.025)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="rounded-lg border border-[#EAE8E1] p-2 text-[#777970] transition hover:bg-[#F1F2EC]"
              title="Back to dashboard"
            >
              <ArrowLeft size={19} />
            </Link>

            <Link to="/" className="text-xl font-bold tracking-tight">
              BriefReady<span className="text-[#788873]">.</span>
            </Link>
          </div>

          <button
            onClick={() => fetchBriefs(true)}
            disabled={refreshing}
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-[#EAE8E1] px-3 py-2.5 text-sm sm:px-4 font-medium text-[#65685F] transition hover:bg-[#FAFAF7] disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:space-y-9 sm:px-6 sm:py-10 lg:py-12">
        {/* Heading */}
        <section>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#E2E9DE] bg-[#F0F4ED] px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#687A63]">
            <ShieldCheck size={14} />
            REVIEW CENTER
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-[-0.035em] text-[#292B26] sm:text-4xl">
            Project Review Dashboard
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#85857D]">
            Review submitted project briefs, inspect their requirements,
            track activity, and approve briefs when they are ready.
          </p>
        </section>

        {/* Statistics */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#EDE5D5] bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#85857D]">
                  Pending Reviews
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {pendingBriefs.length}
                </p>
              </div>

              <div className="rounded-xl bg-[#F7F2E7] p-3 text-[#A18A5E]">
                <Clock3 size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#DCE6D7] bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#85857D]">
                  Approved Briefs
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {approvedBriefs.length}
                </p>
              </div>

              <div className="rounded-xl bg-[#EEF3EC] p-3 text-[#748A6E]">
                <CheckCircle2 size={23} />
              </div>
            </div>
          </div>
        </section>

        {/* Tabs and Search */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-[#EAE8E1] bg-white p-1 sm:w-auto">
              <button
                onClick={() => setActiveTab("pending")}
                className={`min-h-10 rounded-lg px-2 py-2.5 text-xs font-medium transition sm:px-4 sm:text-sm ${
                  activeTab === "pending"
                    ? "bg-[#899783] text-white shadow-[0_8px_28px_rgba(36,38,34,0.035)]"
                    : "text-[#777970] hover:bg-[#FAFAF7]"
                }`}
              >
                Pending ({pendingBriefs.length})
              </button>

              <button
                onClick={() => setActiveTab("approved")}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  activeTab === "approved"
                    ? "bg-[#899783] text-white shadow-[0_8px_28px_rgba(36,38,34,0.035)]"
                    : "text-[#777970] hover:bg-[#FAFAF7]"
                }`}
              >
                Approved ({approvedBriefs.length})
              </button>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A2A397]"
              />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search project briefs..."
                className="w-full rounded-lg border border-[#EAE8E1] bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#899783] focus:ring-2 focus:ring-[#E8EDE4]"
              />
            </div>
          </div>

          {/* Brief List */}
          {visibleBriefs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E1DED5] bg-white px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F2EC] text-[#A2A397]">
                <Inbox size={27} />
              </div>

              <h2 className="text-lg font-semibold">
                {search
                  ? "No matching briefs found"
                  : activeTab === "pending"
                    ? "No pending reviews"
                    : "No approved briefs yet"}
              </h2>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#85857D]">
                {search
                  ? "Try searching with another project title or keyword."
                  : activeTab === "pending"
                    ? "Submitted project briefs will appear here when they are ready for review."
                    : "Briefs will appear here after they have been approved."}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {visibleBriefs.map((brief) => (
                <article
                  key={brief._id}
                  className="group min-w-0 rounded-2xl border border-[#EAE8E1] bg-white p-4 transition duration-200 sm:p-6 hover:-translate-y-1 hover:border-[#D8DFD2] hover:shadow-[0_14px_36px_rgba(45,50,40,0.08)] hover:shadow-[#899783]/10"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0F4ED] text-[#788873]">
                      <FileText size={21} />
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                        activeTab === "pending"
                          ? "bg-[#F7F2E7] text-[#927B4D]"
                          : "bg-[#EEF3EC] text-[#657B60]"
                      }`}
                    >
                      {activeTab === "pending" ? (
                        <Clock3 size={13} />
                      ) : (
                        <CheckCircle2 size={13} />
                      )}

                      {activeTab === "pending"
                        ? "Under Review"
                        : "Approved"}
                    </span>
                  </div>

                  <h2 className="mt-5 line-clamp-2 text-lg font-semibold">
                    {brief.title || "Untitled Project"}
                  </h2>

                  <p className="mt-2 line-clamp-3 min-h-[60px] text-sm leading-6 text-[#85857D]">
                    {brief.summary || "No project summary available."}
                  </p>

                  <WorkflowTimeline brief={brief} />

                  <div className="mt-5 flex flex-col gap-3 border-t border-[#EEECE5] pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-xs text-[#A2A397]">
                      Created {formatDate(brief.createdAt)}
                    </span>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/brief/${brief._id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAE8E1] px-3 py-2 text-xs font-semibold text-[#65685F] transition hover:bg-[#FAFAF7]"
                      >
                        <Eye size={14} />
                        View
                      </Link>

                      {activeTab === "pending" && (
                        <button
                          onClick={() => handleApprove(brief._id)}
                          disabled={approvingId === brief._id}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#899783] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#74836F] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {approvingId === brief._id ? (
                            <LoaderCircle
                              size={14}
                              className="animate-spin"
                            />
                          ) : (
                            <CheckCircle2 size={14} />
                          )}

                          {approvingId === brief._id
                            ? "Approving..."
                            : "Approve"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default ReviewDashboard;
