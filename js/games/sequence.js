/* CodeQuest game — Sequence Sorter: rebuild algorithms in the right order */
(function () {
  const CQ = (window.CQ = window.CQ || {});

  const ROUNDS = [
    {
      name: "Find the largest number",
      brief: "You have a list of numbers. Put the steps that find the biggest one in the right order.",
      hint: "What do you need before you can start comparing numbers?",
      steps: [
        "Start with the first number as the current maximum",
        "Look at the next number in the list",
        "If it is bigger than the maximum, remember it instead",
        "Repeat until every number has been checked",
        "Return the maximum"
      ]
    },
    {
      name: "Is it a palindrome?",
      brief: "A palindrome reads the same forwards and backwards. Order the check.",
      hint: "Comparing letters only makes sense once the two pointers are set up.",
      steps: [
        "Convert the word to lowercase",
        "Point left at the first letter and right at the last",
        "If the letters differ, return false",
        "Move left forward and right backward, then repeat",
        "If the pointers meet, return true"
      ]
    },
    {
      name: "Binary search",
      brief: "Find a value in a sorted list by halving the search space each time.",
      hint: "You cannot pick a middle element before you know the bounds.",
      steps: [
        "Set low to 0 and high to the last index",
        "While low is at or below high, find the middle index",
        "If the middle value equals the target, return it",
        "If the middle value is too small, move low above it",
        "Otherwise move high below it",
        "The target is not in the list"
      ]
    },
    {
      name: "Swap two variables",
      brief: "Swap the values of a and b without losing either one.",
      hint: "If you overwrite a first, it is gone — unless you saved it somewhere.",
      steps: [
        "Store the value of a in a temporary variable",
        "Copy the value of b into a",
        "Copy the temporary value into b",
        "Done — a and b have swapped"
      ]
    },
    {
      name: "FizzBuzz",
      brief: "Print numbers 1 to 100, replacing multiples of 3 and 5 with words.",
      hint: "Which check has to come first so that 'FizzBuzz' is never missed?",
      steps: [
        "Loop over the numbers from 1 to 100",
        "If the number is divisible by both 3 and 5, print 'FizzBuzz'",
        "Else if it is divisible by 3, print 'Fizz'",
        "Else if it is divisible by 5, print 'Buzz'",
        "Otherwise print the number itself"
      ]
    }
  ];

  CQ.games = CQ.games || {};

  CQ.games.sequence = {
    id: "sequence",
    title: "Sequence Sorter",
    tagline: "Logic · Algorithms",
    blurb: "Rebuild classic algorithms by putting their steps in exactly the right order.",
    icon: "🧩",
    color: "mint",
    cats: ["logic", "algorithms"],
    xp: 60,

    mount(root, api) {
      let round = 0;
      let mistakes = 0;
      let roundMistakes = 0;
      let placed = [];
      let bank = [];
      let solved = false;

      function startRound() {
        const data = ROUNDS[round];
        roundMistakes = 0;
        placed = [];
        bank = CQ.shuffle(data.steps.map((text, id) => ({ text, id })));
        if (bank.length > 1 && bank.every((step, i) => step.id === i)) {
          bank.reverse();
        }
        solved = false;
        render();
        api.progress(round, ROUNDS.length);
      }

      function makeChip(step, inAnswer) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "step-chip" + (inAnswer ? " in-answer" : "");
        const num = inAnswer ? placed.findIndex((p) => p.id === step.id) + 1 : 0;
        btn.innerHTML =
          (inAnswer ? '<span class="step-num">' + num + "</span>" : "") +
          "<span>" + CQ.escapeHTML(step.text) + "</span>";
        btn.addEventListener("click", () => {
          if (solved) return;
          if (inAnswer) {
            placed = placed.filter((p) => p.id !== step.id);
          } else {
            placed.push(step);
          }
          CQ.sfx.tap();
          render();
        });
        return btn;
      }

      function render() {
        const data = ROUNDS[round];
        root.innerHTML =
          '<div class="round-pill">Challenge ' + (round + 1) + " / " + ROUNDS.length + "</div>" +
          '<h3 class="game-title">' + CQ.escapeHTML(data.name) + "</h3>" +
          '<p class="game-brief">' + CQ.escapeHTML(data.brief) + "</p>" +
          '<div class="seq-label"><span>Your order</span><span class="seq-count">' +
          placed.length + "/" + data.steps.length + "</span></div>" +
          '<div class="answer-zone" id="seq-answer"></div>' +
          '<div class="seq-label" style="margin-top:16px"><span>Available steps</span>' +
          '<span class="seq-count">tap to add</span></div>' +
          '<div class="bank" id="seq-bank"></div>' +
          '<div class="feedback" id="seq-feedback"></div>' +
          '<div class="game-actions" id="seq-actions">' +
          '<button class="btn btn-ghost" type="button" id="seq-clear"' +
          (placed.length ? "" : " disabled") + ">Clear</button>" +
          '<button class="btn btn-primary" type="button" id="seq-check"' +
          (placed.length === data.steps.length ? "" : " disabled") +
          ">Check order</button></div>";

        const answer = root.querySelector("#seq-answer");
        if (placed.length) {
          placed.forEach((step) => answer.appendChild(makeChip(step, true)));
        } else {
          answer.innerHTML = '<p class="placeholder">Tap the steps below in the order they should run.</p>';
        }

        const bankEl = root.querySelector("#seq-bank");
        const remaining = bank.filter((step) => !placed.some((p) => p.id === step.id));
        if (remaining.length) {
          remaining.forEach((step) => bankEl.appendChild(makeChip(step, false)));
        } else {
          bankEl.innerHTML = '<p class="placeholder">All steps placed — check your order.</p>';
        }

        root.querySelector("#seq-clear").addEventListener("click", () => {
          if (solved) return;
          placed = [];
          CQ.sfx.tap();
          render();
        });

        const check = root.querySelector("#seq-check");
        check.addEventListener("click", onCheck);
      }

      function onCheck() {
        const data = ROUNDS[round];
        const correct = placed.every((step, i) => step.id === i);
        const feedback = root.querySelector("#seq-feedback");
        const zone = root.querySelector("#seq-answer");

        if (!correct) {
          roundMistakes += 1;
          mistakes += 1;
          CQ.sfx.bad();
          zone.classList.add("shake");
          setTimeout(() => zone.classList.remove("shake"), 460);
          feedback.className = "feedback is-bad";
          feedback.textContent = "Not quite. " + data.hint;
          return;
        }

        solved = true;
        const gain = Math.max(4, 10 - roundMistakes * 2);
        api.award(gain);
        zone.classList.add("is-correct");
        CQ.$$(".step-chip", root).forEach((chip) => chip.classList.add("is-locked"));
        feedback.className = "feedback is-good";
        feedback.textContent = "Correct — that is the right order. +" + gain + " XP";

        const last = round === ROUNDS.length - 1;
        const actions = root.querySelector("#seq-actions");
        actions.innerHTML =
          '<button class="btn btn-primary" type="button" id="seq-next">' +
          (last ? "See results" : "Next challenge") + " →</button>";
        const next = root.querySelector("#seq-next");
        next.focus({ preventScroll: true });
        next.addEventListener("click", () => {
          CQ.sfx.tap();
          if (last) {
            finish();
          } else {
            round += 1;
            startRound();
          }
        });
      }

      function finish() {
        api.complete({ bonus: 20, mistakes });
        api.progress(ROUNDS.length, ROUNDS.length);
        root.innerHTML = "";
        root.appendChild(
          CQ.resultView({
            emoji: "🧩",
            title: "Algorithms sorted!",
            subtitle: "You rebuilt five classic routines step by step. That is exactly how programmers reason about code.",
            stats: [
              { value: ROUNDS.length + "/" + ROUNDS.length, label: "challenges" },
              { value: mistakes, label: "mistakes" },
              { value: "+20", label: "bonus XP" }
            ],
            api,
            onReplay: () => CQ.openGame("sequence")
          })
        );
      }

      startRound();
    }
  };
})();
