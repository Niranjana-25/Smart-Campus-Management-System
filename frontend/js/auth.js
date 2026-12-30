/* Smart Campus frontend core. Set localStorage.smartCampusUseMockData = "true"
   only for temporary local UI testing. API mode is the default. */
(function () {
  "use strict";

  const config = {
    apiBaseUrl: localStorage.getItem("smartCampusApiBaseUrl") || "http://localhost:5000",
    useMockData: localStorage.getItem("smartCampusUseMockData") === "true"
  };

  const mock = {
    facilities: [
      { id: 1, name: "A-101 Classroom", type: "Classroom", location: "Academic Block A", capacity: 60, status: "Available", description: "Smart classroom with projector." },
      { id: 2, name: "CSE Computer Lab", type: "Computer Laboratory", location: "CSE Block", capacity: 40, status: "Available", description: "40 systems with networking." },
      { id: 3, name: "Science Lab 1", type: "Science Laboratory", location: "Science Block", capacity: 30, status: "Maintenance", description: "Physics and chemistry practical lab." },
      { id: 4, name: "Main Seminar Hall", type: "Seminar Hall", location: "Central Block", capacity: 180, status: "Available", description: "Audio-visual seminar hall." },
      { id: 5, name: "Conference Room 2", type: "Conference Room", location: "Admin Block", capacity: 25, status: "Unavailable", description: "Executive conference room." }
    ],
    bookings: [
      { id: 101, user_name: "Niranjana S", facility_id: 1, facility_name: "A-101 Classroom", booking_date: "2026-12-31", start_time: "10:00", end_time: "12:00", purpose: "Project presentation", status: "Pending" },
      { id: 102, user_name: "Niranjana S", facility_id: 4, facility_name: "Main Seminar Hall", booking_date: "2026-12-28", start_time: "14:00", end_time: "16:00", purpose: "Guest lecture", status: "Approved" },
      { id: 103, user_name: "Arjun K", facility_id: 2, facility_name: "CSE Computer Lab", booking_date: "2026-12-27", start_time: "09:00", end_time: "11:00", purpose: "Programming workshop", status: "Rejected" }
    ],
    maintenance: [
      { id: 201, user_name: "Niranjana S", facility_id: 3, facility_name: "Science Lab 1", title: "Broken bench", description: "Third bench is unstable.", date_submitted: "2026-12-29", status: "Open" },
      { id: 202, user_name: "Arjun K", facility_id: 2, facility_name: "CSE Computer Lab", title: "Network issue", description: "Systems 12-15 cannot connect.", date_submitted: "2026-12-28", status: "In Progress" }
    ]
  };

  function response(payload, status) {
    return Promise.resolve({ ok: status !== 0, status: status || 200, json: () => Promise.resolve(payload) });
  }

  function mockRequest(method, path, body) {
    const id = Number((path.match(/\/(\d+)/) || [])[1]);
    if (path === "/api/resources" && method === "GET") return response(mock.facilities);
    if (path === "/api/resources" && method === "POST") {
      const item = Object.assign({ id: Date.now(), status: "Available" }, body);
      mock.facilities.push(item); return response(item, 201);
    }
    if (path.indexOf("/api/resources/") === 0 && method === "PUT") {
      const i = mock.facilities.findIndex(x => x.id === id);
      if (i < 0) return response({ message: "Facility not found" }, 404);
      mock.facilities[i] = Object.assign(mock.facilities[i], body); return response(mock.facilities[i]);
    }
    if (path.indexOf("/api/resources/") === 0 && method === "DELETE") {
      mock.facilities = mock.facilities.filter(x => x.id !== id); return response({ message: "Deleted" });
    }
    if (path === "/api/bookings/my" && method === "GET") return response(mock.bookings.filter(x => x.user_name === "Niranjana S"));
    if (path === "/api/bookings" && method === "GET") return response(mock.bookings);
    if (path === "/api/bookings" && method === "POST") {
      const facility = mock.facilities.find(x => x.id === Number(body.facility_id));
      const item = Object.assign({ id: Date.now(), user_name: "Niranjana S", facility_name: facility ? facility.name : "", status: "Pending" }, body);
      mock.bookings.push(item); return response(item, 201);
    }
    if (path.indexOf("/api/bookings/") === 0 && method === "PUT") {
      const i = mock.bookings.findIndex(x => x.id === id);
      if (i < 0) return response({ message: "Booking not found" }, 404);
      if (path.endsWith("/approve")) mock.bookings[i].status = "Approved";
      if (path.endsWith("/reject")) mock.bookings[i].status = "Rejected";
      if (path.endsWith("/cancel")) mock.bookings[i].status = "Cancelled";
      return response(mock.bookings[i]);
    }
    if (path === "/api/maintenance" && method === "GET") return response(mock.maintenance);
    if (path === "/api/maintenance" && method === "POST") {
      const facility = mock.facilities.find(x => x.id === Number(body.facility_id));
      const item = Object.assign({ id: Date.now(), user_name: "Niranjana S", facility_name: facility ? facility.name : "", date_submitted: new Date().toISOString().slice(0, 10), status: "Open" }, body);
      mock.maintenance.push(item); return response(item, 201);
    }
    if (path.indexOf("/api/maintenance/") === 0 && method === "PUT") {
      const i = mock.maintenance.findIndex(x => x.id === id);
      if (i < 0) return response({ message: "Complaint not found" }, 404);
      mock.maintenance[i].status = body.status; return response(mock.maintenance[i]);
    }
    if (path === "/api/auth/login" && method === "POST") return response({ token: "mock-token", user: { name: body.email.split("@")[0], role: body.email.indexOf("admin") >= 0 ? "admin" : "student" } });
    if (path === "/api/auth/register" && method === "POST") return response({ message: "Registration successful" }, 201);
    return response({ message: "Mock endpoint unavailable" }, 404);
  }

  async function api(path, options) {
    options = options || {};
    const method = options.method || "GET";
    const body = options.body ? JSON.parse(options.body) : null;
    if (config.useMockData) {
      const mocked = await mockRequest(method, path, body);
      const payload = await mocked.json();
      if (!mocked.ok) throw new Error(payload.message || "Mock request failed");
      return payload;
    }
    const token = sessionStorage.getItem("smartCampusToken");
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (token) headers.Authorization = "Bearer " + token;
    let result;
    try {
      result = await fetch(config.apiBaseUrl + path, Object.assign({}, options, { method, headers, credentials: "include" }));
    } catch (_) {
      throw new Error("Cannot reach the backend. Check the API base URL and server.");
    }
    let payload = {};
    try { payload = await result.json(); } catch (_) { payload = { message: result.statusText || "Invalid server response" }; }
    if (!result.ok) throw new Error(payload.message || payload.error || "Request failed (" + result.status + ")");
    return payload;
  }

  function toast(message, type) {
    const host = document.getElementById("toastHost") || document.body;
    const el = document.createElement("div");
    el.className = "alert alert-" + (type || "info") + " shadow position-fixed top-0 end-0 m-3";
    el.style.zIndex = "9999"; el.textContent = message; host.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function confirmAction(message) { return window.confirm(message); }

  function currentUser() {
    try { return JSON.parse(sessionStorage.getItem("smartCampusUser") || "null"); } catch (_) { return null; }
  }

  function protect(role) {
    const user = currentUser();
    if (!user || !sessionStorage.getItem("smartCampusToken")) {
      location.href = "../login.html";
      return false;
    }
    if (role && user.role !== role) {
      location.href = user.role === "admin" ? "../admin/dashboard.html" : "../student/dashboard.html";
      return false;
    }
    return true;
  }

  function logout() {
    sessionStorage.clear();
    location.href = "../login.html";
  }

  function setupNav() {
    const user = currentUser();
    const name = document.getElementById("currentUserName");
    if (name && user) name.textContent = user.name || user.email || "User";
    document.querySelectorAll("[data-logout]").forEach(x => x.addEventListener("click", logout));
  }

  function statusBadge(status) {
    const map = { Pending: "warning", Approved: "success", Rejected: "danger", Cancelled: "secondary", Open: "danger", "In Progress": "warning", Resolved: "success", Available: "success", Maintenance: "warning", Unavailable: "secondary" };
    return '<span class="badge bg-' + (map[status] || "secondary") + '">' + (status || "Unknown") + "</span>";
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  window.SmartCampus = { config, api, toast, confirmAction, currentUser, protect, logout, setupNav, statusBadge, escapeHtml };

  document.addEventListener("DOMContentLoaded", function () {
    setupNav();
    const loginForm = document.getElementById("loginForm");
    if (loginForm) loginForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(loginForm));
      try {
        const result = await api("/api/auth/login", { method: "POST", body: JSON.stringify(data) });
        sessionStorage.setItem("smartCampusToken", result.token);
        sessionStorage.setItem("smartCampusUser", JSON.stringify(result.user));
        location.href = result.user.role === "admin" ? "admin/dashboard.html" : "student/dashboard.html";
      } catch (err) { toast(err.message, "danger"); }
    });
    const registerForm = document.getElementById("registerForm");
    if (registerForm) registerForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(registerForm));
      if (data.password !== data.confirm_password) return toast("Passwords do not match.", "danger");
      try {
        await api("/api/auth/register", { method: "POST", body: JSON.stringify(data) });
        toast("Registration successful. Please login.", "success");
        setTimeout(() => location.href = "login.html", 900);
      } catch (err) { toast(err.message, "danger"); }
    });
  });
})();
