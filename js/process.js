/* =========================================================
   واسم ساين — صفحة كيف نعمل (process.html)
   خط المراحل يرتسم مع التمرير، وكل مرحلة تضيء عند وصول الخط إليها.
   بدون JavaScript أو مع تقليل الحركة: الخط كامل وكل المراحل مضاءة.
   ========================================================= */
(function () {
  "use strict";

  var timeline = document.getElementById("timeline");
  if (!timeline) return;

  var track = timeline.querySelector(".timeline__track");
  var fill = document.getElementById("timeline-fill");
  var nodes = timeline.querySelectorAll(".stage__node");
  var stages = timeline.querySelectorAll("[data-stage]");

  // الخط يمتد من مركز أول مرحلة إلى مركز آخر مرحلة
  function sizeTrack() {
    if (nodes.length < 2) return;
    var first = nodes[0].getBoundingClientRect();
    var last = nodes[nodes.length - 1].getBoundingClientRect();
    track.style.bottom = "auto";
    track.style.height = Math.max(0, (last.top + last.height / 2) - (first.top + first.height / 2)) + "px";
  }
  sizeTrack();

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canAnimate = !reduceMotion && typeof window.gsap !== "undefined" && window.ScrollTrigger;

  var refresh = function () { sizeTrack(); if (canAnimate) ScrollTrigger.refresh(); };
  window.addEventListener("resize", refresh);
  // فتح التفاصيل يغيّر الأطوال، فنعيد الحساب
  timeline.querySelectorAll("details").forEach(function (d) { d.addEventListener("toggle", refresh); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

  if (!canAnimate) return;

  gsap.registerPlugin(ScrollTrigger);
  timeline.classList.add("timeline--live");

  gsap.fromTo(fill, { scaleY: 0 }, {
    scaleY: 1, ease: "none",
    scrollTrigger: { trigger: track, start: "top 65%", end: "bottom 65%", scrub: 0.3 }
  });

  stages.forEach(function (stage) {
    ScrollTrigger.create({
      trigger: stage.querySelector(".stage__node"),
      start: "center 65%",
      onEnter: function () { stage.classList.add("is-lit"); },
      onLeaveBack: function () { stage.classList.remove("is-lit"); }
    });
  });
})();
