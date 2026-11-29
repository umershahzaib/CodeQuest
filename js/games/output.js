/* CodeQuest game — Output Oracle: predict what a snippet prints */
(function () {
  const CQ = (window.CQ = window.CQ || {});

  const QUESTIONS = [
    {
      code: "let x = 5;\nx += 3;\nconsole.log(x * 2);",
      options: ["16", "13", "10", "56"],
      answer: 0,
      explain: "x starts at 5, += 3 makes it 8, then 8 * 2 is 16."
    },
    {
      code: 'console.log("2" + 2);',
      options: ["4", "22", "NaN", '"2" + 2'],
      answer: 1,
      explain:
        "The + operator sees a string, so it joins instead of adding. The result is the string \"22\" — not the number 22."
    },
    {
      code: "for (let i = 0; i < 3; i++) {\n  console.log(i);\n}",
      options: ["0 1 2", "1 2 3", "0 1 2 3", "3"],
      answer: 0,
      explain:
        "The loop starts at 0 and stops before i reaches 3, so it prints 0, 1 and 2 on separate lines."
    },
    {
      code: "console.log(typeof null);",
      options: ['"null"', '"object"', '"undefined"', '"boolean"'],
      answer: 1,
      explain:
        'A famous JavaScript quirk: typeof null returns "object". It is a historical bug that was kept for compatibility.'
    },
    {
      code: "console.log(0.1 + 0.2 === 0.3);",
      options: ["true", "false", "0.3", "NaN"],
      answer: 1,
      explain:
        "Floating-point numbers are stored in binary, so 0.1 + 0.2 is 0.30000000000000004. It is close to 0.3, but not exactly equal."
    },
    {
      code: "function fact(n) {\n  if (n <= 1) return 1;\n  return n * fact(n - 1);\n}\n\nconsole.log(fact(4));",
      options: ["4", "10", "24", "120"],
      answer: 2,
      explain:
        "This is recursion. fact(4) = 4 × 3 × 2 × 1 = 24. The base case stops the chain at n <= 1."
    }
  ];

  CQ.games = CQ.games || {};

  CQ.games.output = {
    id: "output",
    title: "Output Oracle",
    tagline: "Syntax · Semantics",
    blurb: "Read a short snippet and predict exactly what it prints. Trust nothing.",
    icon: "🔮",
    color: "amber",
    cats: ["syntax", "algorithms"],
    xp: 60,

    mount(root, api) {
      let index = 0;
      let correct = 0;
      let mistakes = 0;
      let streak = 0;
      let bestStreak = 0;
      let answered = false;

      function startQuestion() {
        answered = false;
        render();
        api.progress(index, QUESTIONS.length);
      }

      function render() {
        const q = QUESTIONS[index];
        root.innerHTML =
          '<div class="bc-top"><div>' +
          '<div class="round-pill">Question ' + (index + 1) + " / " + QUESTIONS.length + "</div>" +
          '<h3 class="game-title">What does this print?</h3>' +
          "</div>" +
          '<span class="chip streak-chip" id="out-streak">🔥 ' + streak + "</span></div>" +
          '<p class="game-brief">Read the snippet carefully, then choose the exact output.</p>' +
          '<pre class="quiz-code"><code>' + CQ.escapeHTML(q.code) + "</code></pre>" +
          '<div class="options" id="out-options"></div>' +
          '<div id="out-explain"></div>' +
          '<div class="feedback" id="out-feedback"></div>' +
          '<div class="game-actions" id="out-actions"></div>';

        const options = root.querySelector("#out-options");
        q.options.forEach((option, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "option";
          btn.innerHTML =
            '<span class="opt-key">' + "ABCD"[i] + "</span>" +
            "<span>" + CQ.escapeHTML(option) + "</span>";
          btn.addEventListener("click", () => choose(i, btn));
          options.appendChild(btn);
        });
      }

      function choose(choice, btn) {
        if (answered) return;
        answered = true;

        const q = QUESTIONS[index];
        const buttons = CQ.$$(".option", root);
        buttons.forEach((b) => { b.disabled = true; });

        const feedback = root.querySelector("#out-feedback");
        const explain = root.querySelector("#out-explain");
        const streakEl = root.querySelector("#out-streak");

        if (choice === q.answer) {
          btn.classList.add("is-correct");
          correct += 1;
          streak += 1;
          bestStreak = Math.max(bestStreak, streak);
          api.award(12);
          feedback.className = "feedback is-good";
          feedback.textContent = "Correct! +12 XP";
          CQ.sfx.good();
        } else {
          btn.classList.add("is-wrong");
          buttons[q.answer].classList.add("is-correct");
          mistakes += 1;
          streak = 0;
          api.award(3);
          feedback.className = "feedback is-bad";
          feedback.textContent = "Not quite — +3 XP for giving it a go.";
          CQ.sfx.bad();
        }

        streakEl.textContent = "🔥 " + streak;
        explain.innerHTML =
          '<div class="explain-card"><strong>Why:</strong> ' +
          CQ.escapeHTML(q.explain) + "</div>";

        const last = index === QUESTIONS.length - 1;
        const actions = root.querySelector("#out-actions");
        actions.innerHTML =
          '<button class="btn btn-primary" type="button" id="out-next">' +
          (last ? "See results" : "Next question") + " →</button>";
        const next = root.querySelector("#out-next");
        next.focus({ preventScroll: true });
        next.addEventListener("click", () => {
          CQ.sfx.tap();
          if (last) {
            finish();
          } else {
            index += 1;
            startQuestion();
          }
        });
      }

      function finish() {
        api.complete({ bonus: 25, mistakes });
        api.progress(QUESTIONS.length, QUESTIONS.length);
        root.innerHTML = "";
        root.appendChild(
          CQ.resultView({
            emoji: "🔮",
            title: "The oracle has spoken!",
            subtitle: "Predicting output is how you build a mental model of a language. Keep checking your assumptions.",
            stats: [
              { value: correct + "/" + QUESTIONS.length, label: "correct" },
              { value: "×" + bestStreak, label: "best streak" },
              { value: "+25", label: "bonus XP" }
            ],
            api,
            onReplay: () => CQ.openGame("output")
          })
        );
      }

      startQuestion();
    }
  };
})();
