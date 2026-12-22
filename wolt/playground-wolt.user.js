// ==UserScript==
// @name         Playground x Wolt
// @namespace    https://tal373.github.io/playground-app/
// @version      0.1.1
// @description  Ticks the extras Playground picked for a dish. Never adds to the basket, never orders.
// @match        https://wolt.com/*
// @run-at       document-idle
// @inject-into  content
// @grant        none
// ==/UserScript==
(function () {
  "use strict";
  // item id -> [group title, option name], Hebrew menu text exactly as on Wolt
  var DISH = {
    "c5874e8e3641381558ad0516": [
      ["בחרו בסיס", "אורז יסמין לבן"],
      ["בחרו בסיס", "קינואה אדומה"],
      ["בחרו תוספת", "אנטיפסטי עונתי"],
      ["בחרו רוטב", "סויה שנחאי"],
      ["בחרו תוספת חלבון בתשלום", "חזה עוף"]
    ]
  };
  var CTRL = "input[type=checkbox],input[type=radio],[role=checkbox],[role=radio]";
  var done = "", busy = false;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var id = function () { var m = location.pathname.match(/itemid-([0-9a-f]{24})/); return m ? m[1] : ""; };
  function box(pick) {
    return [].slice.call(document.querySelectorAll("[role=dialog],dialog")).find(function (x) { return x.textContent.indexOf(pick[0][0]) > -1; });
  }
  function control(d, g, o) {
    var w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT), inG = false, t;
    while ((t = w.nextNode())) {
      var v = t.textContent.trim();
      if (v === g) inG = true;
      else if (inG && v === o) {
        var b = t.parentElement;
        while (b && b !== d && !b.querySelector(CTRL)) b = b.parentElement;
        return b && b !== d ? b.querySelector(CTRL) : null;
      }
    }
    return null;
  }
  var on = function (c) { return c.checked === true || c.getAttribute("aria-checked") === "true"; };
  function note(text, ok) {
    var n = document.getElementById("pg-note") || document.body.appendChild(document.createElement("div"));
    n.id = "pg-note"; n.dir = "rtl"; n.setAttribute("role", "status"); n.textContent = text;
    n.style.cssText = "position:fixed;z-index:2147483647;top:calc(12px + env(safe-area-inset-top));left:16px;right:16px;padding:12px 16px;border-radius:12px;font:600 15px/1.4 system-ui;color:#fff;text-align:center;pointer-events:none;background:" + (ok ? "#07111F" : "#A33");
    setTimeout(function () { n.remove(); }, 6000);
  }
  async function run() {
    var i = id(), pick = DISH[i];
    if (!pick) { done = ""; return; }
    if (busy || done === i) return;
    var d = box(pick); if (!d) return;
    busy = true;
    var miss = [];
    for (var k = 0; k < pick.length; k++) {
      var c = control(d, pick[k][0], pick[k][1]);
      if (!c) { miss.push(pick[k][1]); continue; }
      if (!on(c)) { c.click(); await wait(300); c = control(d, pick[k][0], pick[k][1]) || c; }
      if (!on(c)) miss.push(pick[k][1]);
    }
    done = i; busy = false;
    note(miss.length ? "לא סומן: " + miss.join(", ") + ". לסמן ידנית" : "הכול סומן לפי התכנית שלך. לבדוק ולהוסיף להזמנה", !miss.length);
  }
  setInterval(run, 700);
})();
