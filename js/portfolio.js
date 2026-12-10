/* =========================================================
   واسم ساين — معرض الأعمال (portfolio.html)
   يقرأ الأعمال من js/works.js (window.WASM_WORKS).
   يعمل بشكل سليم والمصفوفة فارغة: تظهر رسالة "نجهّز صور أعمالنا".
   ========================================================= */
(function () {
  "use strict";

  var TYPES = [
    { key: "signs", label: "لوحات مضيئة" },
    { key: "letters", label: "حروف بارزة" },
    { key: "facades", label: "واجهات" },
    { key: "identity", label: "هوية" },
    { key: "print", label: "طباعة" }
  ];
  var typeLabel = {};
  TYPES.forEach(function (t) { typeLabel[t.key] = t.label; });

  var grid = document.getElementById("works-grid");
  var filterBar = document.getElementById("works-filter");
  var empty = document.getElementById("works-empty");
  var status = document.getElementById("works-status");
  var baSection = document.getElementById("ba-section");
  var baList = document.getElementById("ba-list");
  var viewer = document.getElementById("viewer");
  if (!grid) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // تجاهل أي عنصر ناقص البيانات بدل أن يكسر الصفحة
  var works = (Array.isArray(window.WASM_WORKS) ? window.WASM_WORKS : []).filter(function (w) {
    return w && w.title && w.image && typeLabel[w.type];
  });

  if (!works.length) return; // تبقى رسالة "نجهّز صور أعمالنا" ظاهرة

  empty.hidden = true;

  /* ---------- أدوات ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function makeImg(src, w, alt, eager) {
    var img = el("img");
    img.src = src;
    img.alt = alt || "";
    if (w.width && w.height) { img.width = w.width; img.height = w.height; }
    img.loading = eager ? "eager" : "lazy";
    img.decoding = "async";
    return img;
  }

  function conceptTag(w) {
    return w.concept ? el("span", "tag-concept", w.conceptLabel || "تصور توضيحي") : null;
  }

  /* ---------- سلايدر قبل/بعد ---------- */
  // "قبل" يظهر في الجهة اليمنى، و"بعد" في اليسرى. التحريك بـ transform فقط.
  function makeSlider(w, eager) {
    var box = el("div", "ba");
    if (w.width && w.height) box.style.aspectRatio = w.width + " / " + w.height;

    var after = makeImg(w.image, w, w.alt, eager);
    after.className = "ba__img";

    var beforeWrap = el("div", "ba__before");
    var before = makeImg(w.before, w, "قبل: " + (w.alt || w.title), eager);
    before.className = "ba__img";
    beforeWrap.appendChild(before);

    var handle = el("div", "ba__handle");
    handle.setAttribute("aria-hidden", "true");
    handle.appendChild(el("span", "ba__knob"));

    var range = el("input", "ba__range");
    range.type = "range"; range.min = "0"; range.max = "100"; range.step = "1"; range.value = "50";
    range.dir = "ltr";
    range.setAttribute("aria-label", "مقارنة قبل وبعد: " + w.title);

    function update() {
      var p = Number(range.value);
      beforeWrap.style.transform = "translateX(" + p + "%)";
      before.style.transform = "translateX(" + (-p) + "%)";
      handle.style.transform = "translateX(" + p + "%)";
      range.setAttribute("aria-valuetext", "قبل " + (100 - p) + "٪، بعد " + p + "٪");
    }
    range.addEventListener("input", update);
    update();

    var tag = conceptTag(w);
    box.appendChild(after);
    box.appendChild(beforeWrap);
    box.appendChild(handle);
    box.appendChild(el("span", "ba__label ba__label--before", "قبل"));
    box.appendChild(el("span", "ba__label ba__label--after", "بعد"));
    if (tag) box.appendChild(tag);
    box.appendChild(range);
    return box;
  }

  /* ---------- بطاقات المعرض ---------- */
  var cards = [];
  works.forEach(function (w) {
    var li = el("li", "works-item");
    li.setAttribute("data-type", w.type);

    var btn = el("button", "work");
    btn.type = "button";
    btn.setAttribute("aria-label", "عرض " + w.title);

    var media = el("span", "work__media");
    media.appendChild(makeImg(w.image, w, w.alt));
    var tag = conceptTag(w);
    if (tag) media.appendChild(tag);
    if (w.before) media.appendChild(el("span", "work__ba", "قبل / بعد"));

    var cap = el("span", "work__cap");
    cap.appendChild(el("span", "work__type", typeLabel[w.type]));
    cap.appendChild(el("span", "work__title", w.title));
    if (w.city) cap.appendChild(el("span", "work__city", w.city));

    btn.appendChild(media);
    btn.appendChild(cap);
    btn.addEventListener("click", function () { openViewer(w, btn); });

    li.appendChild(btn);
    grid.appendChild(li);
    cards.push(li);
  });

  /* ---------- الفلتر ---------- */
  var present = TYPES.filter(function (t) { return works.some(function (w) { return w.type === t.key; }); });
  var buttons = [];

  function applyFilter(key, announce) {
    var shown = 0;
    cards.forEach(function (li) {
      var match = key === "all" || li.getAttribute("data-type") === key;
      li.hidden = !match;
      li.classList.remove("is-entering");
      if (match) {
        shown++;
        if (!reduceMotion) { void li.offsetWidth; li.classList.add("is-entering"); }
      }
    });
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filter") === key ? "true" : "false"); });
    if (announce) status.textContent = "عدد الأعمال المعروضة: " + shown;
  }

  // الفلتر يظهر فقط إذا وُجد أكثر من نوع واحد
  if (present.length > 1) {
    [{ key: "all", label: "الكل" }].concat(present).forEach(function (t) {
      var b = el("button", "chip", t.label);
      b.type = "button";
      b.setAttribute("data-filter", t.key);
      b.addEventListener("click", function () {
        applyFilter(t.key, true);
        try {
          var url = new URL(window.location.href);
          if (t.key === "all") url.searchParams.delete("type"); else url.searchParams.set("type", t.key);
          history.replaceState(null, "", url);
        } catch (e) {}
      });
      filterBar.appendChild(b);
      buttons.push(b);
    });
    filterBar.hidden = false;
  }

  var initial = "all";
  try {
    var q = new URLSearchParams(window.location.search).get("type");
    if (q && present.some(function (t) { return t.key === q; })) initial = q;
  } catch (e) {}
  applyFilter(initial, false);

  /* ---------- قسم قبل وبعد ---------- */
  var withBefore = works.filter(function (w) { return w.before; });
  if (withBefore.length && baList) {
    withBefore.forEach(function (w) {
      var fig = el("figure", "ba-item");
      fig.appendChild(makeSlider(w));
      var cap = el("figcaption", "ba-item__cap");
      cap.appendChild(el("strong", "", w.title));
      if (w.city) cap.appendChild(el("span", "", " · " + w.city));
      fig.appendChild(cap);
      baList.appendChild(fig);
    });
    baSection.hidden = false;
  }

  /* ---------- عارض الصور ---------- */
  var lastTrigger = null;

  function openViewer(w, trigger) {
    if (!viewer || typeof viewer.showModal !== "function") {
      window.open(w.image, "_blank", "noopener");
      return;
    }
    lastTrigger = trigger;
    var media = document.getElementById("viewer-media");
    media.innerHTML = "";
    if (w.before) {
      media.appendChild(makeSlider(w, true));
    } else {
      media.appendChild(makeImg(w.image, w, w.alt, true));
      var tag = conceptTag(w);
      if (tag) media.appendChild(tag);
    }
    document.getElementById("viewer-type").textContent = typeLabel[w.type] + (w.city ? " · " + w.city : "");
    document.getElementById("viewer-title").textContent = w.title;
    var desc = document.getElementById("viewer-desc");
    desc.textContent = w.description || "";
    desc.hidden = !w.description;
    viewer.showModal();
    document.documentElement.classList.add("viewer-open");
  }

  if (viewer) {
    document.getElementById("viewer-close").addEventListener("click", function () { viewer.close(); });
    // النقر على الخلفية خارج المحتوى يغلق العارض
    viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener("close", function () {
      document.documentElement.classList.remove("viewer-open");
      if (lastTrigger) lastTrigger.focus();
    });
  }
})();
