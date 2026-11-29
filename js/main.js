/* CodeQuest — app shell: routing, HUD, cards, achievements, game modal */
(function () {
  const CQ = window.CQ;
  const $ = CQ.$;

  const ORDER = ["sequence", "bugs", "blocks", "output"];
  const ROUTES = ["home", "games", "playground", "achievements"];

  let cleanup = null;
  let lastLevel = null;
  let activeFilter = "all";

  function routeName() {
    const raw = location.hash.replace(/^#\/?/, "").trim();
    return ROUTES.includes(raw) ? raw : "home";
  }

  /* ---------------- Game cards ---------------- */
  function renderCards(container, filter) {
    if (!container) return;
    const games = ORDER.map((id) => CQ.games[id])
      .filter(Boolean)
      .filter((g) => filter === "all" || g.cats.includes(filter));

    container.innerHTML = "";
    if (!games.length) {
      container.innerHTML = '<p class="empty">No quests in this category yet.</p>';
      return;
    }

    const state = CQ.store.state;
    games.forEach((game) => {
      const done = state.completed.includes(game.id);
      const plays = state.plays[game.id] || 0;
      const status = done ? "✓ Completed" : plays ? "In progress" : "Not started";
      const progress = done ? 100 : plays ? 35 : 0;

      const card = document.createElement("article");
      card.className = "game-card accent-" + game.color;
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-label", "Play " + game.title + ": " + game.blurb);
      card.innerHTML =
        '<div class="gc-top">' +
        '<span class="gc-icon">' + game.icon + "</span>" +
        '<span class="chip">' + game.tagline.split(" · ")[0] + "</span>" +
        "</div>" +
        "<h3>" + game.title + "</h3>" +
        "<p>" + game.blurb + "</p>" +
        '<div class="gc-foot">' +
        '<span class="gc-meta">' + status + "</span>" +
        '<span class="gc-xp">+' + game.xp + " XP</span>" +
        "</div>" +
        '<div class="bar gc-bar"><div class="bar-fill" style="width:' + progress + '%"></div></div>';
      card.addEventListener("click", () => openGame(game.id));
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openGame(game.id);
        }
      });
      container.appendChild(card);
    });
  }

  /* ---------------- HUD ---------------- */
  function updateHUD() {
    const state = CQ.store.state;
    const level = CQ.store.level();
    const progress = CQ.store.levelProgress();

    const levelEl = $("#hud-level");
    if (levelEl) levelEl.textContent = level;
    const xpEl = $("#hud-xp");
    if (xpEl) xpEl.textContent = state.xp.toLocaleString() + " XP";
    const bar = $("#hud-bar");
    if (bar) bar.style.width = progress + "%";
    const next = $("#hud-next");
    if (next) next.textContent = 100 - progress + " to go";

    const sound = $("#sound-toggle");
    if (sound) {
      sound.textContent = state.sound ? "🔊" : "🔇";
      sound.setAttribute("aria-label", state.sound ? "Mute sound" : "Unmute sound");
    }

    if (lastLevel !== null && level > lastLevel) {
      CQ.toast("Level up!", { icon: "⭐", text: "You reached level " + level + "." });
      CQ.sfx.win();
      CQ.confetti(70);
    }
    lastLevel = level;
  }

  /* ---------------- Achievements view ---------------- */
  function renderAchievements() {
    const state = CQ.store.state;
    const quests = ORDER.filter((id) => state.completed.includes(id)).length;
    const level = CQ.store.level();
    const progress = CQ.store.levelProgress();

    const set = (sel, value) => {
      const node = $(sel);
      if (node) node.textContent = value;
    };

    set("#stat-level", level);
    set("#stat-level-sub", progress + " / 100 XP this level");
    set("#stat-xp", state.xp.toLocaleString());
    set("#stat-quests", quests + " / " + ORDER.length);
    set("#stat-ach", state.achievements.length + " / " + CQ.achievements.length);
    set("#ach-count", state.achievements.length + "/" + CQ.achievements.length);

    const bar = $("#stat-bar");
    if (bar) bar.style.width = progress + "%";

    const grid = $("#achievements-grid");
    if (!grid) return;
    grid.innerHTML = "";
    CQ.achievements.forEach((a) => {
      const unlocked = state.achievements.includes(a.id);
      const card = document.createElement("div");
      card.className = "ach-card" + (unlocked ? " is-unlocked" : "");
      card.innerHTML =
        '<span class="ach-icon">' + (unlocked ? a.icon : "🔒") + "</span>" +
        "<div><h3>" + a.title + "</h3><p>" + a.desc + "</p></div>" +
        (unlocked ? '<span class="ach-tick">✓</span>' : "");
      grid.appendChild(card);
    });
  }

  /* ---------------- Modal ---------------- */
  function renderDots(done, total) {
    const dots = $("#game-dots");
    if (!dots) return;
    dots.innerHTML = "";
    for (let i = 0; i < total; i++) {
      const dot = document.createElement("span");
      dot.className = "dot" + (i < done ? " is-done" : i === done ? " is-now" : "");
      dots.appendChild(dot);
    }
  }

  function openGame(id) {
    const game = CQ.games[id];
    if (!game) return;

    closeGame(true);
    const modal = $("#game-modal");
    const body = $("#game-body");
    if (!modal || !body) return;

    $("#game-title").textContent = game.title;
    $("#game-tagline").textContent = game.tagline;
    $("#game-dots").innerHTML = "";
    body.innerHTML = "";
    body.scrollTop = 0;
    modal.hidden = false;
    document.body.classList.add("is-locked");
    CQ.sfx.tap();

    const api = {
      award(n) {
        if (!n || n <= 0) return;
        CQ.store.addXP(n);
        CQ.floatXP(n);
      },
      complete(payload) {
        const opts = payload || {};
        const bonus = opts.bonus == null ? 20 : opts.bonus;
        const mistakes = opts.mistakes || 0;
        CQ.store.finishGame(id, { bonus, mistakes });
        CQ.sfx.win();
        CQ.confetti(120);
        CQ.checkAchievements();
        CQ.toast("Quest complete!", { icon: "🏅", text: "+" + bonus + " XP bonus added." });
      },
      progress(done, total) {
        renderDots(done, total);
      },
      toast: CQ.toast,
      close: closeGame
    };

    cleanup = game.mount(body, api) || null;
    body.scrollTop = 0;

    const closeBtn = modal.querySelector(".modal-head [data-close]");
    if (closeBtn) {
      setTimeout(() => closeBtn.focus({ preventScroll: true }), 40);
    }
  }

  function closeGame(silent) {
    const modal = $("#game-modal");
    if (!modal || modal.hidden) return;
    if (typeof cleanup === "function") {
      try { cleanup(); } catch (err) { console.error(err); }
    }
    cleanup = null;
    modal.hidden = true;
    const body = $("#game-body");
    if (body) body.innerHTML = "";
    const dots = $("#game-dots");
    if (dots) dots.innerHTML = "";
    document.body.classList.remove("is-locked");
    if (!silent) CQ.sfx.tap();
  }

  CQ.openGame = openGame;
  CQ.closeGame = closeGame;

  /* ---------------- Router ---------------- */
  function navigate() {
    const route = routeName();
    closeGame(true);

    CQ.$$(".view").forEach((view) => {
      view.classList.toggle("is-active", view.dataset.view === route);
    });
    CQ.$$("[data-nav]").forEach((link) => {
      link.classList.toggle("is-active", link.dataset.nav === route);
    });

    if (route === "home") renderCards($("#home-games"), "all");
    if (route === "games") renderCards($("#games-grid"), activeFilter);
    if (route === "achievements") renderAchievements();

    window.scrollTo(0, 0);
  }

  /* ---------------- Init ---------------- */
  function init() {
    if (CQ.initPlayground) CQ.initPlayground();

    updateHUD();
    lastLevel = CQ.store.level();

    CQ.store.subscribe(() => {
      updateHUD();
      CQ.checkAchievements();
      renderCards($("#home-games"), "all");
      if (routeName() === "games") renderCards($("#games-grid"), activeFilter);
      if (routeName() === "achievements") renderAchievements();
    });

    CQ.checkAchievements();
    renderCards($("#home-games"), "all");
    renderCards($("#games-grid"), activeFilter);
    renderAchievements();

    window.addEventListener("hashchange", navigate);
    navigate();

    CQ.$$("#game-modal [data-close]").forEach((node) => {
      node.addEventListener("click", () => closeGame());
    });

    document.addEventListener("keydown", (event) => {
      const modal = $("#game-modal");
      if (!modal || modal.hidden) return;

      if (event.key === "Escape") {
        closeGame();
        return;
      }

      if (event.key === "Tab") {
        const focusables = CQ.$$(
          'button:not(:disabled), [href], textarea, input, select, [tabindex]:not([tabindex="-1"])',
          modal
        ).filter((node) => node.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    const soundBtn = $("#sound-toggle");
    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        CQ.store.setSound(!CQ.store.state.sound);
        CQ.sfx.tap();
      });
    }

    const filters = $("#game-filters");
    if (filters) {
      filters.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-filter]");
        if (!btn) return;
        activeFilter = btn.dataset.filter;
        CQ.$$(".filter", filters).forEach((f) => {
          f.classList.toggle("is-active", f === btn);
        });
        renderCards($("#games-grid"), activeFilter);
        CQ.sfx.tap();
      });
    }

    const reset = $("#reset-progress");
    if (reset) {
      reset.addEventListener("click", () => {
        const ok = window.confirm(
          "Reset all XP, trophies and progress? This cannot be undone."
        );
        if (!ok) return;
        CQ.store.reset();
        lastLevel = 1;
        renderAchievements();
        renderCards($("#games-grid"), activeFilter);
        CQ.toast("Progress reset", { icon: "🧹", text: "A clean slate. Time to play again." });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
