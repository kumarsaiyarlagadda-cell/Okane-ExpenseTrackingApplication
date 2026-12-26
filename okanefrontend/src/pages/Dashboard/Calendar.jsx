import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, CircleDollarSign, Clock3 } from "lucide-react";
import API from "../../api";
import { DATA_CHANGED_EVENT } from "../../utils/finance";
import "./Calendar.css";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const currencySymbol = (currency) => ({ USD: "$", EUR: "€", GBP: "£", JPY: "¥" }[currency] || "₹");
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const parseDateKey = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};
const formatAmount = (symbol, amount) => `${symbol}${Number(amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Calendar() {
  const { user } = useOutletContext();
  const today = new Date();
  const [visibleMonth, setVisibleMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(dateKey(today));
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const txResponse = await API.get("/transactions");
        if (mounted) {
          setTransactions(txResponse.data || []);
          setError("");
        }
      } catch {
        if (mounted) setError("We could not load your financial calendar.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    window.addEventListener(DATA_CHANGED_EVENT, load);
    return () => {
      mounted = false;
      window.removeEventListener(DATA_CHANGED_EVENT, load);
    };
  }, []);

  const symbol = currencySymbol(user?.currency);
  const transactionMap = useMemo(() => transactions.reduce((map, transaction) => {
    const key = transaction.transactionDate?.slice(0, 10);
    if (key) map[key] = [...(map[key] || []), transaction];
    return map;
  }, {}), [transactions]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    const gridStart = new Date(firstDay);
    gridStart.setDate(1 - firstDay.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      return date;
    });
  }, [visibleMonth]);

  const selectedTransactions = transactionMap[selectedDate] || [];
  const selectedIncome = selectedTransactions.filter((transaction) => transaction.type === "INCOME").reduce((total, transaction) => total + Number(transaction.amount || 0), 0);
  const selectedExpenses = selectedTransactions.filter((transaction) => transaction.type === "EXPENSE").reduce((total, transaction) => total + Number(transaction.amount || 0), 0);
  const monthTransactions = transactions.filter((transaction) => {
    const date = parseDateKey(transaction.transactionDate?.slice(0, 10) || selectedDate);
    return date.getFullYear() === visibleMonth.getFullYear() && date.getMonth() === visibleMonth.getMonth();
  });
  const monthIncome = monthTransactions.filter((transaction) => transaction.type === "INCOME").reduce((total, transaction) => total + Number(transaction.amount || 0), 0);
  const monthExpenses = monthTransactions.filter((transaction) => transaction.type === "EXPENSE").reduce((total, transaction) => total + Number(transaction.amount || 0), 0);

  const moveMonth = (offset) => {
    const nextMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + offset, 1);
    setVisibleMonth(nextMonth);
    setSelectedDate(dateKey(nextMonth));
  };
  const resetToToday = () => {
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(dateKey(today));
  };
  const selectedLabel = parseDateKey(selectedDate).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return <div className="calendar-root">
    <section className="calendar-intro">
      <div><span className="calendar-eyebrow"><CalendarDays size={15} /> Your financial rhythm</span><h1>Money, day by day.</h1><p>See the shape of your month at a glance, then select any date to understand exactly what moved in and out.</p></div>
      <button type="button" className="calendar-today-btn" onClick={resetToToday}><CircleDollarSign size={15} /> Today</button>
    </section>

    {error && <div className="calendar-alert">{error}</div>}
    <section className="calendar-summary-grid">
      <div className="calendar-summary-card"><span className="summary-icon income"><ArrowUpRight size={17} /></span><div><small>Month income</small><strong>{formatAmount(symbol, monthIncome)}</strong></div><span className="summary-detail">{monthTransactions.filter((transaction) => transaction.type === "INCOME").length} entries</span></div>
      <div className="calendar-summary-card"><span className="summary-icon expense"><ArrowDownRight size={17} /></span><div><small>Month expenses</small><strong>{formatAmount(symbol, monthExpenses)}</strong></div><span className="summary-detail">{monthTransactions.filter((transaction) => transaction.type === "EXPENSE").length} entries</span></div>
      <div className="calendar-summary-card balance"><span className="summary-icon balance"><CircleDollarSign size={17} /></span><div><small>Month movement</small><strong>{formatAmount(symbol, monthIncome - monthExpenses)}</strong></div><span className="summary-detail">{monthTransactions.length} total entries</span></div>
    </section>

    <section className="calendar-panel">
      <div className="calendar-panel-head"><div><span className="panel-kicker">Monthly view</span><h2>{MONTHS[visibleMonth.getMonth()]} <span>{visibleMonth.getFullYear()}</span></h2></div><div className="month-controls"><button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft size={18} /></button><button type="button" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={18} /></button></div></div>
      <div className="calendar-weekdays">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
      <div className="calendar-grid">{calendarDays.map((date) => { const key = dateKey(date); const dayTransactions = transactionMap[key] || []; const income = dayTransactions.filter((transaction) => transaction.type === "INCOME").reduce((total, transaction) => total + Number(transaction.amount || 0), 0); const expense = dayTransactions.filter((transaction) => transaction.type === "EXPENSE").reduce((total, transaction) => total + Number(transaction.amount || 0), 0); const isCurrentMonth = date.getMonth() === visibleMonth.getMonth(); const isToday = key === dateKey(today); return <button type="button" key={key} className={`calendar-day${isCurrentMonth ? "" : " outside"}${key === selectedDate ? " selected" : ""}${isToday ? " today" : ""}`} onClick={() => setSelectedDate(key)}><span className="day-number">{date.getDate()}</span>{dayTransactions.length > 0 && <span className="day-dots"><i className={income > 0 ? "income-dot" : ""} /><i className={expense > 0 ? "expense-dot" : ""} /></span>}<span className="day-values">{income > 0 && <em className="day-income">+{formatAmount(symbol, income)}</em>}{expense > 0 && <em className="day-expense">−{formatAmount(symbol, expense)}</em>}</span></button>; })}</div>
    </section>

    <section className="selected-day-panel"><div className="selected-day-head"><div><span className="panel-kicker">Selected day</span><h2>{selectedLabel}</h2></div><span className="selected-count"><Clock3 size={14} /> {selectedTransactions.length} {selectedTransactions.length === 1 ? "entry" : "entries"}</span></div><div className="selected-day-totals"><div><span>Income</span><strong className="income-text">+{formatAmount(symbol, selectedIncome)}</strong></div><div><span>Expenses</span><strong className="expense-text">−{formatAmount(symbol, selectedExpenses)}</strong></div><div><span>Net movement</span><strong>{formatAmount(symbol, selectedIncome - selectedExpenses)}</strong></div></div>{loading ? <div className="calendar-empty">Loading your transactions...</div> : selectedTransactions.length === 0 ? <div className="calendar-empty">No income or expenses recorded on this date.</div> : <div className="selected-entries">{selectedTransactions.map((transaction) => <div className="calendar-entry" key={transaction.transactionId}><span className={`entry-mark ${transaction.type.toLowerCase()}`}>{transaction.type === "INCOME" ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}</span><div className="entry-copy"><strong>{transaction.title}</strong><small>{transaction.categoryName || "Uncategorized"} · {transaction.paymentMethod || "Payment"}</small></div><strong className={`entry-amount ${transaction.type.toLowerCase()}`}>{transaction.type === "INCOME" ? "+" : "−"}{formatAmount(symbol, transaction.amount)}</strong></div>)}</div>}</section>
  </div>;
}

export default Calendar;
