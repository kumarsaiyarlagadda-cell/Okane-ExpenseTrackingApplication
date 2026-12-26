import { useEffect, useRef, useState } from "react";
import {
  Download,
  FileText,
  FileSpreadsheet,
  BarChart2,
  Calendar,
  CalendarDays,
  PieChart,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  exportCsvReport,
  exportPdfReport,
  exportExcelReport,
  exportMonthlyReport,
  exportYearlyReport,
  exportBudgetReport,
} from "../utils/exportReport";
import "./ExportDropdown.css";

const EXPORT_OPTIONS = [
  {
    id: "csv",
    label: "Export as CSV",
    sublabel: "Complete financial report",
    icon: FileText,
    accent: "#2f5d4e",
    fn: exportCsvReport,
  },
  {
    id: "pdf",
    label: "Export as PDF",
    sublabel: "Formatted executive report",
    icon: FileText,
    accent: "#786a56",
    fn: exportPdfReport,
  },
  {
    id: "excel",
    label: "Export as Excel",
    sublabel: "Transactions, categories & summaries",
    icon: FileSpreadsheet,
    accent: "#2f5d4e",
    fn: exportExcelReport,
  },
  {
    id: "monthly",
    label: "Monthly Report",
    sublabel: "Income, expenses, savings & categories",
    icon: Calendar,
    accent: "#4a6359",
    fn: exportMonthlyReport,
  },
  {
    id: "yearly",
    label: "Yearly Report",
    sublabel: "Full-year financial summary",
    icon: CalendarDays,
    accent: "#465b6b",
    fn: exportYearlyReport,
  },
  {
    id: "budget",
    label: "Budget Report",
    sublabel: "Budget vs actual spending",
    icon: PieChart,
    accent: "#665a48",
    fn: exportBudgetReport,
  },
];

export default function ExportDropdown({ currency }) {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null); // { type: "success"|"error"|"loading", label }
  const [loadingId, setLoadingId] = useState(null);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast || toast.type === "loading") return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const handleSelect = async (option) => {
    setOpen(false);
    setLoadingId(option.id);
    setToast({ type: "loading", label: `Preparing ${option.label}…` });
    try {
      await option.fn(currency);
      setToast({ type: "success", label: `${option.label} downloaded successfully!` });
    } catch {
      setToast({ type: "error", label: `Failed to export. Please try again.` });
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <>
      {/* ── Trigger button ── */}
      <div className="exp-wrap" ref={ref}>
        <button
          type="button"
          className={`action-btn-secondary exp-trigger${open ? " exp-trigger-open" : ""}`}
          onClick={() => setOpen((o) => !o)}
          disabled={loadingId !== null}
          aria-haspopup="true"
          aria-expanded={open}
        >
          {loadingId ? (
            <Loader2 size={14} className="exp-spin" />
          ) : (
            <Download size={14} />
          )}
          Export
          <ChevronDown size={12} className={`exp-chevron${open ? " exp-chevron-open" : ""}`} />
        </button>

        {/* ── Dropdown menu ── */}
        {open && (
          <div className="exp-dropdown" role="menu">
            <div className="exp-dropdown-header">
              <BarChart2 size={13} />
              Download Report
            </div>
            <div className="exp-option-list">
              {EXPORT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className="exp-option"
                    role="menuitem"
                    onClick={() => handleSelect(opt)}
                    disabled={loadingId !== null}
                  >
                    <span
                      className="exp-option-icon"
                      style={{ background: `${opt.accent}18`, color: opt.accent }}
                    >
                      <Icon size={14} />
                    </span>
                    <span className="exp-option-copy">
                      <span className="exp-option-label">{opt.label}</span>
                      <span className="exp-option-sub">{opt.sublabel}</span>
                    </span>
                    <Download size={11} className="exp-option-dl" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Toast notification ── */}
      {toast && (
        <div className={`exp-toast exp-toast-${toast.type}`} role="status" aria-live="polite">
          <span className="exp-toast-icon">
            {toast.type === "loading" && <Loader2 size={15} className="exp-spin" />}
            {toast.type === "success" && <CheckCircle2 size={15} />}
            {toast.type === "error"   && <AlertCircle size={15} />}
          </span>
          <span className="exp-toast-msg">{toast.label}</span>
          {toast.type !== "loading" && (
            <button
              type="button"
              className="exp-toast-close"
              onClick={() => setToast(null)}
              aria-label="Dismiss"
            >
              ×
            </button>
          )}
        </div>
      )}
    </>
  );
}
