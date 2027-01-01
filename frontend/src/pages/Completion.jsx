
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  LoaderCircle,
  Save,
  Sparkles,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

const PROJECTS_KEY = "briefready_active_projects";

// Update a tracked project without affecting other projects.
function updateTrackedProject(analysisId, updates) {
  try {
    const projects = JSON.parse(
      localStorage.getItem(PROJECTS_KEY) || "[]"
    );

    const updatedProjects = projects.map((project) =>
      project.analysisId === analysisId
        ? { ...project, ...updates }
        : project
    );

    localStorage.setItem(
      PROJECTS_KEY,
      JSON.stringify(updatedProjects)
    );
  } catch (error) {
    console.error("Project tracking update error:", error);
  }
}

function Completion() {
  const { analysisId } = useParams();
  const navigate = useNavigate();

  const [completion, setCompletion] = useState(null);
  const [answers, setAnswers] = useState({});
  const [savedAnswers, setSavedAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const loadCompletion = async () => {
      try {
        let response;

        try {
          response = await api.get(`/completions/${analysisId}`);
        } catch (error) {
          if (error.response?.status !== 404) throw error;

          response = await api.post(
            `/completions/${analysisId}`
          );
        }

        const data = response.data.data.completion;

        setCompletion(data);

        const initialAnswers = {};

        data.items?.forEach((item) => {
          initialAnswers[item._id] = item.answer || "";
        });

        setAnswers(initialAnswers);
        setSavedAnswers(initialAnswers);

        // Keep project status synchronized when the page is reopened.
        if (data.status === "completed") {
          updateTrackedProject(analysisId, {
            status: "completed",
          });
        }
      } catch (error) {
        console.error("Completion loading error:", error);

        toast.error(
          error.response?.data?.message ||
            "Unable to load clarification questions."
        );
      } finally {
        setLoading(false);
      }
    };

    loadCompletion();
  }, [analysisId]);

  const answeredCount = useMemo(() => {
    if (!completion?.items) return 0;

    return completion.items.filter(
      (item) =>
        String(answers[item._id] || "").trim().length > 0
    ).length;
  }, [completion, answers]);

  const totalQuestions = completion?.items?.length || 0;
  const activeQuestionId = completion?.items?.find(
    (item) => !String(answers[item._id] || "").trim()
  )?._id;

  const progress =
    totalQuestions > 0
      ? Math.round((answeredCount / totalQuestions) * 100)
      : 0;

  const handleAnswerChange = (itemId, value) => {
    setAnswers((previous) => ({
      ...previous,
      [itemId]: value,
    }));
  };

  const handleSave = async () => {
    if (!completion) return;

    const changedItems = completion.items
      .filter(
        (item) =>
          String(answers[item._id] || "") !==
          String(savedAnswers[item._id] || "")
      )
      .map((item) => {
        const answer = String(
          answers[item._id] || ""
        ).trim();

        return answer
          ? {
              itemId: item._id,
              answer,
              answerStatus: "answered",
            }
          : {
              itemId: item._id,
              answerStatus: "unresolved",
            };
      });

    if (changedItems.length === 0) {
      toast("No changes to save.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.patch(
        `/completions/${analysisId}`,
        { items: changedItems }
      );

      const updatedCompletion =
        response.data.data.completion;

      setCompletion(updatedCompletion);

      const updatedAnswers = {};

      updatedCompletion.items?.forEach((item) => {
        updatedAnswers[item._id] = item.answer || "";
      });

      setAnswers(updatedAnswers);
      setSavedAnswers(updatedAnswers);

      toast.success("Your answers have been saved!");
    } catch (error) {
      console.error("Save answers error:", error);

      toast.error(
        error.response?.data?.message ||
          "Failed to save answers."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    if (answeredCount !== totalQuestions) {
      toast.error(
        "Please answer all clarification questions first."
      );
      return;
    }

    try {
      setFinishing(true);

      const changedItems = completion.items
        .filter(
          (item) =>
            String(answers[item._id] || "") !==
            String(savedAnswers[item._id] || "")
        )
        .map((item) => ({
          itemId: item._id,
          answer: String(
            answers[item._id] || ""
          ).trim(),
          answerStatus: "answered",
        }));

      if (changedItems.length > 0) {
        await api.patch(`/completions/${analysisId}`, {
          items: changedItems,
        });
      }

      const response = await api.patch(
        `/completions/${analysisId}`,
        { status: "completed" }
      );

      const updatedCompletion =
        response.data.data.completion;

      setCompletion(updatedCompletion);

      const updatedAnswers = {};

      updatedCompletion.items?.forEach((item) => {
        updatedAnswers[item._id] = item.answer || "";
      });

      setAnswers(updatedAnswers);
      setSavedAnswers(updatedAnswers);

      // Update Dashboard tracking.
      updateTrackedProject(analysisId, {
        status: "completed",
        completedAt: new Date().toISOString(),
      });

      toast.success(
        "Clarification completed successfully!"
      );
    } catch (error) {
      console.error("Completion error:", error);

      toast.error(
        error.response?.data?.message ||
          "Unable to complete clarification."
      );
    } finally {
      setFinishing(false);
    }
  };

  // Generate and save the final project brief.
  const handleGenerateBrief = async () => {
    try {
      setGenerating(true);

      const response = await api.post(
        `/completions/${analysisId}/generate-brief`
      );

      const brief = response.data.data.brief;

      if (!brief?._id) {
        throw new Error(
          "The generated brief ID was not returned."
        );
      }

      // Update Dashboard tracking with the generated brief.
      updateTrackedProject(analysisId, {
        status: "brief_generated",
        briefId: brief._id,
        title:
          brief.title || "Untitled Project",
        generatedAt: new Date().toISOString(),
      });

      toast.success(
        "Your project brief has been generated!"
      );

      navigate(`/brief/${brief._id}`);
    } catch (error) {
      console.error("Generate brief error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to generate your project brief."
      );
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F7F3] gap-3">
        <LoaderCircle
          className="animate-spin text-[#788873]"
          size={32}
        />

        <p className="text-sm text-[#85857D]">
          Loading clarification questions...
        </p>
      </div>
    );
  }

  if (!completion) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F7F3] px-6">
        <h2 className="text-xl font-semibold text-[#292B26]">
          Unable to load clarification
        </h2>

        <p className="text-sm text-[#85857D] mt-2">
          Please return to your project analysis and try again.
        </p>

        <Link
          to="/dashboard"
          className="mt-5 text-[#788873] font-medium"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  const isCompleted = completion.status === "completed";

  return (
    <div className="min-h-screen bg-[#F8F7F3] text-[#292B26]">
      <header className="border-b border-[#EAE8E1] bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 font-semibold text-lg"
          >
            <div className="w-8 h-8 rounded-lg bg-[#899783] text-white flex items-center justify-center">
              <Sparkles size={17} />
            </div>

            BriefReady
          </Link>

          <span className="text-sm text-[#85857D]">
            Clarification stage
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-10">
        <Link
          to="/new-brief"
          className="inline-flex items-center gap-2 text-sm text-[#85857D] hover:text-[#292B26] mb-8"
        >
          <ArrowLeft size={16} />
          Back
        </Link>

        <div className="mb-8">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-medium text-[#788873]">
            <ClipboardCheck size={17} />
            YOUR BRIEF, YOUR DETAILS
          </div>

          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-tight font-display">
            Let's complete your project details.
          </h1>

          <p className="text-[#85857D] mt-3 leading-relaxed">
            Answer the questions generated from your project analysis.
            Your responses will help create a more accurate project brief.
          </p>
        </div>

        <section className="mb-8 rounded-2xl border border-[#EAE8E1] bg-white p-4 shadow-[0_8px_30px_rgba(45,50,40,0.04)] sm:p-6">
          <div className="flex justify-between items-center mb-3">
            <div>
              <p className="font-medium text-sm">
                Your progress
              </p>

              <p className="text-xs text-[#85857D] mt-1">
                {answeredCount} of {totalQuestions} questions answered
              </p>
            </div>

            <span className="font-semibold text-[#788873]">
              {progress}%
            </span>
          </div>

          <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#AAB7A2] to-[#788873] rounded-full transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </section>

        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#EAE8E1] bg-white/70 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-[#65685F]">
            <Sparkles size={16} className="text-[#899783]" />
            <span>{isCompleted ? "All details collected" : "Answer each question at your own pace"}</span>
          </div>
          <span className="shrink-0 text-xs font-semibold text-[#788873]">
            {isCompleted ? "Complete" : `${Math.max(totalQuestions - answeredCount, 0)} left`}
          </span>
        </div>

        <div className="space-y-5">
          {completion.items?.map((item, index) => {
            const options = Array.isArray(item.options)
              ? item.options.map((option) =>
                  typeof option === "string"
                    ? option
                    : option.label || option.value || ""
                )
              : [];

            const hasOptions = options.length > 0;

            const isAnswered = String(
              answers[item._id] || ""
            ).trim().length > 0;

            return (
              <section
                key={item._id}
                className={`group rounded-2xl p-4 transition-all duration-300 sm:p-7 ${item._id === activeQuestionId && !isCompleted ? "border border-[#B9C5B1] bg-white shadow-[0_14px_38px_rgba(105,125,96,0.11)] ring-1 ring-[#E6ECE2]" : "border border-[#EAE8E1] bg-white shadow-[0_8px_30px_rgba(45,50,40,0.035)] hover:-translate-y-0.5 hover:border-[#D8DFD2] hover:shadow-[0_14px_36px_rgba(45,50,40,0.07)]"}`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-1">
                    {isAnswered ? (
                      <CheckCircle2
                        size={19}
                        className="text-[#788873]"
                      />
                    ) : (
                      <Circle
                        size={19}
                        className="text-neutral-300"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold tracking-[0.12em] text-[#85857D]">
                        QUESTION {String(index + 1).padStart(2, "0")}
                      </span>
                      {isAnswered ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2EB] px-2.5 py-1 text-[11px] font-semibold text-[#71816B]">
                          <CheckCircle2 size={12} /> Answered
                        </span>
                      ) : item._id === activeQuestionId && !isCompleted ? (
                        <span className="rounded-full bg-[#E8EEE4] px-2.5 py-1 text-[11px] font-semibold text-[#71816B]">Up next</span>
                      ) : null}

                      {item.priority && (
                        <span className="text-xs text-[#85857D] capitalize">
                          {item.priority} priority
                        </span>
                      )}
                    </div>

                    <h3 className="break-words font-semibold leading-relaxed text-[15px] text-[#292B26]">
                      {item.question}
                    </h3>

                    {hasOptions ? (
                      <select
                        value={answers[item._id] || ""}
                        onChange={(event) =>
                          handleAnswerChange(
                            item._id,
                            event.target.value
                          )
                        }
                        disabled={isCompleted}
                        className="w-full mt-5 border border-[#EAE8E1] rounded-xl px-4 py-3.5 text-sm bg-[#FBFCFA] outline-none focus:border-[#899783] focus:ring-2 focus:ring-[#E8EDE4] disabled:bg-[#F7F8F5]"
                      >
                        <option value="">
                          Select an answer
                        </option>

                        {options.map((option, optionIndex) => (
                          <option
                            key={optionIndex}
                            value={option}
                          >
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <textarea
                        value={answers[item._id] || ""}
                        onChange={(event) =>
                          handleAnswerChange(
                            item._id,
                            event.target.value
                          )
                        }
                        disabled={isCompleted}
                        maxLength={5000}
                        rows={3}
                        placeholder="Write your answer here..."
                        className="w-full mt-5 border border-[#EAE8E1] rounded-xl px-4 py-3.5 text-sm resize-y bg-[#FBFCFA] outline-none focus:border-[#899783] focus:ring-2 focus:ring-[#E8EDE4] disabled:bg-[#F7F8F5]"
                      />
                    )}

                    <div className="text-right text-xs text-[#96958D] mt-2">
                      {String(answers[item._id] || "").length}/5000
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <section className="mt-7 rounded-2xl border border-[#EAE8E1] bg-white p-4 shadow-[0_8px_30px_rgba(45,50,40,0.035)] sm:p-7">
          {isCompleted ? (
            <div>
              <div className="flex items-center gap-3">
                <CheckCircle2
                  className="text-[#788873]"
                  size={25}
                />

                <div>
                  <h3 className="font-semibold">
                    Clarification completed!
                  </h3>

                  <p className="text-sm text-[#85857D] mt-1">
                    Your answers have been submitted successfully.
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t border-neutral-100 pt-5">
                <h3 className="font-semibold">
                  Your project brief is ready to generate.
                </h3>

                <p className="text-sm text-[#85857D] mt-2">
                  We'll combine your original request, project analysis,
                  and clarification answers into a structured project brief.
                </p>

                <button
                  onClick={handleGenerateBrief}
                  disabled={generating}
                  className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#899783] text-white rounded-xl px-5 py-3.5 text-sm font-semibold hover:bg-[#74836E] disabled:opacity-50"
                >
                  {generating ? (
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <FileText size={18} />
                  )}

                  {generating
                    ? "Generating your brief..."
                    : "Generate Final Project Brief"}
                </button>
              </div>
            </div>
          ) : (
            <>
              <h3 className="font-semibold">
                Ready to complete?
              </h3>

              <p className="text-sm text-[#85857D] mt-2">
                Save your answers before marking the clarification
                process as completed.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 mt-5">
                <button
                  onClick={handleSave}
                  disabled={saving || finishing}
                  className="flex min-h-12 flex-1 items-center justify-center gap-2 border border-[#EAE8E1] rounded-xl px-5 py-3.5 text-sm font-semibold hover:bg-[#F7F8F5] disabled:opacity-50"
                >
                  {saving ? (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={17} />
                  )}

                  {saving ? "Saving..." : "Save progress"}
                </button>

                <button
                  onClick={handleComplete}
                  disabled={
                    finishing ||
                    saving ||
                    totalQuestions === 0 ||
                    answeredCount !== totalQuestions
                  }
                  className="flex min-h-12 flex-1 items-center justify-center gap-2 bg-[#899783] text-white rounded-xl px-5 py-3.5 text-sm font-semibold hover:bg-[#74836E] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {finishing ? (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <CheckCircle2 size={17} />
                  )}

                  {finishing
                    ? "Completing..."
                    : "Mark as completed"}
                </button>
              </div>
            </>
          )}
        </section>

        {isCompleted && (
          <button
            onClick={() => navigate("/dashboard")}
            className="w-full mt-4 border border-[#EAE8E1] bg-white text-neutral-700 rounded-xl py-3.5 text-sm font-semibold hover:bg-[#F7F8F5]"
          >
            Return to dashboard
          </button>
        )}
      </main>
    </div>
  );
}

export default Completion;
