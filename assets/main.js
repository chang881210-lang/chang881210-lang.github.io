// 머니등대 — 최소한의 동작만 담은 스크립트
(function () {
  "use strict";

  // 모바일 메뉴
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.tagName === "A") {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // 카테고리 필터
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip[data-filter]"));
  var cards = Array.prototype.slice.call(document.querySelectorAll("#post-list .card"));
  var empty = document.getElementById("empty-state");

  function applyFilter(slug, push) {
    var shown = 0;
    cards.forEach(function (card) {
      var match = slug === "all" || card.getAttribute("data-cat") === slug;
      card.hidden = !match;
      if (match) shown += 1;
    });
    chips.forEach(function (chip) {
      var on = chip.getAttribute("data-filter") === slug;
      chip.classList.toggle("is-active", on);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (empty) empty.hidden = shown !== 0;

    if (push && window.history && window.history.replaceState) {
      var url = window.location.pathname + (slug === "all" ? "" : "?cat=" + slug);
      window.history.replaceState(null, "", url);
    }
  }

  if (chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        applyFilter(chip.getAttribute("data-filter"), true);
      });
    });

    var initial = new URLSearchParams(window.location.search).get("cat");
    if (initial) {
      applyFilter(initial, false);
    }
  }

  // 읽기 진행 표시
  var bar = document.getElementById("reading-progress");
  var article = document.querySelector(".article-body");
  if (bar && article) {
    var update = function () {
      var rect = article.getBoundingClientRect();
      var total = rect.height - window.innerHeight;
      var passed = Math.min(Math.max(-rect.top, 0), Math.max(total, 0));
      var ratio = total > 0 ? passed / total : 0;
      bar.style.width = Math.min(100, Math.max(0, passed <= 0 ? 0 : ratio * 100)) + "%";
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }
})();
