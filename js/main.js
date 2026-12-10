/* =========================================================
   واسم ساين — السلوك المشترك لكل الصفحات
   الموقع يعمل بالكامل بدون هذا الملف؛ هذه تحسينات فقط.
   ========================================================= */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var hasGsap = typeof window.gsap !== "undefined";

  root.classList.add("js");

  /* ---------- القائمة في الجوال ---------- */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  if (header && toggle) {
    var closeNav = function () {
      header.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "فتح القائمة");
    };
    toggle.addEventListener("click", function () {
      header.classList.add("nav-anim");
      var open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
    });
    header.querySelectorAll(".site-nav a").forEach(function (a) { a.addEventListener("click", closeNav); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("nav-open")) { closeNav(); toggle.focus(); }
    });
    window.matchMedia("(min-width: 992px)").addEventListener("change", closeNav);
  }

  /* ---------- سنة الفوتر ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- الظهور عند التمرير ---------- */
  var revealItems = document.querySelectorAll("[data-reveal]");
  if (revealItems.length && "IntersectionObserver" in window && !reduceMotion) {
    root.classList.add("reveal-ready");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealItems.forEach(function (el) { io.observe(el); });
  }

  /* ---------- توهج يتبع المؤشر على البطاقات (أجهزة المؤشر فقط) ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".card").forEach(function (card) {
      var glow = document.createElement("span");
      glow.className = "card__glow";
      glow.setAttribute("aria-hidden", "true");
      card.appendChild(glow);
      var frame = null, x = 0, y = 0;
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        x = e.clientX - r.left; y = e.clientY - r.top;
        if (!frame) {
          frame = requestAnimationFrame(function () {
            glow.style.transform = "translate3d(" + x + "px," + y + "px,0)";
            frame = null;
          });
        }
      });
    });
  }

  /* ---------- من نحن: ربط شرح الشعار بأرقامه ---------- */
  document.querySelectorAll(".anatomy__item").forEach(function (item, i) {
    var pin = document.querySelector(".anatomy__pin--" + (i + 1));
    if (!pin) return;
    var on = function () { pin.classList.add("is-active"); };
    var off = function () { pin.classList.remove("is-active"); };
    item.addEventListener("mouseenter", on);
    item.addEventListener("mouseleave", off);
    item.addEventListener("focus", on);
    item.addEventListener("blur", off);
  });

  /* ---------- Parallax خفيف (سطح المكتب فقط) ---------- */
  var desktop = window.matchMedia("(min-width: 992px)").matches;
  if (hasGsap && window.ScrollTrigger && finePointer && desktop && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll("[data-parallax]").forEach(function (el) {
      var amount = parseFloat(el.getAttribute("data-parallax")) || 60;
      gsap.to(el, {
        y: amount, ease: "none",
        scrollTrigger: { trigger: el.closest("section") || el, start: "top top", end: "bottom top", scrub: true }
      });
    });
  }

  /* ---------- افتتاحية الرئيسية: مرة واحدة لكل جلسة ---------- */
  var intro = document.getElementById("intro");
  if (intro) {
    if (window.__introFailsafe) clearTimeout(window.__introFailsafe);
    var pending = root.classList.contains("intro-pending");
    var heroItems = document.querySelectorAll("[data-hero]");

    var finish = function () {
      intro.hidden = true;
      root.classList.remove("intro-pending");
    };

    if (!pending || !hasGsap) {
      finish();
    } else {
      try { sessionStorage.setItem("wasm-intro-seen", "1"); } catch (e) {}
      intro.hidden = false;

      var halo = intro.querySelector(".intro__halo");
      var mark = intro.querySelector(".intro__mark");
      var skipBtn = intro.querySelector(".intro__skip");
      var done = false;

      var showHero = function () {
        if (done) return;
        done = true;
        gsap.set(heroItems, { opacity: 0, y: 24 });
        finish();
        gsap.to(heroItems, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.1, clearProps: "transform,opacity" });
        document.removeEventListener("keydown", onKey);
      };

      var tl = gsap.timeline({ onComplete: showHero });
      tl.to(halo, { opacity: 1, scale: 1, duration: 1.3, ease: "power2.out" })
        .to(mark, { opacity: 1, scale: 1, duration: 1.1, ease: "power2.out" }, 0.25)
        .to(halo, { opacity: 0.65, duration: 0.5, ease: "sine.inOut" }, ">-0.1")
        .to(intro, { opacity: 0, duration: 0.6, ease: "power2.in" }, "+=0.25");

      var skip = function () { tl.kill(); gsap.to(intro, { opacity: 0, duration: 0.25, onComplete: showHero }); };
      var onKey = function (e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); skip(); } };
      skipBtn.addEventListener("click", skip);
      intro.addEventListener("click", function (e) { if (e.target !== skipBtn) skip(); });
      document.addEventListener("keydown", onKey);
      skipBtn.focus({ preventScroll: true });
    }
  }
})();
