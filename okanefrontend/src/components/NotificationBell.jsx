import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell, CheckCheck, CircleDollarSign, CreditCard, LockKeyhole,
  RefreshCw, Repeat2, Target, TrendingDown, TrendingUp, Wallet,
} from "lucide-react";
import { notificationApi } from "../services/notificationApi";
import "./NotificationBell.css";

const ICONS = {
  INCOME_RECEIVED: TrendingUp,
  EXPENSE_ADDED: TrendingDown,
  BUDGET_WARNING: CreditCard,
  BUDGET_EXCEEDED: CreditCard,
  GOAL_PROGRESS: Target,
  GOAL_DEADLINE: Target,
  RECURRING_PAYMENT: Repeat2,
  MONTHLY_SUMMARY: Wallet,
  SAVINGS_MILESTONE: CircleDollarSign,
  SECURITY_ALERT: LockKeyhole,
  SYNC_STATUS: RefreshCw,
};

function relativeTime(value) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return Math.floor(seconds / 60) + "m ago";
  if (seconds < 86400) return Math.floor(seconds / 3600) + "h ago";
  if (seconds < 604800) return Math.floor(seconds / 86400) + "d ago";
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const [listResponse, countResponse] = await Promise.all([
        notificationApi.list(25),
        notificationApi.unreadCount(),
      ]);
      setNotes(listResponse.data || []);
      setUnread(Number(countResponse.data || 0));
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 60000);
    const refresh = () => load();
    window.addEventListener("okane:notifications-refresh", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("okane:notifications-refresh", refresh);
    };
  }, [load]);

  useEffect(() => {
    const handler = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      setLoading(true);
      await notificationApi.refresh().catch(() => {});
      await load();
      setLoading(false);
    }
  };

  const openNotification = async (note) => {
    if (!note.isRead) {
      await notificationApi.markRead(note.id).catch(() => {});
      setNotes((current) => current.map((item) => item.id === note.id ? { ...item, isRead: true } : item));
      setUnread((current) => Math.max(0, current - 1));
    }
    setOpen(false);
    if (note.actionUrl) navigate(note.actionUrl);
  };

  const markAllRead = async () => {
    await notificationApi.markAllRead().catch(() => {});
    setNotes((current) => current.map((note) => ({ ...note, isRead: true })));
    setUnread(0);
  };

  return (
    <div className="nb-wrap" ref={ref}>
      <button className={"nb-btn" + (open ? " nb-btn-open" : "")} type="button" title="Notifications" aria-label="Notifications" onClick={toggle}>
        <Bell size={18} />
        {unread > 0 && <span className="nb-dot">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {open && (
        <div className="nb-dropdown" role="dialog" aria-label="Notifications">
          <div className="nb-header">
            <div><span className="nb-header-title">Notifications</span><span className="nb-header-count">{unread} unread</span></div>
            {unread > 0 && <button className="nb-mark-read" type="button" onClick={markAllRead}><CheckCheck size={13} /> Mark all read</button>}
          </div>
          <div className="nb-list">
            {loading ? <div className="nb-empty">Loading...</div> : loadError ? (
              <div className="nb-empty"><p>Notifications couldn't be loaded.</p><button type="button" className="nb-retry" onClick={load}>Try again</button></div>
            ) : notes.length === 0 ? (
              <div className="nb-empty"><Bell size={28} className="nb-empty-icon" /><p>You're all caught up!</p><span>No new notifications right now.</span></div>
            ) : notes.map((note) => {
              const Icon = ICONS[note.type] || Bell;
              return (
                <button key={note.id} type="button" className={"nb-item" + (note.isRead ? " nb-item-read" : "") + " nb-priority-" + String(note.priority || "NORMAL").toLowerCase()} onClick={() => openNotification(note)}>
                  <span className="nb-item-icon"><Icon size={15} /></span>
                  <span className="nb-item-body"><span className="nb-item-title">{note.title}</span><span className="nb-item-text">{note.message}</span><span className="nb-item-time">{relativeTime(note.createdAt)}</span></span>
                  {!note.isRead && <span className="nb-unread-dot" />}
                </button>
              );
            })}
          </div>
          <button type="button" className="nb-view-all" onClick={() => { setOpen(false); navigate("/notifications"); }}>View all notifications</button>
        </div>
      )}
    </div>
  );
}
