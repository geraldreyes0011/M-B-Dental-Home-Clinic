(function () {
  "use strict";
  var CLINIC_SMS = "+639322316003";
  var doc = document.documentElement;
  doc.classList.remove("no-js");

  // Year
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  // Header shadow
  var header = document.querySelector(".site-header");
  function onScroll() { header.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile nav
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function setNav(open) {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  }
  toggle.addEventListener("click", function () { setNav(toggle.getAttribute("aria-expanded") !== "true"); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { setNav(false); toggle.focus(); }
  });

  // Active nav link
  var links = Array.prototype.slice.call(document.querySelectorAll('.site-nav ul a'));
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id); });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { if (s) spy.observe(s); });

    // Reveal on scroll
    var rv = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); rv.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { rv.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  // Lightbox
  var items = Array.prototype.slice.call(document.querySelectorAll(".g-item[data-full]"));
  var lb = document.getElementById("lightbox");
  var lbImg = lb.querySelector("img");
  var lbCap = lb.querySelector("figcaption");
  var current = 0, lastFocus = null;
  function show(i) {
    current = (i + items.length) % items.length;
    var it = items[current];
    lbImg.src = it.dataset.full;
    lbImg.alt = it.querySelector("img").alt;
    lbCap.textContent = it.dataset.caption || "";
  }
  function openLb(i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    lb.querySelector(".lb-close").focus();
  }
  function closeLb() {
    lb.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  items.forEach(function (it, i) { it.addEventListener("click", function () { openLb(i); }); });
  lb.querySelector(".lb-close").addEventListener("click", closeLb);
  lb.querySelector(".lb-prev").addEventListener("click", function () { show(current - 1); });
  lb.querySelector(".lb-next").addEventListener("click", function () { show(current + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowLeft") show(current - 1);
    else if (e.key === "ArrowRight") show(current + 1);
    else if (e.key === "Tab") {
      var f = lb.querySelectorAll("button");
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Appointment form → prefilled SMS
  var form = document.getElementById("book-form");
  var dateIn = document.getElementById("f-date");
  var today = new Date();
  var iso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateIn.min = iso;

  function setErr(id, msg) {
    var input = document.getElementById("f-" + id);
    var e = document.getElementById("e-" + id);
    e.textContent = msg || "";
    input.classList.toggle("invalid", !!msg);
    if (msg) input.setAttribute("aria-describedby", "e-" + id); else input.removeAttribute("aria-describedby");
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    return !msg;
  }
  function validate() {
    var ok = true, firstBad = null;
    var name = form.name.value.trim();
    var phone = form.phone.value.replace(/[\s\-()]/g, "");
    var checks = [
      ["name", name.length < 2 ? "Please enter your name." : ""],
      ["phone", !/^(\+?63|0)9\d{9}$/.test(phone) ? "Please enter a valid PH mobile number, e.g. 0917 123 4567." : ""],
      ["service", !form.service.value ? "Please choose a treatment." : ""],
      ["date", form.date.value && form.date.value < iso ? "Please pick today or a later date." : ""]
    ];
    checks.forEach(function (c) {
      if (!setErr(c[0], c[1])) { ok = false; if (!firstBad) firstBad = document.getElementById("f-" + c[0]); }
    });
    if (firstBad) firstBad.focus();
    return ok;
  }
  ["name", "phone", "service", "date"].forEach(function (id) {
    var el = document.getElementById("f-" + id);
    el.addEventListener(id === "service" || id === "date" ? "change" : "input", function () {
      if (el.classList.contains("invalid")) setErr(id, "");
    });
  });

  function niceDate(v) {
    if (!v) return "";
    var p = v.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) return;
    var lines = [
      "Hi M&B Dental Home Clinic! I'd like to request an appointment.",
      "Name: " + form.name.value.trim(),
      "Mobile: " + form.phone.value.trim(),
      "Treatment: " + form.service.value
    ];
    if (form.date.value) lines.push("Preferred date: " + niceDate(form.date.value));
    if (form.message.value.trim()) lines.push("Note: " + form.message.value.trim());
    var text = lines.join("\n");
    var out = document.getElementById("f-out");
    out.value = text;
    document.getElementById("form-status").hidden = false;
    var sep = /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) ? "&" : "?";
    window.location.href = "sms:" + CLINIC_SMS + sep + "body=" + encodeURIComponent(text);
  });

  document.getElementById("copy-btn").addEventListener("click", function () {
    var out = document.getElementById("f-out");
    var btn = this;
    function done() { btn.textContent = "Copied!"; setTimeout(function () { btn.textContent = "Copy message"; }, 2000); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(out.value).then(done, function () { out.select(); document.execCommand("copy"); done(); });
    else { out.select(); document.execCommand("copy"); done(); }
  });
})();
