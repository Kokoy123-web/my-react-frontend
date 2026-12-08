import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import EmployeeList from "./EmployeeList";
import AddEmployee from "./AddEmployee";
import DepartmentList from "./DepartmentList";
import Attendance from "./Attendance";
import PayslipList from "./PayslipList";
import ManageLeaves from "./ManageLeaves";
import { BarChart, LineChart, Timeline } from "./Charts";
import socket from "../socket";

function Dashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [positions, setPositions] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [payslips, setPayslips] = useState([]);
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [newEmployeeCredentials, setNewEmployeeCredentials] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
    setShowAddEmployee(false);
    setMobileMenuOpen(false);
  };

  const fetchEmployees = () => {
    axios.get(`${process.env.REACT_APP_API_URL}/employees`)
      .then((res) => setEmployees(res.data))
      .catch((err) => console.error("Error fetching employees:", err));
  };

  const fetchDepartments = () => {
    axios.get(`${process.env.REACT_APP_API_URL}/departments`)
      .then((res) => setDepartments(res.data))
      .catch((err) => console.error("Error fetching departments:", err));
  };

  const fetchPositions = () => {
    axios.get(`${process.env.REACT_APP_API_URL}/positions`)
      .then((res) => setPositions(res.data))
      .catch((err) => console.error("Error fetching positions:", err));
  };

  const fetchAttendance = () => {
    axios.get(`${process.env.REACT_APP_API_URL}/attendance`)
      .then((res) => setAttendance(res.data))
      .catch((err) => console.error("Error fetching attendance:", err));
  };

  const fetchPayslips = () => {
    axios.get(`${process.env.REACT_APP_API_URL}/payslips`)
      .then(res => setPayslips(res.data))
      .catch(err => console.error("Error fetching payslips:", err));
  };

  useEffect(() => {
    fetchEmployees();
    fetchDepartments();
    fetchPositions();
    fetchAttendance();
    fetchPayslips();
  }, []);

  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }

    const handleRealtimeUpdate = () => {
      fetchEmployees();
      fetchDepartments();
      fetchAttendance();
      fetchPayslips();
    };

    socket.on("dataChanged", handleRealtimeUpdate);

    return () => {
      socket.off("dataChanged", handleRealtimeUpdate);
    };
  }, []);

  const handleEmployeeUpdate = () => {
    fetchEmployees();
    fetchAttendance();
  };

  const handlePayslipAdd = () => {
    fetchPayslips();
    setActiveTab("payslips");
  };

  const handleDepartmentUpdate = () => {
    fetchDepartments();
  };

  const handleAttendanceUpdate = () => {
    fetchAttendance();
  };

  const handlePayslipUpdate = () => {
    fetchPayslips();
  };

  const handleAddEmployeeSuccess = (data) => {
    setNewEmployeeCredentials(data);
    handleEmployeeUpdate();
    setShowAddEmployee(false);
  };

  const handleCopyToClipboard = async (text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const departmentEmployeeData = useMemo(() => {
    const deptCount = {};
    employees.forEach(emp => {
      deptCount[emp.department] = (deptCount[emp.department] || 0) + 1;
    });
    return Object.entries(deptCount).map(([name, count]) => ({
      department: name,
      employees: count
    }));
  }, [employees]);

  const attendanceLineData = useMemo(() => {
    const dateCount = {};
    attendance.forEach(record => {
      const date = record.date || new Date().toISOString().split('T')[0];
      dateCount[date] = (dateCount[date] || 0) + 1;
    });
    return Object.entries(dateCount)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-7)
      .map(([date, count]) => ({
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        attendance: count
      }));
  }, [attendance]);

  const timelineEvents = useMemo(() => {
    const recentEmployees = [...employees]
      .sort((a, b) => (b.id || 0) - (a.id || 0))
      .slice(0, 5)
      .map(emp => ({
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        title: `New Employee: ${emp.name}`,
        description: `${emp.position} - ${emp.department}`
      }));

    const recentAttendance = [...attendance]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5)
      .map(record => {
        const emp = employees.find(e => e.id === record.employee_id);
        return {
          date: new Date(record.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          title: `Attendance Recorded`,
          description: `${emp?.name || 'Employee'} - ${record.status || 'Present'}`
        };
      });

    return [...recentEmployees, ...recentAttendance]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8);
  }, [employees, attendance]);

  const navItems = [
    { key: "dashboard", label: "Dashboard", icon: (<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>) },
    { key: "employees", label: "All Employees", icon: (<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>) },
    { key: "departments", label: "Department", icon: (<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>) },
    { key: "attendance", label: "Attendance", icon: (<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>) },
    { key: "payslips", label: "Payslips", icon: (<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16v16H4z"></path><path d="M4 9h16"></path><path d="M9 4v16"></path></svg>) },
    { key: "leaves", label: "Leave Requests", icon: (<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>) },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-green-50 to-emerald-100">
      {mobileMenuOpen && (
        <button type="button" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-[1090] border-0 bg-slate-900/50 p-0 md:hidden" />
      )}

      <aside className={`fixed left-0 top-0 z-[1100] flex h-screen w-[min(280px,88vw)] flex-col bg-gradient-to-b from-emerald-800 to-emerald-900 text-white shadow-2xl transition-transform duration-300 md:static md:w-72 md:translate-x-0 md:shadow-none ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"} ${sidebarCollapsed ? "md:w-20" : ""}`}>
        <div className={`flex flex-col items-center gap-3 border-b border-white/15 px-5 py-6 text-center ${sidebarCollapsed ? "px-3" : ""}`}>
          <div className={`flex w-full max-w-[180px] items-center justify-center overflow-hidden rounded-xl bg-white/10 p-2 ${sidebarCollapsed ? "max-w-12 p-1" : ""}`}>
            <img src="/logo.png" alt="Employee Management System" className="h-auto w-full rounded-lg object-contain" />
          </div>
          {!sidebarCollapsed && (
            <div>
              <h2 className="text-lg font-bold">Employee</h2>
              <p className="text-xs tracking-widest text-white/90">Management System</p>
            </div>
          )}
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {navItems.map(item => (
            <button
              key={item.key}
              onClick={() => navigateTo(item.key)}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white/90 transition hover:bg-white/10 ${activeTab === item.key ? "bg-white/15 text-white border-l-4 border-amber-400" : ""} ${sidebarCollapsed ? "justify-center px-2" : ""}`}
            >
              {item.icon}
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          ))}
        </nav>
      </aside>

      <div className={`flex min-w-0 flex-1 flex-col ${sidebarCollapsed ? "md:ml-0" : ""}`}>
        <header className="flex items-center justify-between gap-4 border-b border-emerald-100 bg-white/80 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMobileMenuOpen(o => !o)} aria-label={mobileMenuOpen ? "Close menu" : "Open menu"} aria-expanded={mobileMenuOpen} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-50 md:hidden">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
            <button type="button" onClick={() => setSidebarCollapsed(c => !c)} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={sidebarCollapsed ? "Expand" : "Collapse"} className="hidden h-10 w-10 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-50 md:inline-flex">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: sidebarCollapsed ? 'scaleX(-1)' : 'scaleX(1)' }}><polyline points="15 18 9 12 15 6"></polyline></svg>
            </button>
          </div>
          <span className="text-sm font-semibold text-emerald-800 md:text-base">Admin Portal</span>
          <button onClick={onLogout} title="Logout" className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            Logout
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              <div className="flex flex-col gap-4 rounded-2xl bg-white/70 p-5 shadow-sm md:flex-row md:items-center md:justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
                  <p className="text-sm text-slate-500">Overview of Employee ID Management</p>
                </div>
                <button className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm border-t-4 border-blue-500">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500 text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Total Employees</p>
                    <p className="text-2xl font-bold text-slate-900">{employees.length}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm border-t-4 border-emerald-500">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500 text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Total Departments</p>
                    <p className="text-2xl font-bold text-slate-900">{departments.length}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm border-t-4 border-amber-500">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Total Attendance</p>
                    <p className="text-2xl font-bold text-slate-900">{attendance.length}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <BarChart data={departmentEmployeeData} title="Employees by Department" xKey="department" yKey="employees" color="#556B2F" />
                <LineChart data={attendanceLineData} title="Attendance Trend (Last 7 Days)" xKey="date" yKey="attendance" color="#ef4444" />
                <div className="lg:col-span-2">
                  <Timeline events={timelineEvents} title="Recent Activity Timeline" />
                </div>
              </div>
            </div>
          )}

          {activeTab === "employees" && (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-xl font-bold text-slate-900">All Employees</h2>
                <button onClick={() => setShowAddEmployee(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-emerald-800">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                  Add Employee
                </button>
              </div>
              <div>
                <input type="text" placeholder="Search employees by name, position, department, email, phone, or code..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </div>
              <EmployeeList employees={employees} searchTerm={searchTerm} onEmployeeUpdate={handleEmployeeUpdate} departments={departments} positions={positions} onPayslipAdd={handlePayslipAdd} />
            </div>
          )}

          {activeTab === "departments" && (
            <div className="space-y-6">
              <DepartmentList onUpdate={handleDepartmentUpdate} />
            </div>
          )}

          {activeTab === "attendance" && (
            <div className="space-y-6">
              <Attendance employees={employees} onAttendanceUpdate={handleAttendanceUpdate} />
            </div>
          )}

          {activeTab === "payslips" && (
            <div className="space-y-6">
              <PayslipList payslips={payslips} employees={employees} onUpdate={handlePayslipUpdate} />
            </div>
          )}

          {activeTab === "leaves" && (
            <div className="space-y-6">
              <ManageLeaves />
            </div>
          )}
        </main>
      </div>

      {showAddEmployee && (
        <div onClick={() => setShowAddEmployee(false)} className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/50 p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Add New Employee</h2>
              <button onClick={() => setShowAddEmployee(false)} className="text-2xl leading-none text-slate-400 hover:text-slate-700">×</button>
            </div>
            <AddEmployee departments={departments} positions={positions} onSuccess={handleAddEmployeeSuccess} onCancel={() => setShowAddEmployee(false)} />
          </div>
        </div>
      )}

      {newEmployeeCredentials && (
        <div onClick={() => setNewEmployeeCredentials(null)} className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/50 p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Employee Created Successfully!</h2>
              <button onClick={() => setNewEmployeeCredentials(null)} className="text-2xl leading-none text-slate-400 hover:text-slate-700">×</button>
            </div>
            <div className="space-y-3">
              <p className="text-sm text-slate-500">Share these credentials with the employee. They can use them to log in and change their password later.</p>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm text-slate-600">Employee ID</span>
                <strong className="text-slate-900">{newEmployeeCredentials.employee_code || newEmployeeCredentials.id}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm text-slate-600">Email</span>
                <div className="flex items-center gap-2">
                  <strong className="text-slate-900">{newEmployeeCredentials.email}</strong>
                  <button type="button" onClick={() => handleCopyToClipboard(newEmployeeCredentials.email)} className="rounded-lg bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-200">Copy</button>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm text-slate-600">Password</span>
                <div className="flex items-center gap-2">
                  <strong className="text-slate-900">{newEmployeeCredentials.password}</strong>
                  <button type="button" onClick={() => handleCopyToClipboard(newEmployeeCredentials.password)} className="rounded-lg bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-200">Copy</button>
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button type="button" onClick={() => setNewEmployeeCredentials(null)} className="rounded-xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-300">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;