const STORAGE_KEY = "touken_iai_tanren_v3";

const DAN_NAMES = ["初段", "二段", "三段", "四段", "五段", "六段", "七段", "八段", "九段", "十段"];

const POSE_LABELS = [
  "稽古着姿（通常）",
  "ジャージ・私服（内番）",
  "大会・審査（正装）"
];

let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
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
  populateGradeSelect(
    initGradeEl,
    Number(initStartKyuEl.value),
    Number(initMaxDanEl.value),
    initGradeEl.value
  );
}

initStartKyuEl.addEventListener("change", refreshInitGrades);
initMaxDanEl.addEventListener("change", refreshInitGrades);

document.querySelectorAll(".preset-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    initStartKyuEl.value = btn.dataset.start;
    initMaxDanEl.value = btn.dataset.max;
    refreshInitGrades();
  });
});

refreshInitGrades();

if (!state.initialized) {
  document.getElementById("setup-modal").classList.remove("hidden");
}

document.getElementById("complete-setup-btn").addEventListener("click", () => {
  state.name = document.getElementById("init-name").value || "花子";
  state.kana = document.getElementById("init-kana").value || "はなこ";
  state.sword = document.getElementById("init-sword").value;
  state.school = document.getElementById("init-school").value || "無外流";
  state.startKyu = Number(initStartKyuEl.value);
  state.maxDan = Number(initMaxDanEl.value);
  state.grade = initGradeEl.value;
  state.quote = document.getElementById("init-quote").value || "日々精進。";

  const pushup = Number(document.getElementById("test-pushup").value) || 0;
  const plank = Number(document.getElementById("test-plank").value) || 0;
  const squat = Number(document.getElementById("test-squat").value) || 0;
  const focus = Number(document.getElementById("test-focus").value) || 3;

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
  document.getElementById("setup-modal").classList.add("hidden");
  saveState();
});

function calculateLevelAndRank() {
  const isDan = state.grade.includes("段");
  const bonusLv = Math.floor(state.exp / 100);

  if (!isDan) {
    if (state.startKyu === 0 || state.grade === "無級") {
      const lv = Math.min(99, 1 + bonusLv);
      return { lv, rank: lv >= 20 ? "特" : "無印" };
    }
    const kyuNum = parseInt(state.grade, 10) || state.startKyu;
    const totalKyu = state.startKyu;
    const progress = totalKyu > 1 ? (totalKyu - kyuNum) / (totalKyu - 1) : 0.5;
    const baseLv = Math.round(1 + progress * 84);
    const lv = Math.min(99, baseLv + bonusLv);
    return { lv, rank: lv >= 20 ? "特" : "無印" };
  } else {
    const danIdx = DAN_NAMES.indexOf(state.grade);
    const maxDan = state.maxDan || 6;
    const progress = maxDan > 1 ? danIdx / (maxDan - 1) : 0;
    const baseLv = Math.round(1 + progress * 90);
    const lv = Math.min(99, baseLv + bonusLv);
    return { lv, rank: "極" };
  }
}

function renderAll() {
  document.documentElement.style.setProperty("--accent", state.color);
  document.getElementById("edit-color").value = state.color;

  const { lv, rank } = calculateLevelAndRank();
  document.getElementById("header-grade").textContent = state.grade;
  document.getElementById("header-lv").textContent = lv;
  document.getElementById("rank-badge").textContent = rank;

  document.getElementById("disp-name").textContent = state.name;
  document.getElementById("disp-kana").textContent = state.kana;
  document.getElementById("disp-sword").textContent = state.sword;
  const shortSword = state.sword.charAt(0);
  document.getElementById("disp-sword-short").textContent = shortSword;
  document.getElementById("card-type-badge").textContent = shortSword;
  document.getElementById("disp-school").textContent = state.school;
  document.getElementById("disp-quote").textContent = state.quote;
  document.getElementById("mon-emblem").textContent = state.school.charAt(0) || "刀";

  // 立ち絵表示（3パターン）
  const idx = state.currentPose;
  document.getElementById("pose-name").textContent = POSE_LABELS[idx];
  document.getElementById("pose-dots").textContent = [0,1,2].map(i => i === idx ? "●" : "○").join(" ");
  const imgEl = document.getElementById("portrait-img");
  if (state.photos[idx]) {
    imgEl.src = state.photos[idx];
  } else {
    imgEl.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 260'><rect width='200' height='260' fill='%232b2b2b'/><text x='100' y='135' font-size='14' text-anchor='middle' fill='%23ccc'>" + encodeURIComponent(POSE_LABELS[idx]) + "</text></svg>";
  }

  // 8ステータス
  document.getElementById("st-hp").textContent = state.stats.hp;
  document.getElementById("st-atk").textContent = state.stats.atk;
  document.getElementById("st-def").textContent = state.stats.def;
  document.getElementById("st-spd").textContent = state.stats.spd;
  document.getElementById("st-imp").textContent = state.stats.imp;
  document.getElementById("st-sct").textContent = state.stats.sct;
  document.getElementById("st-hid").textContent = state.stats.hid;
  document.getElementById("st-crt").textContent = state.stats.crt;

  // 累計回数
  document.getElementById("sum-shutsujin").textContent = state.counts.shutsujin + " 回";
  document.getElementById("sum-uchiban").textContent = state.counts.uchiban + " 回";
  document.getElementById("sum-event").textContent = state.counts.event + " 回";

  // 設定＆昇級プルダウン同期
  document.getElementById("edit-name").value = state.name;
  document.getElementById("edit-kana").value = state.kana;
  document.getElementById("edit-sword").value = state.sword;
  document.getElementById("edit-school").value = state.school;
  document.getElementById("edit-start-kyu").value = String(state.startKyu ?? 10);
  document.getElementById("edit-max-dan").value = String(state.maxDan ?? 6);
  document.getElementById("edit-quote").value = state.quote;

  populateGradeSelect(
    document.getElementById("update-grade-select"),
    state.startKyu ?? 10,
    state.maxDan ?? 6,
    state.grade
  );

  // 履歴描画
  const keikoUl = document.getElementById("keiko-history-list");
  keikoUl.innerHTML = state.keikoLogs.slice(0, 10).map(log =>
    `<li><strong>${log.date}（${log.time}分）</strong>：${log.menu}<small>${log.memo}</small></li>`
  ).join("") || "<li>まだ合戦場（稽古）の記録がありません</li>";

  const eventDiv = document.getElementById("event-list");
  eventDiv.innerHTML = state.eventLogs.map(ev =>
    `<div class="washi-card"><strong>${ev.title}</strong>（${ev.date}）<br>戦績：${ev.result}<p class="sub-desc">${ev.note}</p></div>`
  ).join("");
}

// 画面切り替えヘルパー
function switchMainTab(targetId, ribbonText, ribbonColor) {
  document.querySelectorAll(".nav-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.target === targetId);
  });
  document.querySelectorAll(".tab-view").forEach(v => {
    v.classList.toggle("active", v.id === targetId);
  });
  const ribbon = document.getElementById("mode-ribbon");
  ribbon.textContent = ribbonText;
  ribbon.className = `mode-ribbon ${ribbonColor}`;
}

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    switchMainTab(btn.dataset.target, btn.dataset.ribbon, btn.dataset.color);
  });
});

document.getElementById("open-settings-btn").addEventListener("click", () => {
  switchMainTab("view-settings", "目録", "green");
});
document.getElementById("open-mokuroku-btn").addEventListener("click", () => {
  switchMainTab("view-settings", "目録", "green");
});

// 出陣内の「合戦場 / 催し物」ピル切り替え
document.querySelectorAll(".pill-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".pill-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const sub = btn.dataset.sub;
    document.getElementById("sub-kassen").classList.toggle("active", sub === "kassen");
    document.getElementById("sub-moyoshi").classList.toggle("active", sub === "moyoshi");
  });
});

// 立ち絵切り替え＆アップロード
document.getElementById("prev-pose-btn").addEventListener("click", () => {
  state.currentPose = (state.currentPose + 2) % 3;
  saveState();
});
document.getElementById("next-pose-btn").addEventListener("click", () => {
  state.currentPose = (state.currentPose + 1) % 3;
  saveState();
});

document.getElementById("photo-upload").addEventListener("change", (e) => {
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
      state.photos[state.currentPose] = canvas.toDataURL("image/jpeg", 0.8);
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

document.getElementById("timer-minutes").addEventListener("change", (e) => {
  if (timerInterval) return;
  remainingSeconds = Number(e.target.value) * 60;
  updateClockDisplay();
});

function updateClockDisplay() {
  const hrs = String(Math.floor(remainingSeconds / 3600)).padStart(2, "0");
  const mins = String(Math.floor((remainingSeconds % 3600) / 60)).padStart(2, "0");
  const secs = String(remainingSeconds % 60).padStart(2, "0");
  document.getElementById("timer-clock").textContent = `${hrs}:${mins}:${secs}`;
}

document.getElementById("timer-start-btn").addEventListener("click", () => {
  if (timerInterval) return;
  document.getElementById("timer-start-btn").classList.add("hidden");
  document.getElementById("timer-stop-btn").classList.remove("hidden");

  timerInterval = setInterval(() => {
    remainingSeconds--;
    updateClockDisplay();
    if (remainingSeconds <= 0) {
      finishUchiban();
    }
  }, 1000);
});

document.getElementById("timer-stop-btn").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  remainingSeconds = Number(document.getElementById("timer-minutes").value) * 60;
  updateClockDisplay();
  document.getElementById("timer-start-btn").classList.remove("hidden");
  document.getElementById("timer-stop-btn").classList.add("hidden");
});

document.getElementById("timer-debug-btn").addEventListener("click", finishUchiban);

function finishUchiban() {
  clearInterval(timerInterval);
  timerInterval = null;
  remainingSeconds = Number(document.getElementById("timer-minutes").value) * 60;
  updateClockDisplay();
  document.getElementById("timer-start-btn").classList.remove("hidden");
  document.getElementById("timer-stop-btn").classList.add("hidden");

  state.counts.uchiban += 1;
  state.exp += 10;

  const isSuccess = Math.random() < 0.30;
  const banner = document.getElementById("result-stat-up");
  const msg = document.getElementById("result-message");

  if (isSuccess) {
    const pool = {
      uma: [{ key: "spd", label: "機動" }, { key: "imp", label: "衝力" }],
      hatake: [{ key: "hp", label: "生存" }, { key: "def", label: "統率" }, { key: "sct", label: "偵察" }],
      teawase: [{ key: "atk", label: "打撃" }, { key: "crt", label: "必殺" }]
    }[selectedDuty];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    state.stats[picked.key] += 1;

    msg.textContent = "見事な鍛錬でございました！新たな境地に至ったようです。";
    banner.textContent = `${picked.label} が 1 上がった！（経験値＋10）`;
    banner.classList.remove("hidden");
  } else {
    msg.textContent = "本日の務めを果たしました！日々の積み重ねが確かな力となります。（経験値＋10）";
    banner.classList.add("hidden");
  }

  saveState();
  document.getElementById("result-modal").classList.remove("hidden");
}

document.getElementById("close-result-btn").addEventListener("click", () => {
  document.getElementById("result-modal").classList.add("hidden");
});

// 出陣（合戦場：道場稽古）追加
document.getElementById("add-keiko-btn").addEventListener("click", () => {
  const menu = document.getElementById("keiko-menu").value || "通常稽古";
  const time = Number(document.getElementById("keiko-time").value) || 60;
  const memo = document.getElementById("keiko-memo").value || "";
  const today = new Date().toISOString().slice(0, 10);

  state.keikoLogs.unshift({ date: today, menu, time, memo });
  state.counts.shutsujin += 1;
  state.exp += 35;
  state.stats.hp += 1;

  document.getElementById("keiko-menu").value = "";
  document.getElementById("keiko-memo").value = "";
  saveState();
  alert("合戦場（稽古）完了！経験値＋35、生存＋1を獲得しました。");
});

// 段級位更新
document.getElementById("update-grade-btn").addEventListener("click", () => {
  state.grade = document.getElementById("update-grade-select").value;
  saveState();
  alert(`昇級おめでとうございます！現在の段級位を「${state.grade}」に更新いたしました。`);
});

// 催し物（大会）追加
document.getElementById("add-event-btn").addEventListener("click", () => {
  const title = document.getElementById("event-title").value;
  if (!title) return alert("催し物・大会名を入力してくださいませ。");
  const date = document.getElementById("event-date").value || new Date().toISOString().slice(0, 10);
  const result = document.getElementById("event-result").value || "参加";
  const note = document.getElementById("event-note").value || "";

  state.eventLogs.unshift({ title, date, result, note });
  state.counts.event += 1;
  state.exp += 50;
  state.stats.crt += 1;

  document.getElementById("event-title").value = "";
  document.getElementById("event-result").value = "";
  document.getElementById("event-note").value = "";
  saveState();
  alert("催し物の戦績を刀帳に記録いたしました！（必殺＋1・経験値＋50）");
});

// 設定保存
document.getElementById("save-edit-btn").addEventListener("click", () => {
  state.name = document.getElementById("edit-name").value || state.name;
  state.kana = document.getElementById("edit-kana").value || state.kana;
  state.sword = document.getElementById("edit-sword").value;
  state.school = document.getElementById("edit-school").value || state.school;
  state.startKyu = Number(document.getElementById("edit-start-kyu").value);
  state.maxDan = Number(document.getElementById("edit-max-dan").value);
  state.quote = document.getElementById("edit-quote").value || state.quote;
  state.color = document.getElementById("edit-color").value;

  const validList = buildGradeList(state.startKyu, state.maxDan);
  if (!validList.includes(state.grade)) {
    state.grade = validList[0];
  }

  saveState();
  alert("剣士情報および流派の段級位体系を更新いたしました。");
});

// JSONバックアップ書き出し
document.getElementById("export-json-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tanren_backup_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

// JSONバックアップ復元
document.getElementById("import-json-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const loaded = JSON.parse(ev.target.result);
      state = loaded;
      saveState();
      document.getElementById("setup-modal").classList.add("hidden");
      alert("バックアップデータの読み込みが完了いたしました！");
    } catch {
      alert("ファイルの読み込みに失敗いたしました。正しいJSONファイルかご確認ください。");
    }
  };
  reader.readAsText(file);
});

renderAll();const STORAGE_KEY = "touken_iai_tanren_v1";

const GRADE_TO_BASE_LV = {
  "10級": 1, "9級": 8, "8級": 15, "7級": 23, "6級": 32,
  "5級": 42, "4級": 52, "3級": 62, "2級": 72, "1級": 85,
  "初段": 1, "二段": 15, "三段": 30, "四段": 50, "五段": 75, "六段": 99
};

const POSE_LABELS = [
  "稽古着姿（通常）",
  "ジャージ・私服（内番）",
  "大会・審査（正装）"
];

let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  initialized: false,
  name: "剣士",
  kana: "けんし",
  sword: "打刀",
  school: "無外流",
  grade: "8級",
  quote: "日々の鍛錬こそが、揺るぎない一太刀を作る。",
  color: "#8d2b2b",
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

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  renderAll();
}

// 初期化チェック
if (!state.initialized) {
  document.getElementById("setup-modal").classList.remove("hidden");
}

// 初回登録完了処理
document.getElementById("complete-setup-btn").addEventListener("click", () => {
  state.name = document.getElementById("init-name").value || "剣士";
  state.kana = document.getElementById("init-kana").value || "けんし";
  state.sword = document.getElementById("init-sword").value;
  state.school = document.getElementById("init-school").value || "無外流";
  state.grade = document.getElementById("init-grade").value;
  state.quote = document.getElementById("init-quote").value || "日々精進。";

  const pushup = Number(document.getElementById("test-pushup").value) || 0;
  const plank = Number(document.getElementById("test-plank").value) || 0;
  const squat = Number(document.getElementById("test-squat").value) || 0;
  const focus = Number(document.getElementById("test-focus").value) || 3;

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
  document.getElementById("setup-modal").classList.add("hidden");
  saveState();
});

// 画面全体の描画
function renderAll() {
  document.documentElement.style.setProperty("--accent", state.color);
  document.getElementById("edit-color").value = state.color;

  // レベル・ランク判定
  const isDan = state.grade.includes("段");
  const baseLv = GRADE_TO_BASE_LV[state.grade] || 1;
  const bonusLv = Math.floor(state.exp / 100);
  const displayLv = Math.min(99, baseLv + bonusLv);

  document.getElementById("header-grade").textContent = state.grade;
  document.getElementById("header-lv").textContent = displayLv;

  const badge = document.getElementById("rank-badge");
  if (isDan) {
    badge.textContent = "極";
  } else if (displayLv >= 20 || ["7級","6級","5級","4級","3級","2級","1級"].includes(state.grade)) {
    badge.textContent = "特";
  } else {
    badge.textContent = "無印";
  }

  // 刀帳情報
  document.getElementById("disp-name").textContent = state.name;
  document.getElementById("disp-kana").textContent = state.kana;
  document.getElementById("disp-sword").textContent = state.sword;
  document.getElementById("disp-sword-short").textContent = state.sword.charAt(0);
  document.getElementById("disp-school").textContent = state.school;
  document.getElementById("disp-quote").textContent = state.quote;
  document.getElementById("mon-emblem").textContent = state.school.charAt(0) || "刀";

  // 立ち絵表示（3パターン）
  const idx = state.currentPose;
  document.getElementById("pose-name").textContent = POSE_LABELS[idx];
  document.getElementById("pose-dots").textContent = [0,1,2].map(i => i === idx ? "●" : "○").join(" ");
  const imgEl = document.getElementById("portrait-img");
  if (state.photos[idx]) {
    imgEl.src = state.photos[idx];
  } else {
    imgEl.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 260'><rect width='200' height='260' fill='%23222'/><text x='100' y='135' font-size='14' text-anchor='middle' fill='%23999'>" + encodeURIComponent(POSE_LABELS[idx]) + "</text></svg>";
  }

  // 8ステータス
  document.getElementById("st-hp").textContent = state.stats.hp;
  document.getElementById("st-atk").textContent = state.stats.atk;
  document.getElementById("st-def").textContent = state.stats.def;
  document.getElementById("st-spd").textContent = state.stats.spd;
  document.getElementById("st-imp").textContent = state.stats.imp;
  document.getElementById("st-sct").textContent = state.stats.sct;
  document.getElementById("st-hid").textContent = state.stats.hid;
  document.getElementById("st-crt").textContent = state.stats.crt;

  // 累計回数
  document.getElementById("sum-shutsujin").textContent = state.counts.shutsujin + " 回";
  document.getElementById("sum-uchiban").textContent = state.counts.uchiban + " 回";
  document.getElementById("sum-event").textContent = state.counts.event + " 回";

  // 設定フォーム同期
  document.getElementById("edit-name").value = state.name;
  document.getElementById("edit-kana").value = state.kana;
  document.getElementById("edit-sword").value = state.sword;
  document.getElementById("edit-school").value = state.school;
  document.getElementById("edit-quote").value = state.quote;
  document.getElementById("update-grade-select").value = state.grade;

  // 履歴描画
  const keikoUl = document.getElementById("keiko-history-list");
  keikoUl.innerHTML = state.keikoLogs.slice(0, 10).map(log =>
    `<li><strong>${log.date}（${log.time}分）</strong>：${log.menu}<small>${log.memo}</small></li>`
  ).join("") || "<li>まだ出陣記録がありません</li>";

  const eventDiv = document.getElementById("event-list");
  eventDiv.innerHTML = state.eventLogs.map(ev =>
    `<div class="card"><strong>${ev.title}</strong>（${ev.date}）<br>戦績：${ev.result}<p class="sub-desc">${ev.note}</p></div>`
  ).join("");
}

// 立ち絵切り替え＆アップロード
document.getElementById("prev-pose-btn").addEventListener("click", () => {
  state.currentPose = (state.currentPose + 2) % 3;
  saveState();
});
document.getElementById("next-pose-btn").addEventListener("click", () => {
  state.currentPose = (state.currentPose + 1) % 3;
  saveState();
});

document.getElementById("photo-upload").addEventListener("change", (e) => {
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
      state.photos[state.currentPose] = canvas.toDataURL("image/jpeg", 0.8);
      saveState();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

// タブナビゲーション
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-view").forEach(v => v.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.target).classList.add("active");
  });
});

// 内番タイマー処理
let selectedDuty = "teawase";
let timerInterval = null;
let remainingSeconds = 15 * 60;

document.querySelectorAll(".duty-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    if (timerInterval) return;
    document.querySelectorAll(".duty-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedDuty = btn.dataset.duty;
  });
});

document.getElementById("timer-minutes").addEventListener("change", (e) => {
  if (timerInterval) return;
  remainingSeconds = Number(e.target.value) * 60;
  updateClockDisplay();
});

function updateClockDisplay() {
  const m = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const s = String(remainingSeconds % 60).padStart(2, "0");
  document.getElementById("timer-clock").textContent = `${m}:${s}`;
}

document.getElementById("timer-start-btn").addEventListener("click", () => {
  if (timerInterval) return;
  document.getElementById("timer-start-btn").classList.add("hidden");
  document.getElementById("timer-stop-btn").classList.remove("hidden");

  timerInterval = setInterval(() => {
    remainingSeconds--;
    updateClockDisplay();
    if (remainingSeconds <= 0) {
      finishUchiban();
    }
  }, 1000);
});

document.getElementById("timer-stop-btn").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  remainingSeconds = Number(document.getElementById("timer-minutes").value) * 60;
  updateClockDisplay();
  document.getElementById("timer-start-btn").classList.remove("hidden");
  document.getElementById("timer-stop-btn").classList.add("hidden");
});

document.getElementById("timer-debug-btn").addEventListener("click", finishUchiban);

function finishUchiban() {
  clearInterval(timerInterval);
  timerInterval = null;
  remainingSeconds = Number(document.getElementById("timer-minutes").value) * 60;
  updateClockDisplay();
  document.getElementById("timer-start-btn").classList.remove("hidden");
  document.getElementById("timer-stop-btn").classList.add("hidden");

  state.counts.uchiban += 1;
  state.exp += 10;

  // 30%の確率で能力値＋1
  const isSuccess = Math.random() < 0.30;
  const banner = document.getElementById("result-stat-up");
  const msg = document.getElementById("result-message");

  if (isSuccess) {
    const pool = {
      teawase: [{ key: "atk", label: "打撃" }, { key: "crt", label: "必殺" }],
      uma: [{ key: "spd", label: "機動" }, { key: "imp", label: "衝力" }],
      hatake: [{ key: "hp", label: "生存" }, { key: "def", label: "統率" }, { key: "sct", label: "偵察" }]
    }[selectedDuty];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    state.stats[picked.key] += 1;

    msg.textContent = "見事な鍛錬でございました！新たな境地に至ったようです。";
    banner.textContent = `${picked.label} が 1 上がった！（経験値＋10）`;
    banner.classList.remove("hidden");
  } else {
    msg.textContent = "本日の務めを果たしました！日々の積み重ねが確かな力となります。（経験値＋10）";
    banner.classList.add("hidden");
  }

  saveState();
  document.getElementById("result-modal").classList.remove("hidden");
}

document.getElementById("close-result-btn").addEventListener("click", () => {
  document.getElementById("result-modal").classList.add("hidden");
});

// 出陣（道場稽古）追加
document.getElementById("add-keiko-btn").addEventListener("click", () => {
  const menu = document.getElementById("keiko-menu").value || "通常稽古";
  const time = Number(document.getElementById("keiko-time").value) || 60;
  const memo = document.getElementById("keiko-memo").value || "";
  const today = new Date().toISOString().slice(0, 10);

  state.keikoLogs.unshift({ date: today, menu, time, memo });
  state.counts.shutsujin += 1;
  state.exp += 35;
  state.stats.hp += 1;

  document.getElementById("keiko-menu").value = "";
  document.getElementById("keiko-memo").value = "";
  saveState();
  alert("出陣完了！経験値＋35、生存＋1を獲得しました。");
});

// 段級位更新
document.getElementById("update-grade-btn").addEventListener("click", () => {
  state.grade = document.getElementById("update-grade-select").value;
  saveState();
  alert(`昇級おめでとうございます！現在の段級位を「${state.grade}」に更新いたしました。`);
});

// 催し物（大会）追加
document.getElementById("add-event-btn").addEventListener("click", () => {
  const title = document.getElementById("event-title").value;
  if (!title) return alert("大会・演武会名を入力してくださいませ。");
  const date = document.getElementById("event-date").value || new Date().toISOString().slice(0, 10);
  const result = document.getElementById("event-result").value || "参加";
  const note = document.getElementById("event-note").value || "";

  state.eventLogs.unshift({ title, date, result, note });
  state.counts.event += 1;
  state.exp += 50;
  state.stats.crt += 1;

  document.getElementById("event-title").value = "";
  document.getElementById("event-result").value = "";
  document.getElementById("event-note").value = "";
  saveState();
  alert("催し物の戦績を刀帳に記録いたしました！（必殺＋1・経験値＋50）");
});

// 設定保存
document.getElementById("save-edit-btn").addEventListener("click", () => {
  state.name = document.getElementById("edit-name").value || state.name;
  state.kana = document.getElementById("edit-kana").value || state.kana;
  state.sword = document.getElementById("edit-sword").value;
  state.school = document.getElementById("edit-school").value || state.school;
  state.quote = document.getElementById("edit-quote").value || state.quote;
  state.color = document.getElementById("edit-color").value;
  saveState();
  alert("剣士情報を更新いたしました。");
});

// JSONバックアップ書き出し
document.getElementById("export-json-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tanren_backup_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

// JSONバックアップ復元
document.getElementById("import-json-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const loaded = JSON.parse(ev.target.result);
      state = loaded;
      saveState();
      document.getElementById("setup-modal").classList.add("hidden");
      alert("バックアップデータの読み込みが完了いたしました！");
    } catch {
      alert("ファイルの読み込みに失敗いたしました。正しいJSONファイルかご確認ください。");
    }
  };
  reader.readAsText(file);
});

renderAll();
