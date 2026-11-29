/* CodeQuest game — Bug Hunter: find the one broken line */
(function () {
  const CQ = (window.CQ = window.CQ || {});

  const BUGS = [
    {
      title: "The off-by-one loop",
      lang: "JavaScript",
      hint: "Look closely at the loop condition. Which index is the last valid one?",
      lines: [
        "function sumAll(numbers) {",
        "  let total = 0;",
        "  for (let i = 0; i <= numbers.length; i++) {",
        "    total += numbers[i];",
        "  }",
        "  return total;",
        "}",
        "",
        "console.log(sumAll([1, 2, 3]));"
      ],
      bug: 2,
      explain:
        "i <= numbers.length runs one step too far. The last valid index is length - 1, so numbers[i] becomes undefined and total turns into NaN. Use i < numbers.length."
    },
    {
      title: "The accidental assignment",
      lang: "JavaScript",
      hint: "Is that line comparing two values, or storing one?",
      lines: [
        "let score = 10;",
        "",
        "if (score = 0) {",
        '  console.log("Game over");',
        "} else {",
        '  console.log("Keep playing");',
        "}"
      ],
      bug: 2,
      explain:
        "A single = assigns instead of compares. score becomes 0, the condition is falsy, and the program prints 'Keep playing'. Use === to compare."
    },
    {
      title: "The lost indentation",
      lang: "Python",
      hint: "In Python, indentation is part of the syntax — not decoration.",
      lines: [
        "def greet(name):",
        "    if name:",
        '        print("Hello, " + name)',
        "    else:",
        '    print("Hello, stranger")'
      ],
      bug: 4,
      explain:
        "The print inside else is not indented, so Python treats it as a line outside the function and raises an IndentationError. It needs four more spaces."
    },
    {
      title: "Calling a property",
      lang: "JavaScript",
      hint: "Arrays have a length property. Are you using it as a value or as a function?",
      lines: [
        'const fruits = ["apple", "banana", "cherry"];',
        "",
        "for (let i = 0; i < fruits.length(); i++) {",
        "  console.log(fruits[i]);",
        "}"
      ],
      bug: 2,
      explain:
        "length is a number, not a method. fruits.length() throws 'fruits.length is not a function'. Drop the parentheses: fruits.length."
    },
    {
      title: "The missing return",
      lang: "JavaScript",
      hint: "A function only hands back a value if you explicitly send one.",
      lines: [
        "function double(n) {",
        "  n * 2;",
        "}",
        "",
        "console.log(double(5));"
      ],
      bug: 1,
      explain:
        "The function computes n * 2 and throws the result away. Without a return statement it returns undefined, so the log prints undefined. Write return n * 2."
    },
    {
      title: "Reassigning a constant",
      lang: "JavaScript",
      hint: "Read the declaration keyword. Is that variable allowed to change?",
      lines: [
        "const total = 0;",
        "",
        "for (let i = 1; i <= 5; i++) {",
        "  total = total + i;",
        "}",
        "",
        "console.log(total);"
      ],
      bug: 3,
      explain:
        "const means the binding cannot be reassigned. The loop throws 'Assignment to constant variable'. Use let total = 0 instead."
    }
  ];

  CQ.games = CQ.games || {};

  CQ.games.bugs = {
    id: "bugs",
    title: "Bug Hunter",
    tagline: "Debugging · Syntax",
    blurb: "Read a short program and tap the single line that breaks it.",
    icon: "🐞",
    color: "rose",
    cats: ["debugging", "syntax"],
    xp: 60,

    mount(root, api) {
      let index = 0;
      let mistakes = 0;
      let wrongTries = 0;
      let selected = null;
      let solved = false;

      function startBug() {
        wrongTries = 0;
        selected = null;
        solved = false;
        render();
        api.progress(index, BUGS.length);
      }

      function render() {
        const bug = BUGS[index];
        root.innerHTML =
          '<div class="bc-top"><div>' +
          '<div class="round-pill">Bug ' + (index + 1) + " / " + BUGS.length + "</div>" +
          '<h3 class="game-title">' + CQ.escapeHTML(bug.title) + "</h3>" +
          "</div><span class=\"chip\">" + CQ.escapeHTML(bug.lang) + "</span></div>" +
          '<p class="game-brief">One line below is broken. Tap the line you think is the bug, then check your answer.</p>' +
          '<div class="code-lines" id="bug-lines" role="group" aria-label="Code lines"></div>' +
          '<div id="bug-explain"></div>' +
          '<div class="feedback" id="bug-feedback"></div>' +
          '<div class="game-actions" id="bug-actions">' +
          '<button class="btn btn-ghost" type="button" id="bug-hint">Hint</button>' +
          '<button class="btn btn-primary" type="button" id="bug-check" disabled>Check line</button>' +
          "</div>";

        const lines = root.querySelector("#bug-lines");
        bug.lines.forEach((line, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "code-line";
          btn.dataset.line = String(i);
          btn.setAttribute("aria-pressed", "false");
          btn.innerHTML =
            '<span class="ln">' + (i + 1) + "</span>" +
            '<span class="code-text">' + (CQ.escapeHTML(line) || " ") + "</span>";
          btn.addEventListener("click", () => {
            if (solved) return;
            selected = i;
            CQ.sfx.tap();
            updateSelection();
          });
          lines.appendChild(btn);
        });

        root.querySelector("#bug-hint").addEventListener("click", () => {
          const fb = root.querySelector("#bug-feedback");
          fb.className = "feedback";
          fb.textContent = "Hint: " + bug.hint;
          CQ.sfx.tap();
        });

        root.querySelector("#bug-check").addEventListener("click", check);
      }

      function updateSelection() {
        CQ.$$(".code-line", root).forEach((line) => {
          const isSelected = Number(line.dataset.line) === selected;
          line.classList.toggle("is-selected", isSelected);
          line.setAttribute("aria-pressed", isSelected ? "true" : "false");
        });
        const check = root.querySelector("#bug-check");
        if (check) check.disabled = selected === null;
      }

      function check() {
        if (selected === null || solved) return;
        const bug = BUGS[index];
        const feedback = root.querySelector("#bug-feedback");
        const chosen = root.querySelector('.code-line[data-line="' + selected + '"]');

        if (selected !== bug.bug) {
          wrongTries += 1;
          mistakes += 1;
          CQ.sfx.bad();
          if (chosen) {
            chosen.classList.add("is-wrong");
            setTimeout(() => chosen.classList.remove("is-wrong"), 700);
          }
          feedback.className = "feedback is-bad";
          feedback.textContent = "That line is fine. " + bug.hint;
          return;
        }

        solved = true;
        const gain = Math.max(4, 12 - wrongTries * 2);
        api.award(gain);

        const bugLine = root.querySelector('.code-line[data-line="' + bug.bug + '"]');
        if (bugLine) {
          bugLine.classList.remove("is-selected");
          bugLine.classList.add("is-bug");
        }
        CQ.$$(".code-line", root).forEach((line) => {
          line.disabled = true;
          line.style.cursor = "default";
        });

        feedback.className = "feedback is-good";
        feedback.textContent = "Found it! +" + gain + " XP";

        const explain = root.querySelector("#bug-explain");
        explain.innerHTML =
          '<div class="explain-card"><strong>Why:</strong> ' +
          CQ.escapeHTML(bug.explain) + "</div>";

        const last = index === BUGS.length - 1;
        const actions = root.querySelector("#bug-actions");
        actions.innerHTML =
          '<button class="btn btn-primary" type="button" id="bug-next">' +
          (last ? "See results" : "Next bug") + " →</button>";
        const next = root.querySelector("#bug-next");
        next.focus({ preventScroll: true });
        next.addEventListener("click", () => {
          CQ.sfx.tap();
          if (last) {
            finish();
          } else {
            index += 1;
            startBug();
          }
        });
      }

      function finish() {
        api.complete({ bonus: 25, mistakes });
        api.progress(BUGS.length, BUGS.length);
        root.innerHTML = "";
        root.appendChild(
          CQ.resultView({
            emoji: "🐞",
            title: "All bugs squashed!",
            subtitle: "Reading code carefully is a superpower. You just practiced it on six very common mistakes.",
            stats: [
              { value: BUGS.length + "/" + BUGS.length, label: "bugs found" },
              { value: mistakes, label: "misses" },
              { value: "+25", label: "bonus XP" }
            ],
            api,
            onReplay: () => CQ.openGame("bugs")
          })
        );
      }

      startBug();
    }
  };
})();
