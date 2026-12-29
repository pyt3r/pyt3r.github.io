(function () {
  var STORAGE_KEY = "homeIntroPlayed";
  var JSON_TEXT = [
    "{",
    '  "name": "Peter B",',
    '  "focus": [',
    '    "ai-assisted software engineering",',
    '    "robust SDLCs",',
    '    "quant development"',
    "  ],",
    '  "currently": "building tools for developers and modelers at a large bank"',
    "};"
  ].join("\n");

  var root = document.documentElement;
  var consoleEl = document.querySelector(".json-console");
  var fileEl = document.querySelector(".json-console-file");
  var bodyEl = document.querySelector(".json-console-body");
  var codeEl = bodyEl && bodyEl.querySelector("code");
  var footEl = document.querySelector(".json-console-foot");
  var linksEl = document.querySelector(".home-links");

  if (!consoleEl || !fileEl || !bodyEl || !codeEl || !footEl || !linksEl) {
    root.classList.remove("home-intro-pending");
    return;
  }

  var finished = {
    file: fileEl.textContent,
    label: consoleEl.getAttribute("aria-label"),
    code: codeEl.innerHTML,
    foot: footEl.innerHTML
  };

  var skipped = false;
  var finishedOnce = false;
  var timer = 0;
  var cursor = document.createElement("span");
  cursor.className = "home-cursor";
  cursor.setAttribute("aria-hidden", "true");

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function alreadyPlayed() {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function markPlayed() {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch (e) {}
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      if (skipped) {
        resolve();
        return;
      }
      timer = window.setTimeout(resolve, ms);
    });
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function highlightJson(src) {
    var html = "";
    var i = 0;
    while (i < src.length) {
      var ch = src.charAt(i);
      if (ch === '"') {
        var end = i + 1;
        while (end < src.length && src.charAt(end) !== '"') {
          end += 1;
        }
        if (end < src.length) {
          end += 1;
        }
        var token = src.slice(i, end);
        var after = src.slice(end).match(/^\s*:/);
        var cls = after ? "json-key" : "json-string";
        html += '<span class="' + cls + '">' + escapeHtml(token) + "</span>";
        i = end;
        continue;
      }
      if ("{}[]:,".indexOf(ch) !== -1 || ch === ";") {
        html += '<span class="json-punct">' + escapeHtml(ch) + "</span>";
        i += 1;
        continue;
      }
      html += escapeHtml(ch);
      i += 1;
    }
    return html;
  }

  function setBodyHtml(html) {
    codeEl.innerHTML = html;
    codeEl.appendChild(cursor);
  }

  function vimView(typed) {
    var lines = typed.split("\n").length;
    var html = highlightJson(typed);
    var extra = Math.max(0, 8 - lines);
    var n;
    for (n = 0; n < extra; n += 1) {
      html += '\n<span class="vim-tilde">~</span>';
    }
    setBodyHtml(html);
  }

  function typeChars(text, ms, render) {
    return new Promise(function (resolve) {
      var i = 0;
      function tick() {
        if (skipped) {
          resolve();
          return;
        }
        i += 1;
        render(text.slice(0, i));
        if (i >= text.length) {
          resolve();
          return;
        }
        timer = window.setTimeout(tick, ms);
      }
      tick();
    });
  }

  function showFinished() {
    if (finishedOnce) {
      return;
    }
    finishedOnce = true;
    skipped = true;
    window.clearTimeout(timer);
    fileEl.textContent = finished.file;
    consoleEl.setAttribute("aria-label", finished.label);
    codeEl.innerHTML = finished.code;
    footEl.innerHTML = finished.foot;
    consoleEl.classList.remove("is-playing");
    root.classList.remove("home-intro-pending");
    linksEl.classList.add("is-ready");
    markPlayed();
    document.removeEventListener("click", onSkip, true);
    document.removeEventListener("keydown", onSkip, true);
    document.removeEventListener("touchstart", onSkip, true);
  }

  function onSkip(event) {
    if (event.type === "keydown" && (event.key === "Tab" || event.key === "Shift")) {
      return;
    }
    showFinished();
  }

  function play() {
    consoleEl.classList.add("is-playing");
    consoleEl.setAttribute("aria-label", "Terminal");
    fileEl.textContent = "~";
    footEl.innerHTML = "<span>zsh</span>";
    setBodyHtml("$ ");

    document.addEventListener("click", onSkip, true);
    document.addEventListener("keydown", onSkip, true);
    document.addEventListener("touchstart", onSkip, true);

    return wait(220)
      .then(function () {
        return typeChars("vim about-me.json", 42, function (typed) {
          setBodyHtml("$ " + escapeHtml(typed));
        });
      })
      .then(function () {
        return wait(260);
      })
      .then(function () {
        fileEl.textContent = "about-me.json";
        footEl.innerHTML = '<span class="json-console-mode">-- INSERT --</span><span>about-me.json</span>';
        vimView("");
        return wait(180);
      })
      .then(function () {
        return typeChars(JSON_TEXT, 11, vimView);
      })
      .then(function () {
        return wait(220);
      })
      .then(function () {
        footEl.innerHTML = '<span class="json-console-mode">:</span><span>about-me.json</span>';
        return typeChars("wq", 70, function (typed) {
          footEl.innerHTML =
            '<span class="json-console-mode">:' +
            escapeHtml(typed) +
            "</span><span>about-me.json</span>";
        });
      })
      .then(function () {
        return wait(180);
      })
      .then(function () {
        footEl.innerHTML =
          '<span class="json-console-mode">"about-me.json" written</span><span>UTF-8</span>';
        return wait(420);
      })
      .then(function () {
        showFinished();
      });
  }

  if (prefersReducedMotion() || alreadyPlayed() || !root.classList.contains("home-intro-pending")) {
    showFinished();
    return;
  }

  play();
})();
