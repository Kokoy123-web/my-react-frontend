import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import avatarImg from "./avatar.jpg";
import socket from "../socket";
import EmployeeProfile from "./EmployeeProfile";
import EmployeeRecords from "./EmployeeRecords";
import LeaveRequest from "./LeaveRequest";
import { PieChart } from "./Charts";

const formatTime = (t) => {
  if (!t) return "--";
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(t)) {
    const parts = t.split(":");
    let h = parseInt(parts[0], 10);
    const m = parts[1];
    const ampm = h >= 12 ? "PM" : "AM";
    if (h === 0) h = 12;
    if (h > 12) h -= 12;
    return h + ":" + m + " " + ampm;
  }
  const dt = new Date(t);
  return isNaN(dt.getTime())
    ? t
    : dt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
};

const formatDate = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString();
};

const getStatusClass = (status = "") => {
  const s = status.toLowerCase();
  if (s.includes("present")) return "bg-emerald-100 text-emerald-700";
  if (s.includes("late")) return "bg-amber-100 text-amber-700";
  if (s.includes("absent")) return "bg-red-100 text-red-700";
  return "bg-slate-100 text-slate-600";
};

function TimeInOutCard({ attendance }) {
  const recentRec =
    attendance.find((r) => r.time_in || r.time_out) ||
    attendance.find((r) => r.date === new Date().toISOString().split("T")[0]) ||
    {};
  const hasRecord = !!(recentRec.time_in || recentRec.time_out);
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100">
            <svg width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="9" cy="9" r="8" stroke="#64748b" strokeWidth="1.8" />
              <path d="M9 5v4l2.5 1.5" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Time In / Out</span>
        </div>
        {!hasRecord && <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500">Not logged</span>}
      </div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-400">↑ In</div>
          <div className="text-xl font-bold text-slate-900">{formatTime(recentRec.time_in)}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">↓ Out</div>
          <div className="text-xl font-bold text-slate-900">{formatTime(recentRec.time_out)}</div>
        </div>
      </div>
    </div>
  );
}

function DaysPresentCard({ attendance }) {
  const total = attendance.length;
  const present = attendance.filter((r) => (r.status || "").toLowerCase().includes("present")).length;
  const pct = total ? Math.round((present / total) * 100) : 0;
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50">
          <svg width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="3" y="5" width="12" height="10" rx="2" stroke="#1bb31b" strokeWidth="1.8" />
            <path d="M6 3v3M12 3v3" stroke="#1bb31b" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </div>
        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Days Present</span>
      </div>
      <div className="mb-2 flex items-baseline gap-1">
        <span className="text-3xl font-bold text-slate-900">{present}</span>
        <span className="text-sm text-slate-400">/ {total}</span>
        <span className="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">+2.5%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: pct + "%" }} />
      </div>
      <div className="mt-2 text-xs text-slate-400">this month</div>
    </div>
  );
}

function AttendanceRateCard({ attendance }) {
  const total = attendance.length;
  const present = attendance.filter((r) => (r.status || "").toLowerCase().includes("present")).length;
  const rate = total ? Math.round((present / total) * 100) : 0;
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50">
          <svg width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3 12l3-3 2 2 4-4 3 3" stroke="#6f57d9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 7h3v3" stroke="#6f57d9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Attendance Rate</span>
      </div>
      <div className="mb-1 text-3xl font-bold text-slate-900">{rate}%</div>
      <div className="mb-2 text-xs text-emerald-600">+2.5% this month</div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: rate + "%" }} />
      </div>
    </div>
  );
}

function LatestPayslipCard({ payslip }) {
  const net = payslip?.net_amount
    ? "₱" + Number(payslip.net_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "--";
  const dateStr = payslip?.date
    ? new Date(payslip.date).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : payslip?.pay_period || "";
  return (
    <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 p-5 text-white shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-white/80">Latest Payslip</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-xs font-medium">
          <svg width="13" height="13" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M4 6.5l2 2 3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Verified
        </span>
      </div>
      <div className="text-2xl font-bold">{net}</div>
      <div className="mt-1 text-xs text-white/80">{dateStr} · Net Pay</div>
    </div>
  );
}

function AttendanceTable({ attendance, attendanceStatusData }) {
  const recent = attendance.slice(0, 5);
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50">
            <svg width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2 5h12M2 9h9M2 13h6" stroke="#1bb31b" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-sm font-bold text-slate-900">Recent Attendance</span>
        </div>
        <button className="text-xs font-semibold text-emerald-700 hover:underline">View all</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
              {["DATE", "TIME IN", "TIME OUT", "STATUS"].map((h) => (<th key={h} className="py-2 pr-4">{h}</th>))}
            </tr>
          </thead>
          <tbody>
            {recent.length === 0 ? (
              <tr>
                <td colSpan="4" className="py-6 text-center text-slate-400">No records found</td>
              </tr>
            ) : (
              recent.map((rec) => (
                <tr key={rec.id} className="border-b border-slate-50">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{formatDate(rec.date)}</td>
                  <td className="py-3 pr-4 text-slate-600">{formatTime(rec.time_in)}</td>
                  <td className="py-3 pr-4 text-slate-600">{formatTime(rec.time_out)}</td>
                  <td className="py-3 pr-4">
                    {rec.status && (<span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${getStatusClass(rec.status)}`}>{rec.status.toUpperCase()}</span>)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {attendanceStatusData && attendanceStatusData.length > 0 && (
        <div className="mt-4">
          <PieChart data={attendanceStatusData} title="Attendance Status Distribution" valueKey="count" labelKey="status" colors={["#10b981", "#f59e0b", "#ef4444"]} />
        </div>
      )}
    </div>
  );
}

function MonthlySummary({ attendance }) {
  const now = new Date();
  const monthLabel = now.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const total = attendance.length;
  const present = attendance.filter((r) => (r.status || "").toLowerCase().includes("present")).length;
  const absent = total - present;
  const late = attendance.filter((r) => (r.status || "").toLowerCase().includes("late")).length;
  const rate = total ? Math.round((present / total) * 100) : 0;
  const rows = [
    { label: "Days Present", value: present + " / " + total + " days", cls: "text-emerald-600" },
    { label: "Days Absent", value: absent + " pending days", cls: "text-red-500" },
    { label: "Late Arrivals", value: late + " this month", cls: "text-amber-500" },
  ];
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50">
            <svg width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2 6h12M5 2v2M11 2v2" stroke="#1bb31b" strokeWidth="1.6" strokeLinecap="round" />
              <rect x="2" y="4" width="12" height="10" rx="2" stroke="#1bb31b" strokeWidth="1.6" />
            </svg>
          </div>
          <span className="text-sm font-bold text-slate-900">Monthly Summary</span>
        </div>
        <span className="text-xs text-slate-400">{monthLabel}</span>
      </div>
      <div className="space-y-3">
        {rows.map(({ label, value, cls }) => (
          <div key={label} className="flex items-center justify-between">
            <div className="text-sm text-slate-600">{label}</div>
            <div className={`text-sm font-semibold ${cls}`}>{value}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-slate-600">Attendance rate</span>
        <span className="font-bold text-slate-900">{rate}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: rate + "%" }} />
      </div>
    </div>
  );
}

function QuickActions({ onNavigate }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50">
          <svg width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M8 2v12M2 8h12" stroke="#F9A825" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <span className="text-sm font-bold text-slate-900">Quick Actions</span>
      </div>
      <div className="flex flex-col gap-2">
        <button className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-emerald-800">Log Time In</button>
        <button onClick={() => onNavigate("records")} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Download Payslip</button>
        <button onClick={() => onNavigate("records")} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">View Full Records</button>
      </div>
    </div>
  );
}

function EmployeeDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [employee, setEmployee] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [payslips, setPayslips] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const employeeId = localStorage.getItem("employeeId");

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const onChange = () => {
      if (!mq.matches) setMobileMenuOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const navigateTo = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };
  const today = new Date().toISOString().split("T")[0];
  const nowLabel = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const fetchEmployeeRealtimeData = useCallback(() => {
    if (!employeeId) return;
    axios.get(`${process.env.REACT_APP_API_URL}/employees/${employeeId}`).then((r) => setEmployee(r.data));
    axios.get(`${process.env.REACT_APP_API_URL}/attendance/employee/${employeeId}`).then((r) => setAttendance(r.data));
    axios.get(`${process.env.REACT_APP_API_URL}/payslips/employee/${employeeId}`).then((r) => setPayslips(r.data));
    axios.get(`${process.env.REACT_APP_API_URL}/api/leaves/employee/${employeeId}`).then((r) => setLeaves(r.data));
  }, [employeeId]);
  useEffect(() => {
    fetchEmployeeRealtimeData();
  }, [fetchEmployeeRealtimeData]);
  useEffect(() => {
    if (!employeeId) return;
    if (!socket.connected) socket.connect();
    const handleRealtimeUpdate = (payload = {}) => {
      const changedEmployeeId = Number(payload.employeeId);
      const currentEmployeeId = Number(employeeId);
      const shouldRefresh = !payload.employeeId || changedEmployeeId === currentEmployeeId || payload.resource !== "employees";
      if (shouldRefresh) fetchEmployeeRealtimeData();
    };
    socket.on("dataChanged", handleRealtimeUpdate);
    return () => socket.off("dataChanged", handleRealtimeUpdate);
  }, [employeeId, fetchEmployeeRealtimeData]);

  const navItems = [
    { key: "dashboard", label: "Dashboard", icon: (<svg width="19" height="19" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" /><rect x="11" y="2" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" /><rect x="11" y="11" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" /><rect x="2" y="11" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" /></svg>) },
    { key: "profile", label: "Profile", icon: (<svg width="19" height="19" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="9.5" cy="6" r="3.5" stroke="currentColor" strokeWidth="1.8" /><path d="M2 17c0-4 3.134-7 7.5-7S17 13 17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>) },
    { key: "leave", label: "Leave Request", icon: (<svg width="19" height="19" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="4" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" /><line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" strokeWidth="1.8" /><line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" strokeWidth="1.8" /><line x1="3" y1="10" x2="17" y2="10" stroke="currentColor" strokeWidth="1.8" /></svg>) },
    { key: "records", label: "Records", icon: (<svg width="19" height="19" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M3 8h13M8 3v13" stroke="currentColor" strokeWidth="1.8" /></svg>) },
  ];

  const renderDashboard = () => {
    const attendanceStatusData = [
      { status: "Present", count: attendance.filter(r => (r.status || "").toLowerCase().includes("present")).length },
      { status: "Late", count: attendance.filter(r => (r.status || "").toLowerCase().includes("late")).length },
      { status: "Absent", count: attendance.filter(r => !((r.status || "").toLowerCase().includes("present")) && !((r.status || "").toLowerCase().includes("late"))).length }
    ].filter(item => item.count > 0);

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Hi {employee?.name} 👋</h1>
            <p className="text-sm text-slate-500">Welcome to your dashboard — {nowLabel}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600">
              <svg width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 2a6 6 0 0 1 6 6v3l1.5 3H1.5L3 11V8a6 6 0 0 1 6-6zM7.5 16a1.5 1.5 0 0 0 3 0" stroke="#6b7280" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
              {(employee?.name || "E").split(" ").map((w) => w[0]).join(" ").slice(0, 2).toUpperCase()}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TimeInOutCard attendance={attendance} />
          <DaysPresentCard attendance={attendance} />
          <AttendanceRateCard attendance={attendance} />
          <LatestPayslipCard payslip={payslips[0]} />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AttendanceTable attendance={attendance} attendanceStatusData={attendanceStatusData} />
          </div>
          <div className="space-y-4">
            <MonthlySummary attendance={attendance} />
            <QuickActions onNavigate={setActiveTab} />
          </div>
        </div>
      </div>
    );
  };

  if (!employee) return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading...</div>;

  const sidebar = (
    <aside className={`fixed left-0 top-0 z-[1100] flex h-screen w-[min(280px,88vw)] flex-col bg-gradient-to-b from-emerald-800 to-emerald-900 text-white shadow-2xl transition-transform duration-300 md:static md:w-72 md:translate-x-0 md:shadow-none ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
      <div className="flex flex-col items-center gap-3 border-b border-white/15 px-5 py-6 text-center">
        <div className="flex w-full max-w-[160px] items-center justify-center overflow-hidden rounded-xl bg-white/10 p-2">
          <img src="/logo.png" alt="Employee Management System" className="h-auto w-full rounded-lg object-contain" />
        </div>
        <div>
          <h2 className="text-lg font-bold">Employee</h2>
          <p className="text-xs tracking-widest text-white/90">Management System</p>
        </div>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {navItems.map((item) => (
          <button key={item.key} onClick={() => navigateTo(item.key)} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white/90 transition hover:bg-white/10 ${activeTab === item.key ? "bg-white/15 text-white border-l-4 border-amber-400" : ""}`}>
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="flex items-center gap-3 border-t border-white/15 px-4 py-4">
        <img src={employee?.photo || avatarImg} alt={employee?.name || "Avatar"} className="h-10 w-10 rounded-full object-cover" />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{employee?.name || "Employee"}</div>
          <div className="truncate text-xs text-white/70">{employee?.position || "Employee"}</div>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-green-50 to-emerald-100">
      {mobileMenuOpen && (
        <button type="button" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-[1090] border-0 bg-slate-900/50 p-0 md:hidden" />
      )}
      {sidebar}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-emerald-100 bg-white/80 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMobileMenuOpen((o) => !o)} aria-label={mobileMenuOpen ? "Close menu" : "Open menu"} aria-expanded={mobileMenuOpen} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-50 md:hidden">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
            </button>
          </div>
          <span className="text-sm font-semibold text-emerald-800 md:text-base">Employee Portal</span>
          <button onClick={onLogout} title="Logout" className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
            Logout
          </button>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {activeTab === "dashboard" && renderDashboard()}
          {activeTab === "profile" && <EmployeeProfile employee={employee} onEmployeeUpdated={setEmployee} />}
          {activeTab === "leave" && <LeaveRequest employeeId={employeeId} leaves={leaves} onRequestSubmitted={fetchEmployeeRealtimeData} />}
          {activeTab === "records" && <EmployeeRecords attendance={attendance} payslips={payslips} employee={employee} />}
        </main>
      </div>
    </div>
  );
}

export default EmployeeDashboard;