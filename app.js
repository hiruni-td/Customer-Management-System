(function () {
  "use strict";

  /* ---------- Constants & state ---------- */
  var KEY = "cms_customers",
    THEME_KEY = "cms_theme",
    SIDE_KEY = "cms_sidebar";
  var customers = [];
  var editingId = null; // original ID of the customer being edited
  var viewingId = null;
  var confirmAction = null;

  var $ = function (id) {
    return document.getElementById(id);
  };
  var GRADS = [
    "#6c5ce7,#8e7dff",
    "#4f7cff,#7fb0ff",
    "#12b886,#4cd9a8",
    "#f0647a,#ff9aa8",
    "#f59f00,#ffc94d",
    "#7950f2,#b197fc",
  ];

  /* ---------- Helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }
  function isoDaysAgo(n) {
    var d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  }
  function fmtDate(iso) {
    var d = new Date(iso + "T00:00:00");
    return isNaN(d)
      ? "—"
      : d.toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        });
  }
  function initials(name) {
    var p = String(name).trim().split(/\s+/);
    return (
      (p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")
    ).toUpperCase();
  }
  function avatar(c, big) {
    var g = GRADS[(c.id.length + c.name.length) % GRADS.length];
    return (
      '<div class="avatar' +
      (big ? " big" : "") +
      '" style="background:linear-gradient(135deg,' +
      g +
      ')">' +
      esc(initials(c.name)) +
      "</div>"
    );
  }
  function badge(s) {
    return '<span class="badge ' + esc(s) + '">' + esc(s) + "</span>";
  }

  function toast(msg, type) {
    var icons = {
      success: "fa-circle-check",
      error: "fa-circle-xmark",
      info: "fa-circle-info",
    };
    type = type || "info";
    var el = document.createElement("div");
    el.className = "toast " + type;
    el.innerHTML =
      '<i class="fa-solid ' +
      icons[type] +
      '"></i><span>' +
      esc(msg) +
      "</span>";
    $("toasts").appendChild(el);
    setTimeout(function () {
      el.style.opacity = "0";
      el.style.transition = "opacity .3s";
      setTimeout(function () {
        el.remove();
      }, 300);
    }, 3000);
  }

  /* ---------- Storage ---------- */
  function sampleData() {
    return [
      {
        id: "CUST-001",
        name: "Amara Perera",
        email: "amara.perera@lankatech.lk",
        phone: "+94 77 123 4567",
        company: "LankaTech Solutions",
        address: "45 Galle Road, Colombo 03, Sri Lanka",
        status: "Active",
        date: isoDaysAgo(3),
      },
      {
        id: "CUST-002",
        name: "Liam Chen",
        email: "liam.chen@northwind.com",
        phone: "+1 415 555 0132",
        company: "Northwind Traders",
        address: "88 Market Street, San Francisco, USA",
        status: "Active",
        date: isoDaysAgo(12),
      },
      {
        id: "CUST-003",
        name: "Sofia Martinez",
        email: "sofia@brightpath.es",
        phone: "+34 612 345 678",
        company: "BrightPath Studio",
        address: "Calle Alcalá 120, Madrid, Spain",
        status: "Inactive",
        date: isoDaysAgo(48),
      },
      {
        id: "CUST-004",
        name: "Noah Williams",
        email: "noah.w@harborlogistics.co.uk",
        phone: "+44 20 7946 0958",
        company: "Harbor Logistics",
        address: "12 Dock Lane, London, UK",
        status: "Active",
        date: isoDaysAgo(75),
      },
      {
        id: "CUST-005",
        name: "Priya Sharma",
        email: "priya.sharma@zenithsoft.in",
        phone: "+91 98765 43210",
        company: "Zenith Software",
        address: "7 MG Road, Bengaluru, India",
        status: "Active",
        date: isoDaysAgo(20),
      },
      {
        id: "CUST-006",
        name: "Omar Haddad",
        email: "omar@desertbloom.ae",
        phone: "+971 50 123 4567",
        company: "Desert Bloom Café",
        address: "Sheikh Zayed Rd, Dubai, UAE",
        status: "Inactive",
        date: isoDaysAgo(110),
      },
      {
        id: "CUST-007",
        name: "Emma Johansson",
        email: "emma.j@fjordworks.se",
        phone: "+46 70 123 45 67",
        company: "Fjord Works",
        address: "Storgatan 14, Stockholm, Sweden",
        status: "Active",
        date: isoDaysAgo(150),
      },
      {
        id: "CUST-008",
        name: "Kenji Tanaka",
        email: "kenji@sakuradesign.jp",
        phone: "+81 90 1234 5678",
        company: "Sakura Design",
        address: "2-1 Shibuya, Tokyo, Japan",
        status: "Active",
        date: isoDaysAgo(6),
      },
    ];
  }
  function validRecord(c) {
    return (
      c &&
      typeof c === "object" &&
      typeof c.id === "string" &&
      typeof c.name === "string"
    );
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw === null) {
        customers = sampleData();
        save();
        return;
      }
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("bad data");
      customers = parsed.filter(validRecord).map(function (c) {
        return {
          id: c.id,
          name: c.name,
          email: String(c.email || ""),
          phone: String(c.phone || ""),
          company: String(c.company || ""),
          address: String(c.address || ""),
          status: c.status === "Inactive" ? "Inactive" : "Active",
          date: /^\d{4}-\d{2}-\d{2}$/.test(c.date) ? c.date : isoDaysAgo(0),
        };
      });
    } catch (e) {
      console.warn("Saved data was unreadable; starting with samples.", e);
      customers = sampleData();
      save();
    }
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(customers));
    } catch (e) {
      toast("Could not save to browser storage.", "error");
    }
  }
  function getPref(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }
  function setPref(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {
      /* ignore */
    }
  }

  /* ---------- Navigation ---------- */
  var titles = {
    dashboard: "Dashboard",
    customers: "Customers",
    settings: "Settings",
  };
  function showPage(name) {
    document.querySelectorAll(".page").forEach(function (p) {
      p.classList.toggle("active", p.id === "page-" + name);
    });
    document.querySelectorAll(".nav-link").forEach(function (a) {
      a.classList.toggle("active", a.dataset.page === name);
    });
    $("pageTitle").textContent = titles[name];
    closeNav();
    window.scrollTo(0, 0);
  }
  function openNav() {
    document.body.classList.add("nav-open");
  }
  function closeNav() {
    document.body.classList.remove("nav-open");
  }

  /* ---------- Theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    $("themeToggle").checked = t === "dark";
    $("themeBtn").innerHTML =
      '<i class="fa-solid ' + (t === "dark" ? "fa-sun" : "fa-moon") + '"></i>';
    setPref(THEME_KEY, t);
  }
  function toggleTheme() {
    applyTheme(
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "light"
        : "dark",
    );
  }

  /* ---------- Dashboard ---------- */
  function animateNumber(el, to) {
    var from = parseInt(el.textContent, 10) || 0,
      start = null;
    if (from === to) {
      el.textContent = to;
      return;
    }
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 500, 1);
      el.textContent = Math.round(from + (to - from) * p);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function renderDashboard() {
    var total = customers.length;
    var active = customers.filter(function (c) {
      return c.status === "Active";
    }).length;
    var cutoff = isoDaysAgo(30);
    var fresh = customers.filter(function (c) {
      return c.date >= cutoff;
    }).length;
    animateNumber($("statTotal"), total);
    animateNumber($("statActive"), active);
    animateNumber($("statInactive"), total - active);
    animateNumber($("statNew"), fresh);

    var pct = total ? Math.round((active / total) * 100) : 0;
    $("donut").style.background = total
      ? "conic-gradient(var(--ok) 0 " + pct + "%, var(--bad) " + pct + "% 100%)"
      : "conic-gradient(var(--border) 0 100%)";
    $("donutPct").textContent = pct + "%";
    $("legActive").textContent = active;
    $("legInactive").textContent = total - active;

    // Registrations per month (last 6 months)
    var months = [],
      now = new Date();
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"),
        label: d.toLocaleDateString(undefined, { month: "short" }),
        n: 0,
      });
    }
    customers.forEach(function (c) {
      var m = months.find(function (x) {
        return x.key === c.date.slice(0, 7);
      });
      if (m) m.n++;
    });
    var max = Math.max.apply(
      null,
      months
        .map(function (m) {
          return m.n;
        })
        .concat([1]),
    );
    $("activityBars").innerHTML = months
      .map(function (m) {
        return (
          '<div class="bar"><b>' +
          m.n +
          '</b><div style="height:' +
          Math.round((m.n / max) * 130) +
          'px"></div>' +
          esc(m.label) +
          "</div>"
        );
      })
      .join("");

    var recent = customers
      .slice()
      .sort(function (a, b) {
        return b.date.localeCompare(a.date);
      })
      .slice(0, 5);
    $("recentBody").innerHTML = recent.length
      ? recent
          .map(function (c) {
            return (
              '<tr><td><div class="who">' +
              avatar(c) +
              "<div><b>" +
              esc(c.name) +
              "</b><small>" +
              esc(c.email) +
              "</small></div></div></td><td>" +
              esc(c.id) +
              "</td><td>" +
              esc(c.company) +
              "</td><td>" +
              badge(c.status) +
              "</td><td>" +
              fmtDate(c.date) +
              "</td></tr>"
            );
          })
          .join("")
      : '<tr><td colspan="5" class="muted">No customers yet.</td></tr>';
  }

  /* ---------- Customers table ---------- */
  function filtered() {
    var q = $("searchInput").value.trim().toLowerCase();
    var st = $("statusFilter").value,
      sort = $("sortSelect").value;
    var list = customers.filter(function (c) {
      if (st !== "all" && c.status !== st) return false;
      if (!q) return true;
      return [c.name, c.id, c.email, c.phone].some(function (v) {
        return v.toLowerCase().indexOf(q) !== -1;
      });
    });
    list.sort(function (a, b) {
      switch (sort) {
        case "oldest":
          return a.date.localeCompare(b.date);
        case "az":
          return a.name.localeCompare(b.name);
        case "za":
          return b.name.localeCompare(a.name);
        case "id":
          return a.id.localeCompare(b.id, undefined, { numeric: true });
        default:
          return b.date.localeCompare(a.date);
      }
    });
    return list;
  }
  function renderTable() {
    var list = filtered();
    var has = list.length > 0;
    $("tableWrap").hidden = !has;
    $("emptyState").hidden = has;
    $("countLabel").textContent =
      "Showing " + list.length + " of " + customers.length + " customers";
    if (!has) {
      var none = customers.length === 0;
      $("emptyTitle").textContent = none
        ? "No customers yet"
        : "No matches found";
      $("emptyText").textContent = none
        ? "Add your first customer to start building your list."
        : "Try a different search or filter.";
      $("emptyAddBtn").hidden = !none;
    }
    $("tableBody").innerHTML = list
      .map(function (c) {
        var id = esc(c.id);
        return (
          '<tr><td><div class="who">' +
          avatar(c) +
          "<div><b>" +
          esc(c.name) +
          "</b><small>" +
          esc(c.email) +
          "</small></div></div></td><td>" +
          id +
          "</td><td>" +
          esc(c.phone) +
          "</td><td>" +
          esc(c.company) +
          "</td><td>" +
          badge(c.status) +
          "</td><td>" +
          fmtDate(c.date) +
          '</td><td><div class="acts">' +
          '<button data-action="view" data-id="' +
          id +
          '" title="View"><i class="fa-solid fa-eye"></i></button>' +
          '<button data-action="edit" data-id="' +
          id +
          '" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
          '<button data-action="delete" data-id="' +
          id +
          '" title="Delete"><i class="fa-solid fa-trash"></i></button>' +
          "</div></td></tr>"
        );
      })
      .join("");
  }
  function renderAll() {
    renderDashboard();
    renderTable();
  }
  function find(id) {
    return customers.find(function (c) {
      return c.id === id;
    });
  }

  /* ---------- Modals ---------- */
  function openModal(id) {
    $(id).hidden = false;
  }
  function closeModals() {
    document.querySelectorAll(".modal").forEach(function (m) {
      m.hidden = true;
    });
    confirmAction = null;
  }

  function nextId() {
    var max = 0;
    customers.forEach(function (c) {
      var m = /^CUST-(\d+)$/i.exec(c.id);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return "CUST-" + String(max + 1).padStart(3, "0");
  }
  var fields = ["fId", "fName", "fEmail", "fPhone", "fCompany", "fAddress"];
  function clearErrors() {
    fields.forEach(function (f) {
      $("err-" + f).textContent = "";
      $(f).parentElement.classList.remove("invalid");
    });
  }
  function openForm(id) {
    clearErrors();
    var c = id ? find(id) : null;
    editingId = c ? c.id : null;
    $("formTitle").textContent = c ? "Edit customer" : "Add customer";
    $("saveBtn").textContent = c ? "Update customer" : "Save customer";
    $("fId").value = c ? c.id : nextId();
    $("fName").value = c ? c.name : "";
    $("fEmail").value = c ? c.email : "";
    $("fPhone").value = c ? c.phone : "";
    $("fCompany").value = c ? c.company : "";
    $("fAddress").value = c ? c.address : "";
    $("fStatus").value = c ? c.status : "Active";
    closeModals();
    openModal("formModal");
    $("fName").focus();
  }

  function validate() {
    clearErrors();
    var ok = true;
    function fail(f, msg) {
      $("err-" + f).textContent = msg;
      $(f).parentElement.classList.add("invalid");
      ok = false;
    }
    var id = $("fId").value.trim(),
      name = $("fName").value.trim(),
      email = $("fEmail").value.trim();
    var phone = $("fPhone").value.trim(),
      company = $("fCompany").value.trim(),
      address = $("fAddress").value.trim();

    if (!id) fail("fId", "Customer ID is required.");
    else if (!/^[A-Za-z0-9_-]{2,20}$/.test(id))
      fail("fId", "Use 2–20 letters, numbers, hyphens or underscores.");
    else if (
      customers.some(function (c) {
        return c.id.toLowerCase() === id.toLowerCase() && c.id !== editingId;
      })
    )
      fail("fId", "This customer ID is already in use.");

    if (!name) fail("fName", "Full name is required.");
    else if (name.length < 2)
      fail("fName", "Name must be at least 2 characters.");

    if (!email) fail("fEmail", "Email is required.");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      fail("fEmail", "Enter a valid email like name@example.com.");

    if (!phone) fail("fPhone", "Phone number is required.");
    else if (
      !/^\+?[0-9\s\-().]+$/.test(phone) ||
      phone.replace(/\D/g, "").length < 7 ||
      phone.replace(/\D/g, "").length > 15
    )
      fail("fPhone", "Enter a valid phone number (7–15 digits).");

    if (!company) fail("fCompany", "Company name is required.");
    if (!address) fail("fAddress", "Address is required.");
    return ok
      ? {
          id: id,
          name: name,
          email: email,
          phone: phone,
          company: company,
          address: address,
          status: $("fStatus").value,
        }
      : null;
  }

  function submitForm(e) {
    e.preventDefault();
    var data = validate();
    if (!data) return;
    if (editingId) {
      var idx = customers.findIndex(function (c) {
        return c.id === editingId;
      });
      if (idx === -1) {
        toast("Customer no longer exists.", "error");
        closeModals();
        return;
      }
      data.date = customers[idx].date;
      customers[idx] = data;
      toast("Customer updated.", "success");
    } else {
      data.date = isoDaysAgo(0);
      customers.push(data);
      toast("Customer added.", "success");
    }
    save();
    renderAll();
    closeModals();
  }

  function openDetails(id) {
    var c = find(id);
    if (!c) return;
    viewingId = id;
    $("dAvatar").outerHTML = avatar(c, true).replace(
      'class="avatar big"',
      'id="dAvatar" class="avatar big"',
    );
    $("dName").textContent = c.name;
    $("dStatus").innerHTML = badge(c.status);
    $("dId").textContent = c.id;
    $("dEmail").textContent = c.email;
    $("dPhone").textContent = c.phone;
    $("dCompany").textContent = c.company;
    $("dAddress").textContent = c.address;
    $("dDate").textContent = fmtDate(c.date);
    openModal("detailsModal");
  }

  function askConfirm(title, text, btnLabel, action) {
    $("confirmTitle").textContent = title;
    $("confirmText").textContent = text;
    $("confirmOk").textContent = btnLabel;
    closeModals();
    confirmAction = action;
    openModal("confirmModal");
  }

  /* ---------- CSV export ---------- */
  function exportCsv() {
    if (!customers.length) {
      toast("There are no customers to export.", "info");
      return;
    }
    var head = [
      "Customer ID",
      "Full Name",
      "Email",
      "Phone",
      "Company",
      "Address",
      "Status",
      "Registration Date",
    ];
    var rows = customers.map(function (c) {
      return [
        c.id,
        c.name,
        c.email,
        c.phone,
        c.company,
        c.address,
        c.status,
        c.date,
      ];
    });
    var csv = [head]
      .concat(rows)
      .map(function (r) {
        return r
          .map(function (v) {
            return '"' + String(v).replace(/"/g, '""') + '"';
          })
          .join(",");
      })
      .join("\r\n");
    var blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "customers-" + isoDaysAgo(0) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 500);
    toast("CSV exported.", "success");
  }

  /* ---------- Events ---------- */
  function bind() {
    document.querySelectorAll(".nav-link").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        showPage(a.dataset.page);
      });
    });
    document.querySelectorAll("[data-goto]").forEach(function (b) {
      b.addEventListener("click", function () {
        showPage(b.dataset.goto);
      });
    });
    $("menuBtn").addEventListener("click", openNav);
    $("overlay").addEventListener("click", closeNav);
    $("collapseBtn").addEventListener("click", function () {
      var c = document.body.classList.toggle("collapsed");
      setPref(SIDE_KEY, c ? "1" : "0");
    });
    $("themeBtn").addEventListener("click", toggleTheme);
    $("themeToggle").addEventListener("change", function () {
      applyTheme(this.checked ? "dark" : "light");
    });

    ["addBtn", "addBtnTop", "emptyAddBtn"].forEach(function (id) {
      $(id).addEventListener("click", function () {
        showPage("customers");
        openForm(null);
      });
    });
    $("customerForm").addEventListener("submit", submitForm);
    $("searchInput").addEventListener("input", renderTable);
    $("statusFilter").addEventListener("change", renderTable);
    $("sortSelect").addEventListener("change", renderTable);
    $("exportBtn").addEventListener("click", exportCsv);

    $("tableBody").addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-action]");
      if (!btn) return;
      var id = btn.dataset.id,
        c = find(id);
      if (!c) return;
      if (btn.dataset.action === "view") openDetails(id);
      else if (btn.dataset.action === "edit") openForm(id);
      else
        askConfirm(
          "Delete customer?",
          "“" + c.name + "” will be permanently removed.",
          "Delete",
          function () {
            customers = customers.filter(function (x) {
              return x.id !== id;
            });
            save();
            renderAll();
            toast("Customer deleted.", "success");
          },
        );
    });
    $("dEditBtn").addEventListener("click", function () {
      openForm(viewingId);
    });

    document.querySelectorAll("[data-close]").forEach(function (b) {
      b.addEventListener("click", closeModals);
    });
    document.querySelectorAll(".modal").forEach(function (m) {
      m.addEventListener("mousedown", function (e) {
        if (e.target === m) closeModals();
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeModals();
        closeNav();
      }
    });
    $("confirmOk").addEventListener("click", function () {
      var fn = confirmAction;
      closeModals();
      if (fn) fn();
    });

    $("resetSettingsBtn").addEventListener("click", function () {
      askConfirm(
        "Reset settings?",
        "Theme and sidebar will return to their defaults.",
        "Reset",
        function () {
          document.body.classList.remove("collapsed");
          setPref(SIDE_KEY, "0");
          applyTheme("light");
          toast("Settings reset.", "success");
        },
      );
    });
    $("clearAllBtn").addEventListener("click", function () {
      if (!customers.length) {
        toast("There are no records to clear.", "info");
        return;
      }
      askConfirm(
        "Clear all customers?",
        "All " +
          customers.length +
          " records will be permanently deleted. This cannot be undone.",
        "Clear all",
        function () {
          customers = [];
          save();
          renderAll();
          toast("All customers cleared.", "success");
        },
      );
    });
    $("sampleBtn").addEventListener("click", function () {
      askConfirm(
        "Load sample data?",
        "Your current customers will be replaced by the demo records.",
        "Load samples",
        function () {
          customers = sampleData();
          save();
          renderAll();
          toast("Sample data loaded.", "success");
        },
      );
    });
  }

  /* ---------- Init ---------- */
  function init() {
    $("welcomeDate").textContent = new Date().toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    var t = getPref(THEME_KEY);
    applyTheme(
      t === "dark" || t === "light"
        ? t
        : window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light",
    );
    if (getPref(SIDE_KEY) === "1") document.body.classList.add("collapsed");
    load();
    bind();
    renderAll();
  }
  document.addEventListener("DOMContentLoaded", init);
})();
