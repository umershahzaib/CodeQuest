/* CodeQuest — playground: a tiny local JavaScript sandbox */
(function () {
  const CQ = (window.CQ = window.CQ || {});

  const DEFAULT_CODE = [
    "// Welcome to the playground — hit Run ▶",
    'const crew = ["Ada", "Linus", "Grace"];',
    "",
    "for (const name of crew) {",
    '  console.log("Hello, " + name + "! 👋");',
    "}",
    "",
    "function fib(n) {",
    "  return n < 2 ? n : fib(n - 1) + fib(n - 2);",
    "}",
    "",
    "const series = [0, 1, 2, 3, 4, 5, 6, 7].map(fib);",
    'console.log("Fibonacci: " + series.join(", "));'
  ].join("\n");

  const EXAMPLES = {
    hello: ['console.log("Hello, world!");', 'console.log("I am learning JavaScript.");'].join("\n"),
    fizzbuzz: [
      "for (let n = 1; n <= 20; n++) {",
      '  if (n % 15 === 0) console.log("FizzBuzz");',
      '  else if (n % 3 === 0) console.log("Fizz");',
      '  else if (n % 5 === 0) console.log("Buzz");',
      "  else console.log(n);",
      "}"
    ].join("\n"),
    fib: [
      "const memo = {};",
      "",
      "function fib(n) {",
      "  if (n < 2) return n;",
      "  if (memo[n]) return memo[n];",
      "  return (memo[n] = fib(n - 1) + fib(n - 2));",
      "}",
      "",
      "console.log(fib(20));"
    ].join("\n"),
    stars: [
      "const rows = 6;",
      "",
      "for (let i = 1; i <= rows; i++) {",
      '  console.log(" ".repeat(rows - i) + "*".repeat(i * 2 - 1));',
      "}"
    ].join("\n")
  };

  function format(value) {
    if (typeof value === "string") return value;
    if (typeof value === "undefined") return "undefined";
    if (value === null) return "null";
    if (typeof value === "function") return value.toString().split("\n")[0];
    if (typeof value === "object") {
      try {
        return JSON.stringify(value);
      } catch (err) {
        return String(value);
      }
    }
    return String(value);
  }

  CQ.initPlayground = function () {
    const codeEl = document.getElementById("pg-code");
    const outEl = document.getElementById("pg-out");
    const runBtn = document.getElementById("pg-run");
    const resetBtn = document.getElementById("pg-reset");
    const clearBtn = document.getElementById("pg-clear");
    if (!codeEl || !outEl) return;

    codeEl.value = DEFAULT_CODE;

    function writeLine(text, cls) {
      const line = document.createElement("p");
      line.className = "pg-line" + (cls ? " " + cls : "");
      line.textContent = text;
      outEl.appendChild(line);
    }

    function clearOutput() {
      outEl.innerHTML = "";
    }

    function runCode() {
      clearOutput();
      const source = codeEl.value;
      const logs = [];
      const sandboxConsole = {
        log: (...args) => logs.push({ text: args.map(format).join(" "), cls: "" }),
        info: (...args) => logs.push({ text: args.map(format).join(" "), cls: "is-info" }),
        warn: (...args) => logs.push({ text: args.map(format).join(" "), cls: "is-warn" }),
        error: (...args) => logs.push({ text: args.map(format).join(" "), cls: "is-err" })
      };

      let error = null;
      try {
        const fn = new Function("console", source);
        fn(sandboxConsole);
      } catch (err) {
        error = err;
      }

      if (!logs.length && !error) {
        const empty = document.createElement("p");
        empty.className = "pg-muted";
        empty.textContent = "(no output — try console.log something)";
        outEl.appendChild(empty);
      } else {
        logs.forEach((entry) => writeLine(entry.text, entry.cls));
      }

      if (error) {
        writeLine((error.name || "Error") + ": " + error.message, "is-err");
        CQ.sfx.bad();
      } else if (logs.length) {
        CQ.sfx.good();
      }

      const firstRun = CQ.store.state.runs === 0;
      CQ.store.recordRun();
      if (firstRun) {
        CQ.store.addXP(10);
        CQ.toast("First run!", { icon: "⌨️", text: "You earned 10 XP for trying the playground." });
      }
      CQ.checkAchievements();
    }

    runBtn.addEventListener("click", () => {
      CQ.sfx.tap();
      runCode();
    });

    resetBtn.addEventListener("click", () => {
      codeEl.value = DEFAULT_CODE;
      clearOutput();
      const hint = document.createElement("p");
      hint.className = "pg-muted";
      hint.textContent = "Press Run to see the output of your code.";
      outEl.appendChild(hint);
      CQ.sfx.tap();
    });

    clearBtn.addEventListener("click", () => {
      clearOutput();
      CQ.sfx.tap();
    });

    CQ.$$("[data-example]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.example;
        if (EXAMPLES[key]) {
          codeEl.value = EXAMPLES[key];
          clearOutput();
          CQ.sfx.tap();
          codeEl.focus();
        }
      });
    });

    codeEl.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        runCode();
      }
      if (event.key === "Tab") {
        event.preventDefault();
        const start = codeEl.selectionStart;
        const end = codeEl.selectionEnd;
        codeEl.value = codeEl.value.slice(0, start) + "  " + codeEl.value.slice(end);
        codeEl.selectionStart = codeEl.selectionEnd = start + 2;
      }
    });
  };
})();
