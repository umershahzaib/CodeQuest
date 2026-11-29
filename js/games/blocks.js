/* CodeQuest game — Block Coder: program a robot through a maze */
(function () {
  const CQ = (window.CQ = window.CQ || {});

  const DIRS = [
    [1, 0],  // 0 = right
    [0, 1],  // 1 = down
    [-1, 0], // 2 = left
    [0, -1]  // 3 = up
  ];

  const LEVELS = [
    {
      name: "First steps",
      size: 5,
      start: { x: 0, y: 4, dir: 0 },
      goal: { x: 4, y: 4 },
      walls: [],
      gems: [],
      limit: 6,
      tip: "Move forward four times to reach the flag."
    },
    {
      name: "Turn it around",
      size: 5,
      start: { x: 0, y: 4, dir: 0 },
      goal: { x: 4, y: 0 },
      walls: [],
      gems: [],
      limit: 10,
      tip: "Reach the corner, then turn left and head up."
    },
    {
      name: "Gem hunt",
      size: 5,
      start: { x: 0, y: 4, dir: 0 },
      goal: { x: 4, y: 0 },
      walls: [],
      gems: [{ x: 2, y: 4 }, { x: 4, y: 2 }],
      limit: 12,
      tip: "Collect every gem before you reach the flag."
    },
    {
      name: "The maze",
      size: 5,
      start: { x: 0, y: 4, dir: 0 },
      goal: { x: 4, y: 0 },
      walls: [{ x: 2, y: 4 }, { x: 2, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 2 }],
      gems: [],
      limit: 15,
      tip: "Walls block the obvious route. Find the gap and plan the turns."
    }
  ];

  const NAMES = { F: "Forward", L: "Turn left", R: "Turn right" };
  const ICONS = { F: "▲", L: "⟲", R: "⟳" };

  CQ.games = CQ.games || {};

  CQ.games.blocks = {
    id: "blocks",
    title: "Block Coder",
    tagline: "Logic · Algorithms",
    blurb: "Build a short program that drives a robot through a maze to the flag.",
    icon: "🤖",
    color: "violet",
    cats: ["logic", "algorithms"],
    xp: 80,

    mount(root, api) {
      let level = 0;
      let program = [];
      let robot = { x: 0, y: 0, dir: 0 };
      let gems = new Set();
      let running = false;
      let levelDone = false;
      let crashes = 0;
      let alive = true;

      const key = (x, y) => x + "," + y;

      root.innerHTML =
        '<div class="bc-top"><div>' +
        '<div class="round-pill" id="bc-pill">Level 1 / 4</div>' +
        '<h3 id="bc-name">First steps</h3>' +
        '</div><div class="bc-stats"><span class="chip" id="bc-crashes">Crashes: 0</span></div></div>' +
        '<p class="bc-tip" id="bc-tip"></p>' +
        '<div class="bc-layout">' +
        '<div class="bc-stage">' +
        '<div class="bc-grid" id="bc-grid" style="--size:5" aria-label="Maze grid"></div>' +
        '<div class="bc-msg" id="bc-msg">Build a program, then press Run.</div>' +
        "</div>" +
        '<div class="bc-side">' +
        '<div class="bc-palette">' +
        '<button class="pal-btn" type="button" data-cmd="F" title="Move one cell forward">' +
        ICONS.F + "<span>Forward</span></button>" +
        '<button class="pal-btn" type="button" data-cmd="L" title="Rotate left">' +
        ICONS.L + "<span>Left</span></button>" +
        '<button class="pal-btn" type="button" data-cmd="R" title="Rotate right">' +
        ICONS.R + "<span>Right</span></button>" +
        "</div>" +
        '<div class="seq-label"><span>Program</span><span class="seq-count" id="bc-count">0/6</span></div>' +
        '<div class="program" id="bc-program"></div>' +
        '<div class="game-actions">' +
        '<button class="btn btn-ghost" type="button" id="bc-clear">Clear</button>' +
        '<button class="btn btn-primary" type="button" id="bc-run">▶ Run</button>' +
        "</div></div></div>";

      const gridEl = root.querySelector("#bc-grid");
      const progEl = root.querySelector("#bc-program");
      const countEl = root.querySelector("#bc-count");
      const msgEl = root.querySelector("#bc-msg");
      const pillEl = root.querySelector("#bc-pill");
      const nameEl = root.querySelector("#bc-name");
      const tipEl = root.querySelector("#bc-tip");
      const crashEl = root.querySelector("#bc-crashes");
      const runBtn = root.querySelector("#bc-run");
      const clearBtn = root.querySelector("#bc-clear");

      function isWall(x, y) {
        return LEVELS[level].walls.some((w) => w.x === x && w.y === y);
      }

      function setMsg(text, tone) {
        msgEl.textContent = text;
        msgEl.className = "bc-msg" + (tone ? " is-" + tone : "");
      }

      function drawGrid() {
        const lvl = LEVELS[level];
        gridEl.style.setProperty("--size", lvl.size);
        gridEl.innerHTML = "";
        for (let y = 0; y < lvl.size; y++) {
          for (let x = 0; x < lvl.size; x++) {
            const cell = document.createElement("div");
            cell.className = "bc-cell";
            if (isWall(x, y)) cell.classList.add("is-wall");
            if (lvl.goal.x === x && lvl.goal.y === y) cell.classList.add("is-goal");
            if (gems.has(key(x, y))) {
              const gem = document.createElement("span");
              gem.className = "gem";
              gem.textContent = "◆";
              cell.appendChild(gem);
            }
            if (robot.x === x && robot.y === y) {
              const bot = document.createElement("span");
              bot.className = "robot";
              bot.textContent = "▲";
              bot.style.transform = "rotate(" + (robot.dir * 90 + 90) + "deg)";
              cell.appendChild(bot);
            }
            gridEl.appendChild(cell);
          }
        }
      }

      function renderProgram() {
        const lvl = LEVELS[level];
        progEl.innerHTML = "";
        if (!program.length) {
          progEl.innerHTML = '<p class="placeholder">Add commands…</p>';
        }
        program.forEach((cmd, i) => {
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "prog-chip";
          chip.title = "Remove command";
          chip.innerHTML =
            '<span class="prog-idx">' + (i + 1) + "</span>" +
            '<span class="prog-ico">' + ICONS[cmd] + "</span>" +
            '<span class="prog-name">' + NAMES[cmd] + "</span>";
          chip.addEventListener("click", () => {
            if (running || levelDone) return;
            program.splice(i, 1);
            CQ.sfx.tap();
            renderProgram();
            drawGrid();
          });
          progEl.appendChild(chip);
        });

        countEl.textContent = program.length + "/" + lvl.limit;
        CQ.$$(".pal-btn", root).forEach((btn) => {
          btn.disabled = running || levelDone || program.length >= lvl.limit;
        });
        clearBtn.disabled = running || levelDone || !program.length;
        runBtn.disabled = running;
        runBtn.textContent = running
          ? "Running…"
          : levelDone
            ? level === LEVELS.length - 1
              ? "See results →"
              : "Next level →"
            : "▶ Run";
      }

      function startLevel() {
        const lvl = LEVELS[level];
        levelDone = false;
        running = false;
        program = [];
        robot = { x: lvl.start.x, y: lvl.start.y, dir: lvl.start.dir };
        gems = new Set(lvl.gems.map((g) => key(g.x, g.y)));
        pillEl.textContent = "Level " + (level + 1) + " / " + LEVELS.length;
        nameEl.textContent = lvl.name;
        tipEl.textContent = lvl.tip;
        crashEl.textContent = "Crashes: " + crashes;
        setMsg("Build a program, then press Run.", "");
        drawGrid();
        renderProgram();
        api.progress(level, LEVELS.length);
      }

      root.querySelectorAll(".pal-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (running || levelDone) return;
          if (program.length >= LEVELS[level].limit) return;
          program.push(btn.dataset.cmd);
          CQ.sfx.pop();
          renderProgram();
          drawGrid();
        });
      });

      clearBtn.addEventListener("click", () => {
        if (running || levelDone) return;
        program = [];
        CQ.sfx.tap();
        renderProgram();
      });

      runBtn.addEventListener("click", () => {
        if (levelDone) {
          advance();
        } else {
          run();
        }
      });

      function advance() {
        if (!levelDone) return;
        if (level >= LEVELS.length - 1) {
          finish();
          return;
        }
        level += 1;
        CQ.sfx.tap();
        startLevel();
      }

      async function run() {
        if (running || levelDone) return;
        const lvl = LEVELS[level];
        if (!program.length) {
          setMsg("Add a few commands first.", "bad");
          CQ.sfx.bad();
          return;
        }

        running = true;
        robot = { x: lvl.start.x, y: lvl.start.y, dir: lvl.start.dir };
        gems = new Set(lvl.gems.map((g) => key(g.x, g.y)));
        drawGrid();
        renderProgram();
        setMsg("Running…", "");

        let crashed = false;
        for (let i = 0; i < program.length; i++) {
          if (!alive) return;
          const cmd = program[i];

          if (cmd === "F") {
            const [dx, dy] = DIRS[robot.dir];
            const nx = robot.x + dx;
            const ny = robot.y + dy;
            if (nx < 0 || ny < 0 || nx >= lvl.size || ny >= lvl.size || isWall(nx, ny)) {
              crashed = true;
              crashes += 1;
              crashEl.textContent = "Crashes: " + crashes;
              setMsg("💥 Crash! Something is in the way. Try a different route.", "bad");
              CQ.sfx.bad();
              robot = { x: lvl.start.x, y: lvl.start.y, dir: lvl.start.dir };
              await CQ.sleep(650);
              if (!alive) return;
              drawGrid();
              break;
            }
            robot.x = nx;
            robot.y = ny;
            if (gems.has(key(nx, ny))) {
              gems.delete(key(nx, ny));
              CQ.sfx.pop();
              setMsg("Gem collected! ◆", "good");
            }
          } else {
            robot.dir = cmd === "L" ? (robot.dir + 3) % 4 : (robot.dir + 1) % 4;
          }

          drawGrid();
          if (cmd === "F") CQ.sfx.tap();
          await CQ.sleep(240);
          if (!alive) return;
        }

        running = false;
        renderProgram();
        if (crashed) return;

        if (robot.x === lvl.goal.x && robot.y === lvl.goal.y) {
          if (gems.size) {
            setMsg("You reached the flag — but a gem is still out there. Collect them all.", "bad");
            CQ.sfx.bad();
            return;
          }
          levelDone = true;
          setMsg("🏁 Level complete! Nice route.", "good");
          CQ.sfx.win();
          CQ.confetti(40);
          renderProgram();
        } else {
          setMsg("Not at the flag yet. Adjust your program and run again.", "bad");
        }
      }

      function finish() {
        api.complete({ bonus: 30, mistakes: crashes });
        api.progress(LEVELS.length, LEVELS.length);
        root.innerHTML = "";
        root.appendChild(
          CQ.resultView({
            emoji: "🤖",
            title: "Robot mastered!",
            subtitle: "You planned a sequence, turned at the right moments and dodged every wall. That is programming.",
            stats: [
              { value: LEVELS.length + "/" + LEVELS.length, label: "mazes" },
              { value: crashes, label: "crashes" },
              { value: "+30", label: "bonus XP" }
            ],
            api,
            onReplay: () => CQ.openGame("blocks")
          })
        );
      }

      startLevel();

      return function cleanup() {
        alive = false;
      };
    }
  };
})();
