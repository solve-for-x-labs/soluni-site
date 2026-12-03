/* XR 장 7판: 렌즈 자리(600×600)에 b2c가 /glasses/에 올린 Meta Ray-Ban Display 웹앱을 손대지 않고 싣는다.
   보는 동안 스스로 누르고(고를 단추를 먼저 표시한 뒤 누름), 사람이 누르면 15초 멈춘다. 한 벌의 원본(지금 사이트·새 사이트 공용). */
(function () {
  // 앱마다 누를 순서: [단추(data-act[:data-arg]), 누른 뒤 기다림 ms, 단추가 나타나길 기다릴 최대 ms, 나타난 뒤 보여 줄 ms]
  var PLAN = {
    sitecheck: [["new", 1500], ["mark:pass", 1900], ["mark:pass", 1900], ["mark:fail", 1900], ["mark:pass", 1900], ["mark:na", 4200]],
    reppacer: [["ex:squat", 1600], ["start", 500], ["finish", 5000, 50000, 2500], ["home", 1500]],
    readflow: [["book:1", 1600], ["flow", 500], ["nextq", 1400, 30000], ["shelf", 1500]],
  };
  // 사이트 안 미리보기에서만: 바탕을 비우고(안경처럼 비침), 고른 단추 표시를 같은 모양으로 옮긴다.
  // 앱이 부르는 focus()는 사람이 렌즈를 만지는 중일 때만 진짜 포커스로 둔다(바깥 화면이 굴러가지 않게).
  var CSS = "html,body{background:transparent!important}button.xf{outline:3px solid #fff;outline-offset:3px}";
  function init(root) {
    if (!root || root.__xr7) return;
    root.__xr7 = true;
    var hud = root.querySelector(".xr7-hud");
    var frame = hud.querySelector("iframe");
    var tabs = Array.prototype.slice.call(root.querySelectorAll(".xr7-tab"));
    var scenes = Array.prototype.slice.call(root.querySelectorAll(".xr7-scene"));
    var say = root.querySelector(".xr7-say p");
    var sayNote = root.querySelector(".xr7-say small");
    var openA = root.querySelector(".xr7-open a");
    var autoEl = root.querySelector(".xr7-auto");
    var autoTxt = autoEl && autoEl.querySelector("span");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var cur = -1, visible = false, auto = false, paused = false, timer = 0, idleTimer = 0, step = 0, run = 0;

    var fit = function () { frame.style.transform = "scale(" + hud.clientWidth / 600 + ")"; };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(hud); else window.addEventListener("resize", fit);
    fit();
    var doc = function () { try { return frame.contentDocument; } catch (e) { return null; } };
    var mark = function (el) {
      var d = doc(); if (!d) return;
      var old = d.querySelectorAll(".xf");
      for (var i = 0; i < old.length; i++) if (old[i] !== el) old[i].classList.remove("xf");
      if (el && el.classList) el.classList.add("xf");
    };
    var setAuto = function (on) {
      auto = on && !reduce;
      if (autoEl) { autoEl.classList.toggle("off", !auto); if (autoTxt) autoTxt.textContent = auto ? autoEl.dataset.on : autoEl.dataset.off; }
      clearTimeout(timer);
      run++;
      if (auto && visible) { var r = run; timer = setTimeout(function () { next(r); }, 1200); }
    };
    var touched = function () {
      paused = true;
      setAuto(false);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { paused = false; setAuto(true); }, 15000);
    };
    var find = function (spec) {
      var d = doc(); if (!d) return null;
      var p = spec.split(":");
      return d.querySelector('button[data-act="' + p[0] + '"]' + (p[1] ? '[data-arg="' + p[1] + '"]' : ""));
    };
    // 한 걸음: 단추가 나타나길 기다렸다가(없으면 앱을 처음부터), 표시하고, 누르고, 기다린다.
    var next = function (r) {
      if (!auto || !visible || r !== run) return;
      var plan = PLAN[tabs[cur].dataset.app] || [];
      if (!plan.length) return;
      var s = plan[step % plan.length], waited = 0;
      var poll = function () {
        if (!auto || !visible || r !== run) return;
        var b = find(s[0]);
        if (!b) {
          waited += 300;
          if (waited > (s[2] || 7000)) { step = 0; reload(); return; }
          timer = setTimeout(poll, 300); return;
        }
        if (s[3] && !b.__xr7seen) { b.__xr7seen = true; timer = setTimeout(poll, s[3]); return; }
        mark(b);
        timer = setTimeout(function () {
          if (!auto || !visible || r !== run) return;
          b.click(); step++;
          timer = setTimeout(function () { next(r); }, s[1]);
        }, 650);
      };
      poll();
    };
    var reload = function () {
      try { localStorage.removeItem("sc2.run"); } catch (e) { /* 저장소 막힘: 이어서 실행 */ }
      frame.classList.remove("ready");
      clearTimeout(timer);
      frame.src = tabs[cur].dataset.url;
    };
    var load = function (i) {
      if (i === cur) return;
      cur = i; step = 0;
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      scenes.forEach(function (s, k) { s.classList.toggle("cur", k === i); });
      var t = tabs[i];
      if (say) say.textContent = t.dataset.say || "";
      if (sayNote) sayNote.textContent = t.dataset.note || "";
      if (openA) { openA.href = t.dataset.open; openA.textContent = t.dataset.open.replace(/^https?:\/\//, ""); }
      reload();
    };
    frame.addEventListener("load", function () {
      var d = doc(), w = frame.contentWindow;
      if (d && w) {
        var st = d.createElement("style"); st.textContent = CSS; d.head.appendChild(st);
        var real = w.HTMLElement.prototype.focus;
        w.HTMLElement.prototype.focus = function () { mark(this); if (d.hasFocus()) real.call(this, { preventScroll: true }); };
        d.addEventListener("focusin", function (e) { mark(e.target); });
        d.addEventListener("pointerdown", touched, true);
        d.addEventListener("keydown", function (e) { if (e.isTrusted) touched(); }, true);
        mark(d.activeElement && d.activeElement.tagName === "BUTTON" ? d.activeElement : d.querySelector("button"));
      }
      frame.classList.add("ready");
      hud.classList.remove("boot"); void hud.offsetWidth; hud.classList.add("boot");
      run++;
      if (auto && visible) { var r = run; timer = setTimeout(function () { next(r); }, 1400); }
    });
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { load(k); });
      t.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var n = (k + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
        tabs[n].focus(); load(n);
      });
    });
    // 손목 밴드 대신 쓰는 단추: 앱이 안경에서 받는 키(위·아래·Enter·Escape)를 그대로 보낸다.
    root.querySelectorAll(".xr7-pad button").forEach(function (b) {
      b.addEventListener("click", function () {
        touched();
        var w = frame.contentWindow, d = doc();
        if (!w || !d) return;
        var m = d.querySelector("button.xf");
        if (m && d.activeElement !== m) { w.focus(); m.focus(); }
        w.focus();
        w.dispatchEvent(new w.KeyboardEvent("keydown", { key: b.dataset.k, bubbles: true }));
      });
    });
    if (autoEl) autoEl.addEventListener("click", function () { if (auto) touched(); else { clearTimeout(idleTimer); paused = false; setAuto(true); } });
    var seen = function (on) {
      visible = on;
      if (on) { root.classList.add("on"); if (cur < 0) load(0); setAuto(!paused); }
      else { clearTimeout(timer); run++; }
    };
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { seen(es[0].isIntersecting); }, { rootMargin: "0px 0px -15% 0px" }).observe(hud);
    else seen(true);
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { if (es[0].isIntersecting) root.classList.add("on"); }, { threshold: 0.12 }).observe(root);
    else root.classList.add("on");
  }
  window.SfxXr = { init: init };
  var go = function () { document.querySelectorAll(".xr7").forEach(init); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
