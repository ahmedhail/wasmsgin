/* =========================================================
   أداة "صمّم لوحتك" (tool.html)
   معاينة حية تقريبية + رسالة واتساب مرتبة.
   الصفحة تعرض بديلاً مناسباً إذا لم يعمل هذا الملف.
   ========================================================= */
(function () {
  "use strict";

  var WA_NUMBER = "966551875110";
  var DEFAULT_NAME = "اسم محلك";
  var STORE_KEY = "wasm-tool-state";
  var BASE_FS = 7.6; // حجم الخط الأساسي بنسبة من عرض المشهد

  var TYPES = {
    lit:   { label: "حروف بارزة مضيئة", service: "حروف بارزة", sign: "حروف بارزة مضيئة" },
    halo:  { label: "حروف بارزة بإضاءة خلفية", service: "حروف بارزة", sign: "حروف بارزة مضيئة" },
    plain: { label: "حروف بارزة بدون إضاءة", service: "حروف بارزة", sign: "حروف بارزة بدون إضاءة" },
    box:   { label: "لوحة مضيئة (صندوق)", service: "لوحات مضيئة", sign: "لوحة مضيئة (صندوق مضيء)" },
    neon:  { label: "نيون", service: "لوحات مضيئة", sign: "لوحة نيون" }
  };
  /* ألوان الخلفيات التقريبية لفحص وضوح الحروف نهاراً */
  var BG_BASE = { navy: "#11305c", black: "#18191c", stone: "#7f848e", wood: "#6b3f24", white: "#e8eaee" };

  var form = document.getElementById("tool-form");
  var scene = document.getElementById("scene");
  if (!form || !scene) return;

  var nameInput = document.getElementById("t-name");
  var subInput = document.getElementById("t-sub");
  var nameError = document.getElementById("t-name-error");
  var customInput = document.getElementById("t-custom");
  var customRadio = document.getElementById("t-custom-radio");
  var colorName = document.getElementById("t-color-name");
  var colorLabel = document.getElementById("t-color-label");
  var bgName = document.getElementById("t-bg-name");
  var quoteLink = document.getElementById("t-quote");
  var sign = document.getElementById("sign");
  var nameEls = scene.querySelectorAll(".sign__name");
  var subEls = scene.querySelectorAll(".sign__sub");
  var timeBtns = document.querySelectorAll(".daynight__btn");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* تنبيه عند ضعف وضوح اللون على الخلفية */
  var hint = document.createElement("p");
  hint.className = "t-hint";
  hint.hidden = true;
  hint.setAttribute("aria-live", "polite");
  hint.textContent = "لون الحروف قريب من لون الخلفية، وقد لا تكون واضحة نهاراً. جرّب لوناً أفتح أو أغمق.";
  var bgGroup = form.querySelector('input[name="bg"]').closest("fieldset");
  bgGroup.appendChild(hint);

  var isNight = true;

  /* ---------- أدوات صغيرة ---------- */
  function checked(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el;
  }
  function clean(str) {
    return String(str || "").replace(/\s+/g, " ").trim();
  }
  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h.replace(/(.)/g, "$1$1");
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function luminance(hex) {
    var c = hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  function getState() {
    var colorEl = checked("color");
    var isCustom = colorEl.value === "custom";
    var cityEl = checked("city");
    return {
      name: clean(nameInput.value),
      sub: clean(subInput.value),
      type: checked("type").value,
      color: isCustom ? customInput.value.toUpperCase() : colorEl.value,
      colorName: colorEl.getAttribute("data-name"),
      isCustom: isCustom,
      bg: checked("bg").value,
      bgName: checked("bg").getAttribute("data-name"),
      weight: checked("weight").value,
      weightName: checked("weight").getAttribute("data-name"),
      city: cityEl ? cityEl.value : ""
    };
  }

  /* ---------- ملاءمة النص داخل اللوحة ---------- */
  function fitText() {
    scene.style.setProperty("--fs", BASE_FS);
    var panel = scene.querySelector(".sign__layer--night .sign__panel");
    var box = sign.getBoundingClientRect();
    var p = panel.getBoundingClientRect();
    if (!box.width || !p.width) return;
    var scale = Math.min(1, (box.width * 0.88) / p.width, (box.height * 0.84) / p.height);
    scene.style.setProperty("--fs", (BASE_FS * scale).toFixed(3));
  }

  /* ---------- تحديث المعاينة ---------- */
  var lastType = null;
  function render() {
    var s = getState();
    var shown = s.name || DEFAULT_NAME;

    nameEls.forEach(function (el) { el.textContent = shown; });
    subEls.forEach(function (el) { el.textContent = s.sub; });

    var ink = luminance(s.color) > 0.45 ? "#0B2D5B" : "#FFFFFF";
    [scene, form].forEach(function (el) {
      el.style.setProperty("--c", s.color);
      el.style.setProperty("--ink", ink);
    });
    scene.style.setProperty("--w", s.weight);
    scene.setAttribute("data-type", s.type);
    scene.setAttribute("data-bg", s.bg);

    colorLabel.textContent = s.type === "box" ? "لون اللوحة" : s.type === "halo" ? "لون الإضاءة" : "لون الحروف";
    colorName.textContent = s.isCustom ? s.colorName + " " + s.color : s.colorName;
    bgName.textContent = s.bgName;
    customRadio.closest(".t-swatch").style.setProperty("--sw", s.color);

    /* وصف المعاينة لقارئ الشاشة */
    scene.setAttribute("aria-label",
      "معاينة تقريبية: " + shown + (s.sub ? "، " + s.sub : "") + "، " + TYPES[s.type].label +
      " باللون " + s.colorName + " على خلفية " + s.bgName + "، " + (isNight ? "ليلاً" : "نهاراً"));

    /* تنبيه الوضوح (الحروف ذات الإضاءة الخلفية داكنة دائماً فلا يلزمها) */
    var faceColor = s.type === "box" ? null : s.color;
    hint.hidden = !faceColor || s.type === "halo" || contrast(faceColor, BG_BASE[s.bg]) >= 1.7;

    /* ربط طلب عرض السعر بالخدمة المناسبة */
    quoteLink.href = "quote.html?service=" + encodeURIComponent(TYPES[s.type].service);

    fitText();

    if (lastType !== null && lastType !== s.type && isNight) powerOn();
    lastType = s.type;

    save(s);
  }

  /* تشغيل اللوحة عند الانتقال إلى الليل أو تغيير النوع */
  var powerTimer;
  function powerOn() {
    if (reduceMotion.matches) return;
    scene.classList.remove("is-powering");
    void scene.offsetWidth; // إعادة تشغيل الحركة
    scene.classList.add("is-powering");
    clearTimeout(powerTimer);
    powerTimer = setTimeout(function () { scene.classList.remove("is-powering"); }, 1300);
  }

  function setTime(night, animate) {
    isNight = night;
    scene.classList.toggle("is-night", night);
    timeBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", String((b.getAttribute("data-time") === "night") === night));
    });
    if (night && animate) powerOn();
    render();
  }

  /* ---------- حفظ الاختيارات أثناء الجلسة ---------- */
  function save(s) {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({
        name: nameInput.value, sub: subInput.value, type: s.type,
        color: s.isCustom ? "custom" : s.color, custom: customInput.value,
        bg: s.bg, weight: s.weight, city: s.city, night: isNight
      }));
    } catch (e) { /* التخزين غير متاح */ }
  }
  function pick(name, value) {
    var el = form.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) el.checked = true;
  }
  function restore() {
    var data;
    try { data = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null"); } catch (e) { data = null; }
    if (!data) return;
    nameInput.value = data.name || "";
    subInput.value = data.sub || "";
    if (/^#[0-9a-f]{6}$/i.test(data.custom || "")) customInput.value = data.custom;
    pick("type", data.type);
    pick("color", data.color);
    pick("bg", data.bg);
    pick("weight", data.weight);
    if (data.city) pick("city", data.city);
    if (data.night === false) isNight = false;
  }

  /* ---------- رسالة واتساب ---------- */
  function buildMessage(s) {
    var lines = [
      "السلام عليكم، جرّبت أداة \"صمّم لوحتك\" في موقعكم وأرغب بعرض سعر لهذه اللوحة:",
      "",
      "• اسم المحل: " + s.name
    ];
    if (s.sub) lines.push("• السطر الثاني: " + s.sub);
    lines.push(
      "• نوع اللوحة: " + TYPES[s.type].label,
      "• لون " + (s.type === "box" ? "اللوحة" : s.type === "halo" ? "الإضاءة" : "الحروف") + ": " + s.colorName + (s.isCustom ? " (" + s.color + ")" : ""),
      "• خلفية اللوحة: " + s.bgName,
      "• سماكة الحروف: " + s.weightName
    );
    if (s.city) lines.push("• المدينة: " + s.city);
    lines.push("", "سأرسل صورة واجهة المحل في هذه المحادثة.");
    return lines.join("\n");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var s = getState();
    if (s.name.length < 2) {
      nameError.textContent = "اكتب اسم المحل أولاً حتى نعرف ما الذي سنصممه.";
      nameInput.setAttribute("aria-invalid", "true");
      nameInput.setAttribute("aria-describedby", "t-name-error");
      nameInput.focus();
      return;
    }
    var url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(buildMessage(s));
    var win = window.open(url, "_blank", "noopener");
    if (!win) window.location.href = url;
  });

  /* ---------- الأحداث ---------- */
  nameInput.addEventListener("input", function () {
    if (nameError.textContent && clean(nameInput.value).length >= 2) {
      nameError.textContent = "";
      nameInput.removeAttribute("aria-invalid");
    }
  });
  form.addEventListener("input", render);
  form.addEventListener("change", render);

  /* اختيار لون مخصص يحدد دائرته تلقائياً */
  customInput.addEventListener("input", function () { customRadio.checked = true; render(); });
  customInput.addEventListener("click", function () { customRadio.checked = true; render(); });

  timeBtns.forEach(function (b) {
    b.addEventListener("click", function () { setTime(b.getAttribute("data-time") === "night", true); });
  });

  document.getElementById("t-reset").addEventListener("click", function () {
    form.reset();
    customInput.value = "#8A5CFF";
    nameError.textContent = "";
    nameInput.removeAttribute("aria-invalid");
    try { sessionStorage.removeItem(STORE_KEY); } catch (e) { /* */ }
    setTime(true, true);
    nameInput.focus();
  });

  if ("ResizeObserver" in window) {
    new ResizeObserver(function () { fitText(); }).observe(scene);
  } else {
    window.addEventListener("resize", fitText);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitText);

  /* ---------- البدء ---------- */
  restore();
  document.documentElement.classList.add("tool-ready");
  setTime(isNight, false);
})();
