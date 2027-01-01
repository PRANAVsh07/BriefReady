
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Download,
  Pencil,
  Save,
  X,
  Send,
} from "lucide-react";
import toast from "react-hot-toast";
import { jsPDF } from "jspdf";
import api from "../services/api";

// ---------------- HELPER FUNCTIONS ----------------

function formatItem(item) {
  if (typeof item === "string") return item;

  if (item && typeof item === "object") {
    return (
      item.text ||
      item.question ||
      item.answer ||
      item.title ||
      JSON.stringify(item)
    );
  }

  return String(item ?? "");
}

function listToText(items) {
  if (!Array.isArray(items)) return items ? formatItem(items) : "";
  return items.map(formatItem).join("\n");
}

function textToList(value) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

// ---------------- PDF GENERATION ----------------

const PDF_MARGIN = 18;
const PDF_BOTTOM_LIMIT = 275;
const PDF_LINE_HEIGHT = 5.2;

function ensurePDFSpace(doc, y, requiredHeight = PDF_LINE_HEIGHT) {
  if (y + requiredHeight > PDF_BOTTOM_LIMIT) {
    doc.addPage();
    return 20;
  }
  return y;
}

function addPDFParagraph(doc, text, x, y, maxWidth, fontSize = 10) {
  doc.setFontSize(fontSize);
  const lines = doc.splitTextToSize(String(text || "Not specified"), maxWidth);
  const lineHeight = fontSize * 0.52;

  lines.forEach((line) => {
    y = ensurePDFSpace(doc, y, lineHeight);
    doc.text(line, x, y);
    y += lineHeight;
  });

  return y + 2;
}

function addPDFSectionHeading(doc, title, y) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - PDF_MARGIN * 2;
  // Keep the heading with the start of its first content block.
  y = ensurePDFSpace(doc, y, 34);

  doc.setFillColor(239, 243, 236);
  doc.roundedRect(PDF_MARGIN, y - 5, contentWidth, 11, 2, 2, "F");
  doc.setTextColor(103, 121, 96);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(title.toUpperCase(), PDF_MARGIN + 4, y + 2.2);

  return y + 14;
}

function addPDFSection(doc, title, content, y) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - PDF_MARGIN * 2;
  const items = Array.isArray(content) ? content : [content];
  y = addPDFSectionHeading(doc, title, y);

  if (items.length === 0) {
    return addPDFParagraph(doc, "No information available.", PDF_MARGIN + 3, y, contentWidth - 6);
  }

  items.forEach((item) => {
    const text = formatItem(item);
    const lines = doc.splitTextToSize(`• ${text}`, contentWidth - 8);
    y = ensurePDFSpace(doc, y, Math.min(lines.length, 2) * PDF_LINE_HEIGHT);

    lines.forEach((line) => {
      y = ensurePDFSpace(doc, y, PDF_LINE_HEIGHT);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(65, 65, 65);
      doc.text(line, PDF_MARGIN + 3, y);
      y += PDF_LINE_HEIGHT;
    });
    y += 2;
  });

  return y + 3;
}

function normalizeQuestion(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getQuestionTopic(value) {
  const text = normalizeQuestion(value);
  if (/time slot|scheduling|buffer|lead time|interval/.test(text)) return "scheduling";
  if (/confirmation|notification|email|sms|delivery method/.test(text)) return "confirmation";
  if (/staff|permission|role|availability management/.test(text)) return "staff";
  if (/mobile|native app|responsive web/.test(text)) return "mobile";
  return null;
}

function areSameQuestion(first, second) {
  const firstText = normalizeQuestion(first);
  const secondText = normalizeQuestion(second);
  if (!firstText || !secondText) return false;
  if (firstText === secondText) return true;

  const firstTopic = getQuestionTopic(firstText);
  const secondTopic = getQuestionTopic(secondText);
  if (firstTopic && firstTopic === secondTopic) return true;

  const ignored = new Set([
    "the", "a", "an", "and", "or", "to", "for", "of", "in", "on",
    "what", "how", "should", "will", "can", "does", "do", "is", "are",
    "be", "system", "project", "need", "needed", "expect", "expected",
    "specific", "specifics", "any", "please", "would", "could"
  ]);
  const firstWords = new Set(firstText.split(" ").filter((word) => word.length > 2 && !ignored.has(word)));
  const secondWords = new Set(secondText.split(" ").filter((word) => word.length > 2 && !ignored.has(word)));
  const shared = [...firstWords].filter((word) => secondWords.has(word)).length;
  const smallerSetSize = Math.min(firstWords.size, secondWords.size);
  return smallerSetSize > 0 && shared / smallerSetSize >= 0.6;
}

function getClarificationData(brief) {
  const questions = Array.isArray(brief.clarificationQuestions)
    ? brief.clarificationQuestions
    : [];
  const answers = Array.isArray(brief.completionAnswers)
    ? brief.completionAnswers
    : [];
  const usedAnswerIndexes = new Set();

  const clarificationItems = questions.map((item) => {
    const question = typeof item === "string" ? item : item?.question || formatItem(item);
    const answerIndex = answers.findIndex((answer, index) =>
      !usedAnswerIndexes.has(index) && areSameQuestion(question, answer.question)
    );
    if (answerIndex >= 0) usedAnswerIndexes.add(answerIndex);

    return {
      question,
      priority: item?.priority,
      answer: answerIndex >= 0 ? answers[answerIndex] : null,
    };
  });

  const additionalItems = answers.filter((item, index) => !usedAnswerIndexes.has(index));
  return { clarificationItems, additionalItems };
}

function sameList(first, second) {
  if (!Array.isArray(first) || !Array.isArray(second) || first.length !== second.length) return false;
  const normalize = (value) => normalizeQuestion(formatItem(value));
  const firstItems = first.map(normalize).sort();
  const secondItems = second.map(normalize).sort();
  return firstItems.every((item, index) => item === secondItems[index]);
}

function removeRepeatedAmbiguities(ambiguities, requirements) {
  if (!Array.isArray(ambiguities)) return [];
  const requirementTexts = new Set(
    (Array.isArray(requirements) ? requirements : []).map((item) => normalizeQuestion(formatItem(item)))
  );
  return ambiguities.filter((item) => !requirementTexts.has(normalizeQuestion(formatItem(item))));
}

function addPDFAnswerBlock(doc, item, y, index, label = "QUESTION") {
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - PDF_MARGIN * 2;
  const question = item.question || `Question ${index + 1}`;
  const status = item.answerStatus === "answered" && item.answer
    ? "PROVISIONAL · AWAITING CLIENT CONFIRMATION"
    : "UNRESOLVED · CLIENT INPUT REQUIRED";

  y = ensurePDFSpace(doc, y, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(103, 121, 96);
  doc.text(`${label} ${index + 1}`, PDF_MARGIN + 3, y);
  y += 6;

  y = addPDFParagraph(doc, question, PDF_MARGIN + 3, y, contentWidth - 8, 10);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(143, 132, 112);
  y = ensurePDFSpace(doc, y, 7);
  doc.text(status, PDF_MARGIN + 3, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(65, 65, 65);
  y = addPDFParagraph(
    doc,
    item.answerStatus === "answered" && item.answer
      ? `Freelancer's response: ${formatItem(item.answer)}`
      : "No answer has been provided yet.",
    PDF_MARGIN + 3,
    y,
    contentWidth - 8,
    9
  );

  return y + 5;
}

function addPDFAnswerSection(doc, title, items, y, label) {
  y = addPDFSectionHeading(doc, title, y);
  items.forEach((item, index) => {
    y = addPDFAnswerBlock(doc, item, y, index, label);
  });
  return y + 2;
}

function generateBriefPDF(brief) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - PDF_MARGIN * 2;
  let y = 20;

  // Brand header
  doc.setFillColor(125, 143, 117);
  doc.roundedRect(PDF_MARGIN, y, contentWidth, 22, 3, 3, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("BriefReady.", PDF_MARGIN + 6, y + 10);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("PROJECT REQUIREMENTS DOCUMENT", PDF_MARGIN + 6, y + 16);
  y += 34;

  // Project title and metadata
  doc.setTextColor(25, 25, 25);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  const titleLines = doc.splitTextToSize(brief.title || "Untitled Project", contentWidth);
  titleLines.forEach((line) => {
    y = ensurePDFSpace(doc, y, 9);
    doc.text(line, PDF_MARGIN, y);
    y += 9;
  });
  y += 2;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Status: ${(brief.status || "draft").replaceAll("_", " ")}`, PDF_MARGIN, y);
  doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, PDF_MARGIN + 75, y);
  y += 10;

  doc.setDrawColor(225, 225, 225);
  doc.line(PDF_MARGIN, y, pageWidth - PDF_MARGIN, y);
  y += 10;

  // Core project sections
  y = addPDFSection(doc, "Project summary", brief.summary, y);
  if (brief.originalRequest) {
    y = addPDFSection(doc, "Original project request", brief.originalRequest, y);
  }
  if (brief.scope) {
    const includedDuplicatesDeliverables = sameList(brief.scope.included, brief.deliverables);
    if (!includedDuplicatesDeliverables && brief.scope.included?.length) {
      y = addPDFSection(doc, "Scope · Included", brief.scope.included, y);
    }
    if (brief.scope.excluded?.length) {
      y = addPDFSection(doc, "Scope · Excluded", brief.scope.excluded, y);
    }
  }
  y = addPDFSection(doc, "Deliverables", brief.deliverables || [], y);
  y = addPDFSection(doc, "Requirements", brief.requirements || [], y);
  const distinctAmbiguities = removeRepeatedAmbiguities(brief.ambiguities, brief.requirements);
  if (distinctAmbiguities.length) {
    y = addPDFSection(doc, "Open points and ambiguities", distinctAmbiguities, y);
  }

  // Keep genuine clarification questions separate from additional
  // requirement follow-ups created during guided completion.
  const { clarificationItems, additionalItems } = getClarificationData(brief);
  if (clarificationItems.length) {
    y = addPDFSectionHeading(doc, "Clarification questions and responses", y);
    clarificationItems.forEach((item, index) => {
      y = addPDFAnswerBlock(
        doc,
        item.answer || { question: item.question, answerStatus: "unresolved", answer: null },
        y,
        index,
        "CLARIFICATION"
      );
    });
  }

  if (additionalItems.length) {
    y = addPDFAnswerSection(
      doc,
      "Additional requirement follow-ups",
      additionalItems,
      y,
      "FOLLOW-UP"
    );
  }

  if (brief.constraints?.length || (typeof brief.constraints === "string" && brief.constraints.trim())) {
    y = addPDFSection(doc, "Project constraints", brief.constraints, y);
  }
  if (brief.timeline) y = addPDFSection(doc, "Project timeline", brief.timeline, y);
  if (brief.budget) y = addPDFSection(doc, "Project budget", brief.budget, y);

  // Consistent footer on every page.
  const pageCount = doc.internal.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setDrawColor(225, 225, 225);
    doc.line(PDF_MARGIN, pageHeight - 15, pageWidth - PDF_MARGIN, pageHeight - 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 140);
    doc.text("Generated with BriefReady", PDF_MARGIN, pageHeight - 9);
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - PDF_MARGIN, pageHeight - 9, { align: "right" });
  }

  const safeTitle = (brief.title || "project-brief")
    .replace(/[^a-z0-9]/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  doc.save(`${safeTitle || "project-brief"}.pdf`);
}

// ---------------- UI COMPONENTS ----------------

function BriefSection({ title, icon: Icon, children }) {
  return (
    <section data-brief-reveal className="brief-document-section group relative scroll-mt-28 border-b border-[#EAE8E1] px-6 py-8 sm:px-10 sm:py-10 last:border-b-0">
      <div className="mb-6 flex items-center gap-4">
        {Icon && <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2EB] text-[#788873] transition-transform duration-300 group-hover:scale-105"><Icon size={19} /></span>}
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A9A8F]">BRIEF SECTION</p>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#292B26]">{title}</h2>
        </div>
      </div>
      <div className="brief-document-copy">{children}</div>
    </section>
  );
}

function ItemList({ items, emptyMessage = "No information available." }) {
  if (!items || items.length === 0) {
    return <p className="text-sm text-[#85857D]">{emptyMessage}</p>;
  }

  return (
    <ul className="space-y-3.5">
      {items.map((item, index) => (
        <li
          key={item?._id || index}
          className="group/item flex items-start gap-3 rounded-xl border border-transparent bg-[#F8F9F6] px-4 py-3.5 text-sm leading-6 text-[#62655D] transition-all duration-200 hover:border-[#E2E8DD] hover:bg-[#F1F4EE] hover:translate-x-1"
        >
          <CheckCircle2
            size={17}
            className="mt-1 shrink-0 text-[#899783]"
          />
          <span>{formatItem(item)}</span>
        </li>
      ))}
    </ul>
  );
}

function EditField({
  label,
  value,
  onChange,
  rows = 3,
  required = false,
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-[#55584F]">
        {label}
        {required && <span className="ml-1 text-[#A4776D]">*</span>}
      </label>

      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        required={required}
        className="w-full resize-y rounded-xl border border-[#EAE8E1] bg-[#FBFCFA] px-4 py-3.5 text-sm leading-6 text-[#292B26] outline-none transition placeholder:text-[#A09F96] focus:border-[#899783] focus:ring-2 focus:ring-[#E8EDE4]"
      />
    </div>
  );
}

// ---------------- MAIN PAGE ----------------

function BriefDetails() {
  const { briefId } = useParams();

  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const [formData, setFormData] = useState({
    title: "",
    summary: "",
    included: "",
    excluded: "",
    deliverables: "",
    ambiguities: "",
    clarificationQuestions: "",
    constraints: "",
    timeline: "",
    budget: "",
  });

  useEffect(() => {
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0);
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  // Reveal document sections as they enter the viewport.
  useEffect(() => {
    if (loading || !brief) return;

    const sections = document.querySelectorAll("[data-brief-reveal]");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sections.forEach((section) => section.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -35px 0px" }
    );

    sections.forEach((section, index) => {
      section.style.setProperty("--brief-reveal-delay", `${Math.min(index * 65, 260)}ms`);
      observer.observe(section);
    });

    return () => observer.disconnect();
  }, [loading, brief, editing]);

  // Fetch brief
  useEffect(() => {
    const fetchBrief = async () => {
      try {
        const response = await api.get(`/briefs/${briefId}`);
        setBrief(response.data.data.brief);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            "Unable to load this project brief."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchBrief();
  }, [briefId]);

  // ---------------- EDIT FUNCTIONALITY ----------------

  const startEditing = () => {
    setFormData({
      title: brief.title || "",
      summary: brief.summary || "",
      included: listToText(brief.scope?.included),
      excluded: listToText(brief.scope?.excluded),
      deliverables: listToText(brief.deliverables),
      ambiguities: listToText(brief.ambiguities),
      clarificationQuestions: listToText(
        brief.clarificationQuestions
      ),
      constraints: brief.constraints
        ? formatItem(brief.constraints)
        : "",
      timeline: brief.timeline ? formatItem(brief.timeline) : "",
      budget: brief.budget ? formatItem(brief.budget) : "",
    });

    setEditing(true);
  };

  const updateField = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!formData.title.trim()) {
      toast.error("Project title is required.");
      return;
    }

    if (!formData.summary.trim()) {
      toast.error("Project summary is required.");
      return;
    }

    const payload = {
      title: formData.title.trim(),
      summary: formData.summary.trim(),
      scope: {
        included: textToList(formData.included),
        excluded: textToList(formData.excluded),
      },
      deliverables: textToList(formData.deliverables),
      ambiguities: textToList(formData.ambiguities),
      clarificationQuestions: textToList(
        formData.clarificationQuestions
      ),
      constraints: formData.constraints.trim(),
      timeline: formData.timeline.trim(),
      budget: formData.budget.trim(),
    };

    try {
      setSaving(true);

      const response = await api.patch(
        `/briefs/${briefId}`,
        payload
      );

      const updatedBrief = response.data.data.brief;

      setBrief(updatedBrief || { ...brief, ...payload });
      setEditing(false);

      toast.success("Project brief updated successfully!");
    } catch (error) {
      console.error("Update brief error:", error.response?.data || error);

      toast.error(
        error.response?.data?.message ||
          "Unable to save changes. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // ---------------- SUBMIT FOR REVIEW ----------------

  const handleSubmitForReview = async () => {
    try {
      setSubmitting(true);

      const response = await api.post(
        `/briefs/${briefId}/submit`
      );

      const updatedBrief = response.data?.data?.brief;

      setBrief((previous) => ({
        ...previous,
        ...(updatedBrief || {}),
        status: updatedBrief?.status || "under_review",
      }));

      setShowSubmitConfirm(false);

      toast.success("Project brief submitted for review!");
    } catch (error) {
      console.error("Submit brief error:", error.response?.data || error);

      toast.error(
        error.response?.data?.message ||
          "Unable to submit your project brief."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------- PDF DOWNLOAD ----------------

  const handleDownloadPDF = () => {
    if (!brief || downloading) return;

    try {
      setDownloading(true);
      generateBriefPDF(brief);
      toast.success("Project brief downloaded successfully!");
    } catch (error) {
      console.error("PDF generation error:", error);
      toast.error("Unable to generate PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  // ---------------- LOADING ----------------

  if (loading) {
    return (
      <div className="brief-loading-screen flex min-h-screen items-center justify-center bg-[#F8F7F3]">
        <div className="brief-loading-content flex flex-col items-center gap-4 text-[#85857D]">
          <div className="brief-loading-mark flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E3E9DE] bg-white text-[#788873] shadow-sm"><FileText size={25} /></div>
          <div className="flex items-center gap-3 text-sm">
          <LoaderCircle className="animate-spin text-[#899783]" size={18} />
          Preparing your project brief...
          </div>
          <div className="brief-loading-track h-1 w-36 overflow-hidden rounded-full bg-[#E8E9E1]"><span className="block h-full w-1/2 rounded-full bg-[#899783]" /></div>
        </div>
      </div>
    );
  }

  // ---------------- NOT FOUND ----------------

  if (!brief) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F7F3] px-6 text-center">
        <FileText size={40} className="mb-4 text-[#96958D]" />

        <h1 className="text-xl font-semibold">
          Brief not found
        </h1>

        <p className="mt-2 text-sm text-[#85857D]">
          This brief could not be loaded. It may have been deleted or
          may not be available.
        </p>

        <Link
          to="/dashboard"
          className="mt-6 rounded-xl bg-[#899783] px-5 py-3 text-sm font-medium text-white hover:bg-[#74836E]"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const isDraft =
    (brief.status || "draft").toLowerCase() === "draft";

  // ---------------- MAIN UI ----------------

  return (
    <div className="brief-page min-h-screen bg-[#F8F7F3] text-[#292B26]">
      <div className="fixed left-0 right-0 top-0 z-[60] h-[3px] bg-[#E9E9E1]">
        <div className="h-full bg-gradient-to-r from-[#B7C3AE] via-[#899783] to-[#65765F] transition-[width] duration-150" style={{ width: `${scrollProgress}%` }} />
      </div>

      {/* HEADER */}
      <header data-brief-reveal className="sticky top-0 z-40 border-b border-[#EAE8E1]/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm text-[#696B63] transition hover:text-[#788873]"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>

          <Link to="/" className="text-xl font-bold tracking-tight">
            BriefReady<span className="text-[#788873]">.</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-7 sm:space-y-7 sm:px-6 sm:py-14">

        {/* SUBMISSION CONFIRMATION MODAL */}
        {showSubmitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl">

              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF2EB]">
                <Send size={22} className="text-[#788873]" />
              </div>

              <h2 className="text-xl font-semibold text-[#292B26]">
                Submit project brief?
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#85857D]">
                Your project brief will be submitted for review.
                Once submitted, you will no longer be able to edit it.
              </p>

              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  onClick={() => setShowSubmitConfirm(false)}
                  disabled={submitting}
                  className="rounded-xl border border-[#EAE8E1] px-4 py-2.5 text-sm font-medium text-[#55584F] hover:bg-[#F7F8F5] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  onClick={handleSubmitForReview}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#899783] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#74836E] disabled:opacity-60"
                >
                  {submitting ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}

                  {submitting
                    ? "Submitting..."
                    : "Confirm Submission"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PROJECT HEADING */}
        <section data-brief-reveal className="brief-cover relative overflow-hidden rounded-[24px] border border-[#E2E5DC] bg-white p-5 sm:rounded-[28px] sm:p-10 shadow-[0_18px_55px_rgba(45,50,40,0.065)]"><div className="brief-cover-orb pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-[#E9EEE5]/80 blur-3xl" /><div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#F3F0E6] blur-3xl" />

          <div className="relative mb-7 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 rounded-full bg-[#EEF2EB] px-3 py-1.5 text-xs font-medium text-[#788873]">
              <FileText size={14} />
              PROJECT BRIEF
            </span>

            <span className="rounded-full bg-[#F2F2ED] px-3 py-1.5 text-xs capitalize text-[#696B63]">
              {brief.status?.replaceAll("_", " ") || "Draft"}
            </span>
          </div>

          <p className="relative mb-3 text-[10px] font-bold uppercase tracking-[0.22em] text-[#899783]">A clearer way to move forward</p>
          <h1 className="relative max-w-3xl break-words text-3xl font-bold tracking-[-0.04em] leading-[1.12] font-display sm:text-[42px]">
            {brief.title}
          </h1>

          <p className="relative mt-5 max-w-3xl text-[15px] leading-8 text-[#696B63]">
            {brief.summary}
          </p>

          <div className="relative mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            <div className="rounded-2xl border border-[#EAEDE6] bg-[#F8FAF6] p-4"><p className="text-2xl font-bold tracking-tight text-[#3F4B3B]">{Array.isArray(brief.deliverables) ? brief.deliverables.length : 0}</p><p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#85857D]">Deliverables</p></div>
            <div className="rounded-2xl border border-[#EAEDE6] bg-[#F8FAF6] p-4"><p className="text-2xl font-bold tracking-tight text-[#3F4B3B]">{Array.isArray(brief.requirements) ? brief.requirements.length : 0}</p><p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#85857D]">Requirements</p></div>
            <div className="rounded-2xl border border-[#EEE7DF] bg-[#FBF8F3] p-4"><p className="text-2xl font-bold tracking-tight text-[#8C7660]">{Array.isArray(brief.ambiguities) ? brief.ambiguities.length : 0}</p><p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#958779]">Open points</p></div>
            <div className="rounded-2xl border border-[#EAEDE6] bg-[#F8FAF6] p-4"><p className="text-2xl font-bold tracking-tight text-[#3F4B3B]">{Array.isArray(brief.clarificationQuestions) ? brief.clarificationQuestions.length : 0}</p><p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#85857D]">Questions</p></div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="mt-7 flex flex-col gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:flex-wrap">

            {isDraft && !editing && (
              <>
                <button
                  onClick={startEditing}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#899783] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#74836E] sm:w-auto"
                >
                  <Pencil size={17} />
                  Edit Brief
                </button>

                <button
                  onClick={() => setShowSubmitConfirm(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#899783] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#74836E]"
                >
                  <Send size={17} />
                  Submit for Review
                </button>
              </>
            )}

            <button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#EAE8E1] bg-white px-5 py-3 text-sm font-semibold text-[#55584F] transition hover:bg-[#F7F8F5] disabled:opacity-60 sm:w-auto"
            >
              {downloading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Download size={17} />
              )}

              {downloading ? "Generating PDF..." : "Download PDF"}
            </button>
          </div>

          {!isDraft && (
            <p className="mt-3 text-xs text-[#96958D]">
              This brief is no longer in draft status, so editing and submission are disabled.
            </p>
          )}
        </section>

        {/* ---------------- EDIT MODE ---------------- */}

        {editing ? (
          <form data-brief-reveal onSubmit={handleSave} className="space-y-6">

            <section className="rounded-xl border border-[#DDE5D8] bg-[#EEF2EB]/60 p-5">
              <div className="flex items-center gap-2">
                <Pencil size={19} className="text-[#788873]" />

                <h2 className="font-semibold text-[#3F4B3B]">
                  Edit your project brief
                </h2>
              </div>

              <p className="mt-2 text-sm text-[#64715F]">
                For list fields, write one item per line.
                Your original AI analysis and requirements will remain unchanged.
              </p>
            </section>

            <BriefSection title="Basic information" icon={FileText}>
              <div className="space-y-5">
                <EditField
                  label="Project title"
                  value={formData.title}
                  onChange={(value) => updateField("title", value)}
                  rows={2}
                  required
                />

                <EditField
                  label="Project summary"
                  value={formData.summary}
                  onChange={(value) => updateField("summary", value)}
                  rows={5}
                  required
                />
              </div>
            </BriefSection>

            <BriefSection title="Project scope" icon={CheckCircle2}>
              <div className="grid gap-5 sm:grid-cols-2">
                <EditField
                  label="Included (one item per line)"
                  value={formData.included}
                  onChange={(value) => updateField("included", value)}
                  rows={6}
                />

                <EditField
                  label="Excluded (one item per line)"
                  value={formData.excluded}
                  onChange={(value) => updateField("excluded", value)}
                  rows={6}
                />
              </div>
            </BriefSection>

            <BriefSection title="Deliverables" icon={CheckCircle2}>
              <EditField
                label="Deliverables (one item per line)"
                value={formData.deliverables}
                onChange={(value) => updateField("deliverables", value)}
                rows={6}
              />
            </BriefSection>

            <BriefSection title="Ambiguities" icon={AlertCircle}>
              <EditField
                label="Ambiguities (one item per line)"
                value={formData.ambiguities}
                onChange={(value) => updateField("ambiguities", value)}
                rows={5}
              />
            </BriefSection>

            <BriefSection title="Clarification questions" icon={HelpCircle}>
              <EditField
                label="Questions (one item per line)"
                value={formData.clarificationQuestions}
                onChange={(value) =>
                  updateField("clarificationQuestions", value)
                }
                rows={5}
              />
            </BriefSection>

            <BriefSection title="Project constraints" icon={AlertCircle}>
              <EditField
                label="Constraints"
                value={formData.constraints}
                onChange={(value) => updateField("constraints", value)}
                rows={4}
              />
            </BriefSection>

            <BriefSection title="Project timeline">
              <EditField
                label="Timeline"
                value={formData.timeline}
                onChange={(value) => updateField("timeline", value)}
                rows={3}
              />
            </BriefSection>

            <BriefSection title="Project budget">
              <EditField
                label="Budget"
                value={formData.budget}
                onChange={(value) => updateField("budget", value)}
                rows={3}
              />
            </BriefSection>

            {/* SAVE AND CANCEL */}
            <div className="flex flex-col-reverse gap-3 rounded-xl border border-[#EAE8E1] bg-white p-4 sm:flex-row sm:justify-end sm:p-5">

              <button
                type="button"
                onClick={() => setEditing(false)}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl border border-[#EAE8E1] px-5 py-3 text-sm font-medium text-[#55584F] transition hover:bg-[#F7F8F5] disabled:opacity-60"
              >
                <X size={17} />
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#899783] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#74836E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}

                {saving ? "Saving Changes..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (

          /* ---------------- VIEW MODE ---------------- */

          <>
            <div className="brief-document-sheet min-w-0 overflow-hidden rounded-[22px] border border-[#E7E5DC] bg-white shadow-[0_20px_60px_rgba(45,50,40,0.055)] sm:rounded-[26px]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE8E1] bg-[#FCFCFA] px-4 py-4 sm:px-10">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.13em] text-[#788873]"><FileText size={15} /> PROJECT DOCUMENT</div>
                <span className="text-[11px] font-medium text-[#9A9A8F]">BRIEFREADY · {new Date().getFullYear()}</span>
              </div>
            {brief.originalRequest && (
              <BriefSection title="Original project request" icon={FileText}>
                <p className="whitespace-pre-wrap text-sm leading-7 text-[#696B63]">
                  {brief.originalRequest}
                </p>
              </BriefSection>
            )}

            {brief.scope && (
              <BriefSection title="Project scope" icon={CheckCircle2}>
                <div className="grid gap-6 sm:grid-cols-2">

                  <div>
                    <h3 className="mb-3 text-sm font-semibold text-[#71816B]">
                      Included
                    </h3>

                    <ItemList items={brief.scope.included} />
                  </div>

                  <div>
                    <h3 className="mb-3 text-sm font-semibold text-[#A4776D]">
                      Excluded
                    </h3>

                    <ItemList items={brief.scope.excluded} />
                  </div>

                </div>
              </BriefSection>
            )}

            <BriefSection title="Deliverables" icon={CheckCircle2}>
              <ItemList items={brief.deliverables} />
            </BriefSection>

            <BriefSection title="Requirements" icon={FileText}>
              <ItemList items={brief.requirements} />
            </BriefSection>

            <BriefSection title="Ambiguities" icon={AlertCircle}>
              <ItemList items={brief.ambiguities} />
            </BriefSection>

            <BriefSection title="Clarification questions" icon={HelpCircle}>
              <ItemList items={brief.clarificationQuestions} />
            </BriefSection>

            {brief.completionAnswers?.length > 0 && (
              <BriefSection title="Clarification answers" icon={CheckCircle2}>
                <div className="space-y-4">
                  {brief.completionAnswers.map((item, index) => (
                    <div
                      key={item?._id || index}
                      className="rounded-xl bg-[#F8F7F3] p-4"
                    >
                      <p className="text-sm font-medium">
                        {item.question || `Question ${index + 1}`}
                      </p>

                      <p className="mt-2 text-sm leading-6 text-[#696B63]">
                        {formatItem(item.answer)}
                      </p>
                    </div>
                  ))}
                </div>
              </BriefSection>
            )}

            {brief.constraints && (
              <BriefSection title="Project constraints" icon={AlertCircle}>
                {Array.isArray(brief.constraints) ? (
                  <ItemList items={brief.constraints} />
                ) : (
                  <p className="whitespace-pre-wrap text-sm leading-7 text-[#696B63]">
                    {formatItem(brief.constraints)}
                  </p>
                )}
              </BriefSection>
            )}

            {brief.timeline && (
              <BriefSection title="Project timeline">
                <p className="whitespace-pre-wrap text-sm leading-7 text-[#696B63]">
                  {formatItem(brief.timeline)}
                </p>
              </BriefSection>
            )}

            {brief.budget && (
              <BriefSection title="Project budget">
                <p className="whitespace-pre-wrap text-sm leading-7 text-[#696B63]">
                  {formatItem(brief.budget)}
                </p>
              </BriefSection>
            )}
            </div>
          </>
        )}

        {/* FOOTER */}
        {!editing && (
          <div data-brief-reveal className="flex justify-center pb-8 pt-2">
            <Link
              to="/dashboard"
              className="rounded-xl border border-[#EAE8E1] bg-white px-5 py-3 text-sm font-medium transition hover:bg-[#F7F8F5]"
            >
              Back to Dashboard
            </Link>
          </div>
        )}

      </main>
    </div>
  );
}

export default BriefDetails;
