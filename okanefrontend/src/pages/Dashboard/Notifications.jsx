import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { notificationApi } from "../../services/notificationApi";
import "./Notifications.css";

export default function Notifications() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { setNotes((await notificationApi.list(50)).data || []); } catch { setNotes([]); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const markAllRead = async () => { await notificationApi.markAllRead().catch(() => {}); setNotes((items) => items.map((item) => ({ ...item, isRead: true }))); };
  const remove = async (id) => { await notificationApi.remove(id).catch(() => {}); setNotes((items) => items.filter((item) => item.id !== id)); };
  return (
    <div className="notifications-page">
      <div className="notifications-toolbar"><div><span className="notifications-eyebrow">Inbox</span><h2>Notifications</h2></div><button type="button" className="notifications-mark" onClick={markAllRead}><CheckCheck size={15} /> Mark all read</button></div>
      {loading ? <div className="notifications-empty">Loading...</div> : notes.length === 0 ? <div className="notifications-empty"><Bell size={28} /><strong>You're all caught up!</strong><span>No new notifications right now.</span></div> : <div className="notifications-list">{notes.map((note) => <div className={"notifications-row" + (note.isRead ? " is-read" : "")} key={note.id}><div className="notifications-row-copy"><strong>{note.title}</strong><p>{note.message}</p><small>{new Date(note.createdAt).toLocaleString("en-IN")}</small></div><button type="button" className="notifications-delete" title="Delete notification" aria-label={"Delete " + note.title} onClick={() => remove(note.id)}><Trash2 size={15} /></button></div>)}</div>}
    </div>
  );
}
