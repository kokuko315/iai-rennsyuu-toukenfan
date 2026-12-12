document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "touken_iai_tanren_v3";
  const DAN_NAMES = ["初段", "二段", "三段", "四段", "五段", "六段", "七段", "八段", "九段", "十段"];
  const POSE_LABELS = [
    "稽古着姿（通常）",
    "ジャージ・私服（内番）",
    "大会・審査（正装）"
  ];

  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    saved = null;
  }

  let state = saved || {
    initialized: false,
    name: "花子",
    kana: "はなこ",
    sword: "打刀",
    school: "無外流",
    startKyu: 10,
    maxDan: 6,
    grade: "10級",
    quote: "日々の鍛錬こそが、揺るぎない一太刀を作る。",
    color: "#1e4477",
    exp: 0,
    photos: ["", "", ""],
    currentPose: 0,
    stats: {
      hp: 30, atk: 25, def: 25, spd: 20,
      imp: 20, sct: 18, hid: 18, crt: 22
    },
    counts: { shutsujin: 0, uchiban: 0, event: 0 },
    keikoLogs: [],
    eventLogs: []
  };

  function buildGradeList(startKyu, maxDan) {
    const list = [];
    if (startKyu === 0) {
      list.push("無級");
    } else {
      for (let k = startKyu; k >= 1; k--) {
        list.push(`${k}級`);
      }
    }
    for (let d = 0; d < maxDan; d++) {
      list.push(DAN_NAMES[d]);
    }
    return list;
  }

  function populateGradeSelect(selectEl, startKyu, maxDan, selectedValue) {
    if (!selectEl) return;
    const list = buildGradeList(startKyu, maxDan);
    selectEl.innerHTML = list.map(g => `<option value="${g}">${g}</option>`).join("");
    if (selectedValue && list.includes(selectedValue)) {
      selectEl.value = selectedValue;
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderAll();
  }

  // 初回モーダル初期化
  const initStartKyuEl = document.getElementById("init-start-kyu");
  const initMaxDanEl = document.getElementById("init-max-dan");
  const initGradeEl = document.getElementById("init-grade");

  function refreshInitGrades() {
    if (!initStartKyuEl || !initMaxDanEl || !initGradeEl) return;
    populateGradeSelect(
      initGradeEl,
      Number(initStartKyuEl.value),
      Number(initMaxDanEl.value),
      initGradeEl.value
    );
  }

  if (initStartKyuEl) initStartKyuEl.addEventListener("change", refreshInitGrades);
  if (initMaxDanEl) initMaxDanEl.addEventListener("change", refreshInitGrades);

  document.querySelectorAll(".preset-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (initStartKyuEl) initStartKyuEl.value = btn.dataset.start;
      if (initMaxDanEl) initMaxDanEl.value = btn.dataset.max;
      refreshInitGrades();
    });
  });

  refreshInitGrades();

  const setupModal = document.getElementById("setup-modal");
  if (!state.initialized && setupModal) {
    setupModal.classList.remove("hidden");
  }

  const completeSetupBtn = document.getElementById("complete-setup-btn");
  if (completeSetupBtn) {
    completeSetupBtn.addEventListener("click", () => {
      state.name = document.getElementById("init-name")?.value || "花子";
      state.kana = document.getElementById("init-kana")?.value || "はなこ";
      state.sword = document.getElementById("init-sword")?.value || "打刀";
      state.school = document.getElementById("init-school")?.value || "無外流";
      state.startKyu = Number(initStartKyuEl?.value ?? 10);
      state.maxDan = Number(initMaxDanEl?.value ?? 6);
      state.grade = initGradeEl?.value || "10級";
      state.quote = document.getElementById("init-quote")?.value || "日々精進。";

      const pushup = Number(document.getElementById("test-pushup")?.value) || 0;
      const plank = Number(document.getElementById("test-plank")?.value) || 0;
      const squat = Number(document.getElementById("test-squat")?.value) || 0;
      const focus = Number(document.getElementById("test-focus")?.value) || 3;

      state.stats = {
        hp: 25 + Math.floor(plank / 10),
        atk: 15 + Math.floor(pushup / 2),
        def: 15 + Math.floor(plank / 6),
        spd: 15 + Math.floor(squat / 2),
        imp: 15 + Math.floor((pushup + squat) / 4),
        sct: 12 + focus * 3,
        hid: 12 + focus * 3,
        crt: 15 + focus * 2
      };

      state.initialized = true;
      if (setupModal) setupModal.classList.add("hidden");
      saveState();
    });
  }

  function calculateLevelAndRank() {
    const isDan = String(state.grade).includes("段");
    const bonusLv = Math.floor((state.exp || 0) / 100);

    if (!isDan) {
      if (state.startKyu === 0 || state.grade === "無級") {
        const lv = Math.min(99, 1 + bonusLv);
        return { lv, rank: lv >= 20 ? "特" : "無印" };
      }
      const kyuNum = parseInt(state.grade, 10) || state.startKyu;
      const totalKyu = state.startKyu || 10;
      const progress = totalKyu > 1 ? (totalKyu - kyuNum) / (totalKyu - 1) : 0.5;
      const baseLv = Math.round(1 + progress * 84);
      const lv = Math.min(99, baseLv + bonusLv);
      return { lv, rank: lv >= 20 ? "特" : "無印" };
    } else {
      const danIdx = DAN_NAMES.indexOf(state.grade);
      const maxDan = state.maxDan || 6;
      const progress = maxDan > 1 ? Math.max(0, danIdx) / (maxDan - 1) : 0;
      const baseLv = Math.round(1 + progress * 90);
      const lv = Math.min(99, baseLv + bonusLv);
      return { lv, rank: "極" };
    }
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val;
  }

  function renderAll() {
    document.documentElement.style.setProperty("--accent", state.color || "#1e4477");
    setVal("edit-color", state.color || "#1e4477");

    const { lv, rank } = calculateLevelAndRank();
    setText("header-grade", state.grade);
    setText("header-lv", lv);
    setText("rank-badge", rank);

    setText("disp-name", state.name);
    setText("disp-kana", state.kana);
    setText("disp-sword", state.sword);
    const shortSword = (state.sword || "打").charAt(0);
    setText("disp-sword-short", shortSword);
    setText("card-type-badge", shortSword);
    setText("disp-school", state.school);
    setText("disp-quote", state.quote);
    setText("mon-emblem", (state.school || "刀").charAt(0));

    // 立ち絵表示（3パターン）
    const idx = state.currentPose || 0;
    setText("pose-name", POSE_LABELS[idx]);
    setText("pose-dots", [0, 1, 2].map(i => i === idx ? "●" : "○").join(" "));
    const imgEl = document.getElementById("portrait-img");
    if (imgEl) {
      if (state.photos && state.photos[idx]) {
        imgEl.src = state.photos[idx];
      } else {
        imgEl.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 260'><rect width='200' height='260' fill='%232b2b2b'/><text x='100' y='135' font-size='14' text-anchor='middle' fill='%23ccc'>" + encodeURIComponent(POSE_LABELS[idx]) + "</text></svg>";
      }
    }

    // 8ステータス
    const st = state.stats || {};
    setText("st-hp", st.hp ?? 30);
    setText("st-atk", st.atk ?? 25);
    setText("st-def", st.def ?? 25);
    setText("st-spd", st.spd ?? 20);
    setText("st-imp", st.imp ?? 20);
    setText("st-sct", st.sct ?? 18);
    setText("st-hid", st.hid ?? 18);
    setText("st-crt", st.crt ?? 22);

    // 累計回数
    const cnt = state.counts || { shutsujin: 0, uchiban: 0, event: 0 };
    setText("sum-shutsujin", `${cnt.shutsujin} 回`);
    setText("sum-uchiban", `${cnt.uchiban} 回`);
    setText("sum-event", `${cnt.event} 回`);

    // 設定＆昇級プルダウン同期
    setVal("edit-name", state.name);
    setVal("edit-kana", state.kana);
    setVal("edit-sword", state.sword);
    setVal("edit-school", state.school);
    setVal("edit-start-kyu", String(state.startKyu ?? 10));
    setVal("edit-max-dan", String(state.maxDan ?? 6));
    setVal("edit-quote", state.quote);

    populateGradeSelect(
      document.getElementById("update-grade-select"),
      state.startKyu ?? 10,
      state.maxDan ?? 6,
      state.grade
    );

    // 履歴描画
    const keikoUl = document.getElementById("keiko-history-list");
    if (keikoUl) {
      keikoUl.innerHTML = (state.keikoLogs || []).slice(0, 10).map(log =>
        `<li><strong>${log.date}（${log.time}分）</strong>：${log.menu}<small>${log.memo}</small></li>`
      ).join("") || "<li>まだ合戦場（稽古）の記録がありません</li>";
    }

    const eventDiv = document.getElementById("event-list");
    if (eventDiv) {
      eventDiv.innerHTML = (state.eventLogs || []).map(ev =>
        `<div class="washi-card"><strong>${ev.title}</strong>（${ev.date}）<br>戦績：${ev.result}<p class="sub-desc">${ev.note}</p></div>`
      ).join("");
    }
  }

  // 画面切り替え
  function switchMainTab(targetId, ribbonText, ribbonColor) {
    document.querySelectorAll(".nav-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.target === targetId);
    });
    document.querySelectorAll(".tab-view").forEach(v => {
      v.classList.toggle("active", v.id === targetId);
    });
    const ribbon = document.getElementById("mode-ribbon");
    if (ribbon) {
      ribbon.textContent = ribbonText;
      ribbon.className = `mode-ribbon ${ribbonColor}`;
    }
  }

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      switchMainTab(btn.dataset.target, btn.dataset.ribbon, btn.dataset.color);
    });
  });

  document.getElementById("open-settings-btn")?.addEventListener("click", () => {
    switchMainTab("view-settings", "目録", "green");
  });
  document.getElementById("open-mokuroku-btn")?.addEventListener("click", () => {
    switchMainTab("view-settings", "目録", "green");
  });

  // 出陣内の「合戦場 / 催し物」ピル切り替え
  document.querySelectorAll(".pill-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".pill-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const sub = btn.dataset.sub;
      document.getElementById("sub-kassen")?.classList.toggle("active", sub === "kassen");
      document.getElementById("sub-moyoshi")?.classList.toggle("active", sub === "moyoshi");
    });
  });

  // 立ち絵切り替え＆アップロード
  document.getElementById("prev-pose-btn")?.addEventListener("click", () => {
    state.currentPose = ((state.currentPose || 0) + 2) % 3;
    saveState();
  });
  document.getElementById("next-pose-btn")?.addEventListener("click", () => {
    state.currentPose = ((state.currentPose || 0) + 1) % 3;
    saveState();
  });

  document.getElementById("photo-upload")?.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxW = 360;
        const scale = maxW / img.width;
        canvas.width = maxW;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        if (!state.photos) state.photos = ["", "", ""];
        state.photos[state.currentPose || 0] = canvas.toDataURL("image/jpeg", 0.8);
        saveState();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  // 内番タイマー処理
  let selectedDuty = "uma";
  let timerInterval = null;
  let remainingSeconds = 15 * 60;

  document.querySelectorAll(".duty-card").forEach(card => {
    card.addEventListener("click", () => {
      if (timerInterval) return;
      document.querySelectorAll(".duty-card").forEach(c => c.classList.remove("active"));
      card.classList.add("active");
      selectedDuty = card.dataset.duty;
    });
  });

  const timerMinutesEl = document.getElementById("timer-minutes");
  timerMinutesEl?.addEventListener("change", (e) => {
    if (timerInterval) return;
    remainingSeconds = Number(e.target.value) * 60;
    updateClockDisplay();
  });

  function updateClockDisplay() {
    const hrs = String(Math.floor(remainingSeconds / 3600)).padStart(2, "0");
    const mins = String(Math.floor((remainingSeconds % 3600) / 60)).padStart(2, "0");
    const secs = String(remainingSeconds % 60).padStart(2, "0");
    setText("timer-clock", `${hrs}:${mins}:${secs}`);
  }

  document.getElementById("timer-start-btn")?.addEventListener("click", () => {
    if (timerInterval) return;
    document.getElementById("timer-start-btn")?.classList.add("hidden");
    document.getElementById("timer-stop-btn")?.classList.remove("hidden");

    timerInterval = setInterval(() => {
      remainingSeconds--;
      updateClockDisplay();
      if (remainingSeconds <= 0) {
        finishUchiban();
      }
    }, 1000);
  });

  document.getElementById("timer-stop-btn")?.addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    remainingSeconds = Number(timerMinutesEl?.value || 15) * 60;
    updateClockDisplay();
    document.getElementById("timer-start-btn")?.classList.remove("hidden");
    document.getElementById("timer-stop-btn")?.classList.add("hidden");
  });

  document.getElementById("timer-debug-btn")?.addEventListener("click", finishUchiban);

  function finishUchiban() {
    clearInterval(timerInterval);
    timerInterval = null;
    remainingSeconds = Number(timerMinutesEl?.value || 15) * 60;
    updateClockDisplay();
    document.getElementById("timer-start-btn")?.classList.remove("hidden");
    document.getElementById("timer-stop-btn")?.classList.add("hidden");

    state.counts.uchiban = (state.counts.uchiban || 0) + 1;
    state.exp = (state.exp || 0) + 10;

    const isSuccess = Math.random() < 0.30;
    const banner = document.getElementById("result-stat-up");
    const msg = document.getElementById("result-message");

    if (isSuccess) {
      const pool = {
        uma: [{ key: "spd", label: "機動" }, { key: "imp", label: "衝力" }],
        hatake: [{ key: "hp", label: "生存" }, { key: "def", label: "統率" }, { key: "sct", label: "偵察" }],
        teawase: [{ key: "atk", label: "打撃" }, { key: "crt", label: "必殺" }]
      }[selectedDuty] || [{ key: "atk", label: "打撃" }];
      const picked = pool[Math.floor(Math.random() * pool.length)];
      state.stats[picked.key] = (state.stats[picked.key] || 10) + 1;

      if (msg) msg.textContent = "見事な鍛錬でございました！新たな境地に至ったようです。";
      if (banner) {
        banner.textContent = `${picked.label} が 1 上がった！（経験値＋10）`;
        banner.classList.remove("hidden");
      }
    } else {
      if (msg) msg.textContent = "本日の務めを果たしました！日々の積み重ねが確かな力となります。（経験値＋10）";
      if (banner) banner.classList.add("hidden");
    }

    saveState();
    document.getElementById("result-modal")?.classList.remove("hidden");
  }

  document.getElementById("close-result-btn")?.addEventListener("click", () => {
    document.getElementById("result-modal")?.classList.add("hidden");
  });

  // 出陣（合戦場：道場稽古）追加
  document.getElementById("add-keiko-btn")?.addEventListener("click", () => {
    const menu = document.getElementById("keiko-menu")?.value || "通常稽古";
    const time = Number(document.getElementById("keiko-time")?.value) || 60;
    const memo = document.getElementById("keiko-memo")?.value || "";
    const today = new Date().toISOString().slice(0, 10);

    if (!state.keikoLogs) state.keikoLogs = [];
    state.keikoLogs.unshift({ date: today, menu, time, memo });
    state.counts.shutsujin = (state.counts.shutsujin || 0) + 1;
    state.exp = (state.exp || 0) + 35;
    state.stats.hp = (state.stats.hp || 10) + 1;

    setVal("keiko-menu", "");
    setVal("keiko-memo", "");
    saveState();
    alert("合戦場（稽古）完了！経験値＋35、生存＋1を獲得しました。");
  });

  // 段級位更新
  document.getElementById("update-grade-btn")?.addEventListener("click", () => {
    const nextGrade = document.getElementById("update-grade-select")?.value;
    if (nextGrade) state.grade = nextGrade;
    saveState();
    alert(`昇級おめでとうございます！現在の段級位を「${state.grade}」に更新いたしました。`);
  });

  // 催し物（大会）追加
  document.getElementById("add-event-btn")?.addEventListener("click", () => {
    const title = document.getElementById("event-title")?.value;
    if (!title) return alert("催し物・大会名を入力してくださいませ。");
    const date = document.getElementById("event-date")?.value || new Date().toISOString().slice(0, 10);
    const result = document.getElementById("event-result")?.value || "参加";
    const note = document.getElementById("event-note")?.value || "";

    if (!state.eventLogs) state.eventLogs = [];
    state.eventLogs.unshift({ title, date, result, note });
    state.counts.event = (state.counts.event || 0) + 1;
    state.exp = (state.exp || 0) + 50;
    state.stats.crt = (state.stats.crt || 10) + 1;

    setVal("event-title", "");
    setVal("event-result", "");
    setVal("event-note", "");
    saveState();
    alert("催し物の戦績を刀帳に記録いたしました！（必殺＋1・経験値＋50）");
  });

  // 設定保存
  document.getElementById("save-edit-btn")?.addEventListener("click", () => {
    state.name = document.getElementById("edit-name")?.value || state.name;
    state.kana = document.getElementById("edit-kana")?.value || state.kana;
    state.sword = document.getElementById("edit-sword")?.value || state.sword;
    state.school = document.getElementById("edit-school")?.value || state.school;
    state.startKyu = Number(document.getElementById("edit-start-kyu")?.value ?? 10);
    state.maxDan = Number(document.getElementById("edit-max-dan")?.value ?? 6);
    state.quote = document.getElementById("edit-quote")?.value || state.quote;
    state.color = document.getElementById("edit-color")?.value || state.color;

    const validList = buildGradeList(state.startKyu, state.maxDan);
    if (!validList.includes(state.grade)) {
      state.grade = validList[0];
    }

    saveState();
    alert("剣士情報および流派の段級位体系を更新いたしました。");
  });

  // JSONバックアップ書き出し
  document.getElementById("export-json-btn")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tanren_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // JSONバックアップ復元
  document.getElementById("import-json-input")?.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const loaded = JSON.parse(ev.target.result);
        state = loaded;
        saveState();
        setupModal?.classList.add("hidden");
        alert("バックアップデータの読み込みが完了いたしました！");
      } catch {
        alert("ファイルの読み込みに失敗いたしました。正しいJSONファイルかご確認ください。");
      }
    };
    reader.readAsText(file);
  });

  renderAll();
});
