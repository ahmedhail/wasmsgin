/* =========================================================
   واسم ساين — نموذج طلب عرض السعر بخطوات (quote.html)
   في النهاية يُبنى رابط wa.me برسالة مرتبة، والعميل هو من يضغط إرسال.
   ========================================================= */
(function () {
  "use strict";

  var WHATSAPP = "966551875110";

  var form = document.getElementById("quote-form");
  if (!form) return;

  var steps = Array.prototype.slice.call(form.querySelectorAll(".q-step"));
  var backBtn = document.getElementById("q-back");
  var nextBtn = document.getElementById("q-next");
  var bar = document.getElementById("q-progress-bar");
  var track = bar.parentNode;
  var label = document.getElementById("q-progress-label");
  var stepName = document.getElementById("q-progress-name");
  var summary = document.getElementById("q-summary");
  var sendBtn = document.getElementById("q-send");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var current = 0;
  var advanceTimer = null;

  /* ---------- أدوات ---------- */
  function stepEl(key) { return form.querySelector('.q-step[data-step="' + key + '"]'); }
  function checked(name) { return form.querySelector('input[name="' + name + '"]:checked'); }
  function val(name) { var el = form.elements[name]; return el ? String(el.value || "").trim() : ""; }

  // تحويل الأرقام العربية والفارسية إلى لاتينية
  function toLatinDigits(s) {
    return String(s)
      .replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x0660; })
      .replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x06F0; })
      .replace(/٫/g, ".").replace(/،/g, ",");
  }

  function parseMeters(s) {
    var n = parseFloat(toLatinDigits(s).replace(",", "."));
    return isFinite(n) && n > 0 && n <= 100 ? n : null;
  }

  // جوال سعودي: يقبل 05XXXXXXXX أو 5XXXXXXXX أو +9665XXXXXXXX أو 009665XXXXXXXX
  function normalizePhone(s) {
    var d = toLatinDigits(s).replace(/[\s\-()]/g, "");
    var m = d.match(/^(?:\+?966|00966|0)?(5\d{8})$/);
    return m ? "0" + m[1] : null;
  }

  /* ---------- أي الخطوات تنطبق على الخدمة المختارة ---------- */
  function activeSteps() {
    var s = checked("service");
    return steps.filter(function (el) {
      var key = el.getAttribute("data-step");
      if (key === "sign") return !s || s.hasAttribute("data-sign");
      if (key === "size") return !s || s.hasAttribute("data-size");
      return true;
    });
  }

  /* ---------- التحقق من كل خطوة ---------- */
  function setError(step, msg, field) {
    var box = step.querySelector(".q-error");
    if (box) box.textContent = msg || "";
    step.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
    if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
    return !msg;
  }

  function validate(step) {
    switch (step.getAttribute("data-step")) {
      case "service":
        return setError(step, checked("service") ? "" : "اختر الخدمة التي تحتاجها.");
      case "sign":
        return setError(step, checked("sign") ? "" : "اختر نوع اللوحة، أو اختر \"لا أعرف\".");
      case "size": {
        if (form.elements.sizeUnknown.checked) return setError(step, "");
        var w = parseMeters(val("width")), h = parseMeters(val("height"));
        if (w === null) return setError(step, "اكتب العرض بالمتر (رقم)، أو اختر \"لا أعرف المقاس\".", form.elements.width);
        if (h === null) return setError(step, "اكتب الارتفاع بالمتر (رقم)، أو اختر \"لا أعرف المقاس\".", form.elements.height);
        return setError(step, "");
      }
      case "city": {
        var c = checked("city");
        if (!c) return setError(step, "اختر مدينتك.");
        if (c.value === "other" && val("cityOther").length < 2) return setError(step, "اكتب اسم مدينتك.", form.elements.cityOther);
        return setError(step, "");
      }
      case "contact":
        if (val("name").length < 2) return setError(step, "اكتب اسمك.", form.elements.name);
        if (!normalizePhone(val("phone"))) return setError(step, "اكتب رقم جوال سعودي صحيح يبدأ بـ 05 ويتكون من 10 أرقام.", form.elements.phone);
        return setError(step, "");
      default:
        return true;
    }
  }

  /* ---------- جمع الإجابات ---------- */
  function answers() {
    var list = [];
    var act = activeSteps().map(function (el) { return el.getAttribute("data-step"); });
    var s = checked("service");
    list.push({ step: "service", label: "الخدمة", value: s ? s.value : "" });
    if (act.indexOf("sign") > -1) { var g = checked("sign"); list.push({ step: "sign", label: "نوع اللوحة", value: g ? g.value : "" }); }
    if (act.indexOf("size") > -1) {
      var size;
      if (form.elements.sizeUnknown.checked) size = "لا أعرف المقاس";
      else size = "عرض " + parseMeters(val("width")) + " م × ارتفاع " + parseMeters(val("height")) + " م (تقريبي)";
      list.push({ step: "size", label: "المقاس", value: size });
    }
    var c = checked("city");
    list.push({ step: "city", label: "المدينة", value: c ? (c.value === "other" ? val("cityOther") : c.value) : "" });
    list.push({ step: "contact", label: "الاسم", value: val("name") });
    list.push({ step: "contact", label: "الجوال", value: normalizePhone(val("phone")) || val("phone") });
    if (val("notes")) list.push({ step: "notes", label: "ملاحظات", value: val("notes") });
    return list;
  }

  function buildMessage(list) {
    var lines = ["السلام عليكم، أرغب بطلب عرض سعر من واسم ساين.", ""];
    list.forEach(function (a) { lines.push("• " + a.label + ": " + a.value); });
    lines.push("", "سأرفق صورة الواجهة في هذه المحادثة إن توفرت.");
    return lines.join("\n");
  }

  function renderSummary() {
    var list = answers();
    summary.innerHTML = "";
    list.forEach(function (a) {
      var row = document.createElement("div");
      row.className = "q-summary__row";
      var dt = document.createElement("dt"); dt.textContent = a.label;
      var dd = document.createElement("dd"); dd.textContent = a.value;
      var edit = document.createElement("button");
      edit.type = "button"; edit.className = "q-summary__edit"; edit.textContent = "تعديل";
      edit.setAttribute("aria-label", "تعديل " + a.label);
      edit.addEventListener("click", function () { goToKey(a.step); });
      row.appendChild(dt); row.appendChild(dd); row.appendChild(edit);
      summary.appendChild(row);
    });
    sendBtn.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(buildMessage(list));
  }

  /* ---------- عرض خطوة ---------- */
  function show(index, goingBack) {
    var act = activeSteps();
    index = Math.max(0, Math.min(index, act.length - 1));
    current = index;
    var target = act[index];

    steps.forEach(function (el) { el.classList.remove("is-active", "is-back"); });
    target.classList.add("is-active");
    if (goingBack) target.classList.add("is-back");

    var isReview = target.getAttribute("data-step") === "review";
    if (isReview) renderSummary();

    // التقدم
    var pct = Math.round(((index + 1) / act.length) * 100);
    bar.style.transform = "scaleX(" + (pct / 100) + ")";
    track.setAttribute("aria-valuenow", String(pct));
    label.textContent = "الخطوة " + (index + 1) + " من " + act.length;
    stepName.textContent = target.getAttribute("data-name") || "";

    backBtn.hidden = index === 0;
    nextBtn.hidden = isReview;
    nextBtn.firstChild.textContent = target.getAttribute("data-step") === "notes" ? "مراجعة الطلب " : "التالي ";
  }

  function focusStep() {
    var step = activeSteps()[current];
    var title = step.querySelector(".q-step__title");
    // خطوات الكتابة: ضع المؤشر في أول حقل مباشرة
    var firstField = step.querySelector('input[type="text"]:not(:disabled), input[type="tel"], textarea');
    if (firstField && !step.querySelector('input[type="radio"]') && !firstField.value) title = firstField;
    var top = form.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.5) {
      form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
    if (title) title.focus({ preventScroll: true });
  }

  function next() {
    clearTimeout(advanceTimer);
    var step = activeSteps()[current];
    if (!validate(step)) return;
    show(current + 1);
    focusStep();
  }

  function back() {
    clearTimeout(advanceTimer);
    if (current === 0) return;
    show(current - 1, true);
    focusStep();
  }

  function goToKey(key) {
    var act = activeSteps();
    for (var i = 0; i < act.length; i++) {
      if (act[i].getAttribute("data-step") === key) { show(i, true); focusStep(); return; }
    }
  }

  /* ---------- الأحداث ---------- */
  form.addEventListener("submit", function (e) { e.preventDefault(); next(); });
  backBtn.addEventListener("click", back);

  // اختيار واحد باللمس أو النقر = انتقال تلقائي بعد لحظة قصيرة (عدا "مدينة أخرى").
  // مع لوحة المفاتيح لا ننتقل تلقائياً حتى يتمكن المستخدم من التنقل بين الخيارات بالأسهم.
  var lastPointer = 0;
  form.addEventListener("pointerdown", function () { lastPointer = Date.now(); });
  form.addEventListener("change", function (e) {
    var t = e.target;
    if (t.type !== "radio") return;
    var step = t.closest(".q-step");
    setError(step, "");

    if (t.name === "city") {
      var other = document.getElementById("q-city-other-wrap");
      other.hidden = t.value !== "other";
      if (t.value === "other") { form.elements.cityOther.focus(); return; }
    }
    if (Date.now() - lastPointer > 1500) return;
    clearTimeout(advanceTimer);
    advanceTimer = setTimeout(next, reduceMotion ? 0 : 280);
  });

  // "لا أعرف المقاس" يعطّل حقلي المقاس
  form.elements.sizeUnknown.addEventListener("change", function () {
    var off = this.checked;
    form.elements.width.disabled = off;
    form.elements.height.disabled = off;
    setError(stepEl("size"), "");
  });

  // إزالة رسالة الخطأ عند الكتابة
  form.addEventListener("input", function (e) {
    if (e.target.getAttribute("aria-invalid")) {
      e.target.removeAttribute("aria-invalid");
      var box = e.target.closest(".q-step").querySelector(".q-error");
      if (box) box.textContent = "";
    }
  });

  // جاهز: أظهر النموذج وأخفِ البديل
  document.documentElement.classList.add("quote-ready");

  // اختيار الخدمة مسبقاً عند القدوم من صفحة الخدمات: quote.html?service=لوحات مضيئة
  var preset = null;
  try { preset = new URLSearchParams(window.location.search).get("service"); } catch (e) {}
  var presetInput = null;
  if (preset) {
    form.querySelectorAll('input[name="service"]').forEach(function (r) { if (r.value === preset) presetInput = r; });
  }
  if (presetInput) {
    presetInput.checked = true;
    show(1);
  } else {
    show(0);
  }
})();
