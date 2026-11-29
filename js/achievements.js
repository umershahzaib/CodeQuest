/* CodeQuest — achievements */
(function () {
  const CQ = (window.CQ = window.CQ || {});

  CQ.achievements = [
    {
      id: "first-steps",
      icon: "🚀",
      title: "First Steps",
      desc: "Earn your first 10 XP.",
      test: (s) => s.xp >= 10
    },
    {
      id: "bug-squasher",
      icon: "🐞",
      title: "Bug Squasher",
      desc: "Finish Bug Hunter once.",
      test: (s) => (s.plays.bugs || 0) >= 1
    },
    {
      id: "algo",
      icon: "🧩",
      title: "Algorithm Apprentice",
      desc: "Finish Sequence Sorter.",
      test: (s) => s.completed.includes("sequence")
    },
    {
      id: "robot",
      icon: "🤖",
      title: "Robot Whisperer",
      desc: "Finish Block Coder.",
      test: (s) => s.completed.includes("blocks")
    },
    {
      id: "oracle",
      icon: "🔮",
      title: "Code Oracle",
      desc: "Finish Output Oracle.",
      test: (s) => s.completed.includes("output")
    },
    {
      id: "tinkerer",
      icon: "⌨️",
      title: "Tinkerer",
      desc: "Run code in the Playground.",
      test: (s) => s.runs >= 1
    },
    {
      id: "flawless",
      icon: "💎",
      title: "Flawless",
      desc: "Finish any game without a single mistake.",
      test: (s) => s.perfect >= 1
    },
    {
      id: "level5",
      icon: "⭐",
      title: "Rising Star",
      desc: "Reach level 5.",
      test: (s) => 1 + Math.floor(s.xp / 100) >= 5
    },
    {
      id: "xp500",
      icon: "🏆",
      title: "XP Collector",
      desc: "Collect 500 XP in total.",
      test: (s) => s.xp >= 500
    }
  ];

  CQ.checkAchievements = function () {
    const state = CQ.store.state;
    const unlocked = [];

    CQ.achievements.forEach((a) => {
      if (!state.achievements.includes(a.id) && a.test(state)) {
        state.achievements.push(a.id);
        unlocked.push(a);
      }
    });

    if (!unlocked.length) return;

    state.xp += unlocked.length * 15;
    CQ.store.save();
    CQ.store.emit();

    unlocked.forEach((a, i) => {
      setTimeout(() => {
        CQ.toast("Achievement unlocked", { icon: a.icon, text: a.title + " · +15 XP" });
        CQ.sfx.win();
      }, i * 500);
    });
  };
})();
