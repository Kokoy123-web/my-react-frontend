import React, { useState } from "react";
import axios from "axios";

function Login({ onLogin }) {
  const [formData, setFormData] = useState({
    username: "",
    password: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginAs, setLoginAs] = useState("employee");

  const leftMessage = {
    title: "Employee Management System",
    description:
      "Access your dashboard to manage attendance, employee records, and department information easily.",
    features: [
      { icon: "user", label: "Employee Records" },
      { icon: "attendance", label: "Attendance Tracking" },
      { icon: "building", label: "Department Management" }
    ]
  };

  const featureIconClass = (icon) => {
    if (icon === "user") return "bi bi-person-fill";
    if (icon === "attendance") return "bi bi-clipboard2-check-fill";
    return "bi bi-building-fill";
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!rememberMe) {
      setError("Please check 'Agree terms and condition' to log in.");
      setLoading(false);
      return;
    }
    setLoading(true);

    try {
      const response = await axios.post(`${process.env.REACT_APP_API_URL}/login`, {
        username: formData.username,
        password: formData.password
      });

      if (response.data.success) {
        const accountRole = response.data.user.role;
        if (loginAs === "employee" && accountRole !== "employee") {
          setError("Invalid Username or Password.");
          setLoading(false);
          return;
        }
        if (loginAs === "admin" && accountRole === "employee") {
          setError("Invalid Username or Password.");
          setLoading(false);
          return;
        }

        localStorage.setItem("isAuthenticated", "true");
        localStorage.setItem("username", response.data.user.username);
        localStorage.setItem("role", response.data.user.role);
        localStorage.setItem("userId", response.data.user.id);
        if (response.data.employeeId) {
          localStorage.setItem("employeeId", response.data.employeeId);
        }
        setLoading(false);
        onLogin(true);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Invalid username or password.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-100 font-sans">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        {/* Left panel */}
        <div className="relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-900 px-6 py-12 text-white">
          <div className="absolute inset-0 opacity-30">
            <span className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-white/10 blur-2xl animate-float" />
            <span className="absolute top-1/3 -right-20 h-64 w-64 rounded-full bg-emerald-300/20 blur-2xl animate-float" style={{ animationDelay: "1s" }} />
            <span className="absolute -bottom-20 left-1/4 h-56 w-56 rounded-full bg-green-300/20 blur-2xl animate-float" style={{ animationDelay: "2s" }} />
          </div>
          <div className="relative z-10 mx-auto max-w-md text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border-2 border-white/40 bg-white/10 backdrop-blur">
              <i className="bi bi-people-fill text-3xl" aria-hidden="true" />
            </div>
            <h1 className="mb-3 text-3xl font-extrabold tracking-tight animate-fade-in-up">{leftMessage.title}</h1>
            <p className="mb-8 text-sm text-white/80 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
              {leftMessage.description}
            </p>
            <ul className="space-y-3 text-left">
              {leftMessage.features.map((item, idx) => (
                <li
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 backdrop-blur animate-fade-in-up"
                  style={{ animationDelay: `${0.2 + idx * 0.1}s` }}
                >
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-slate-900/40">
                    <i className={featureIconClass(item.icon)} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium">{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right panel */}
        <div className="flex items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl animate-scale-in">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-emerald-800">Welcome Back!</h2>
            </div>

            <div className="mb-6">
              <h3 className="text-lg font-bold text-slate-900">Sign in</h3>
              <p className="text-sm text-slate-500">Please enter your details.</p>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-3" role="group" aria-label="Sign in as">
              <button
                type="button"
                onClick={() => { setLoginAs("employee"); setError(""); }}
                aria-pressed={loginAs === "employee"}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                  loginAs === "employee"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                }`}
              >
                <i className="bi bi-person-fill" aria-hidden="true" />
                <span>Employee</span>
              </button>
              <button
                type="button"
                onClick={() => { setLoginAs("admin"); setError(""); }}
                aria-pressed={loginAs === "admin"}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                  loginAs === "admin"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                }`}
              >
                <i className="bi bi-shield-lock-fill" aria-hidden="true" />
                <span>Administrator</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="username" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Email
                </label>
                <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
                  <span className="flex items-center px-3 text-slate-400">
                    <i className="bi bi-envelope" aria-hidden="true" />
                  </span>
                  <input
                    type="email"
                    id="username"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Enter email"
                    required
                    autoComplete="username"
                    className="w-full border-0 px-2 py-2.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Password
                </label>
                <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
                  <span className="flex items-center px-3 text-slate-400">
                    <i className="bi bi-lock-fill" aria-hidden="true" />
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter password"
                    required
                    autoComplete="current-password"
                    className="w-full border-0 px-2 py-2.5 text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="flex items-center px-3 text-slate-400 hover:text-emerald-600"
                  >
                    <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Agree terms and condition</span>
                </label>
                <button type="button" className="text-sm font-semibold text-emerald-700 hover:underline">
                  Forgot Password?
                </button>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                  <i className="bi bi-exclamation-circle-fill flex-shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
                <span>{loading ? "Logging in..." : "Login"}</span>
              </button>
            </form>

            <footer className="mt-6 text-center text-xs text-slate-400">
              <p className="mb-0">{leftMessage.title}</p>
              <p className="mb-0">© 2026 All rights reserved</p>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;