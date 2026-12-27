const reactionScreen = document.getElementById("reaction-screen");
const reactionIcon = document.getElementById("reaction-icon");
const reactionMessage = document.getElementById("reaction-message");
const reactionHint = document.getElementById("reaction-hint");
const startButton = document.getElementById("start-button");
const reactionResult = document.getElementById("reaction-result");

const statMedian = document.getElementById("stat-median");
const statBest = document.getElementById("stat-best");
const statProgress = document.getElementById("stat-progress");
const statFalse = document.getElementById("stat-false");

const modeButtons = Array.from(document.querySelectorAll(".mode-button"));
const copyProtocolButton = document.getElementById("copy-protocol-button");
const clearHistoryButton = document.getElementById("clear-history-button");
const historyList = document.getElementById("history-list");

const factorInputs = Array.from(document.querySelectorAll("#factors-grid input[type='checkbox']"));
const factorsSummary = document.getElementById("factors-summary");

const TOTAL_ATTEMPTS = 5;
const STORAGE_KEY = "cs2_lab_history_v1";

const MODE_NAMES = {
    simple: "Простая реакция",
    choice: "Реакция выбора",
    audio: "Слуховой тест"
};

let currentMode = "simple";
let attempts = [];
let falseStarts = 0;
let startTime = 0;
let timeoutId = null;
let trapTimeoutId = null;

let phase = "idle"; // idle | waiting | ready | trap | review
let lastSummaryText = "";

function clearTimers() {
    clearTimeout(timeoutId);
    clearTimeout(trapTimeoutId);
    timeoutId = null;
    trapTimeoutId = null;
}

function playBeep(freq = 780, durationMs = 160) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.value = 0.12;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        setTimeout(() => {
            osc.stop();
            ctx.close();
        }, durationMs);
    } catch (_) {
        // Игнорируем блокировку звука браузером до взаимодействия
    }
}

function getMedian(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0
        ? sorted[mid]
        : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function updateStatsUI() {
    statProgress.textContent = `${attempts.length} / ${TOTAL_ATTEMPTS}`;
    statFalse.textContent = String(falseStarts);

    if (attempts.length === 0) {
        statMedian.textContent = "—";
        statBest.textContent = "—";
        return;
    }

    statMedian.textContent = `${getMedian(attempts)} мс`;
    statBest.textContent = `${Math.min(...attempts)} мс`;
}

function resetScreenClasses() {
    reactionScreen.classList.remove("waiting", "ready", "choice-target", "choice-trap");
}

function getSelectedFactors() {
    return factorInputs.filter((el) => el.checked).map((el) => el.dataset.factor);
}

function updateFactorsSummary() {
    const selected = getSelectedFactors();
    factorsSummary.textContent = selected.length
        ? `Активные факторы: ${selected.join(", ")}.`
        : "Отметь факторы перед тестом — они автоматически добавятся в строку для протокола.";
}

function loadHistory() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch (_) {
        return [];
    }
}

function saveHistoryEntry(entry) {
    const list = loadHistory();
    list.unshift(entry);
    const trimmed = list.slice(0, 8);
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (_) {
        // Игнорируем ошибки хранилища
    }
    renderHistory();
}

function renderHistory() {
    const list = loadHistory();
    if (!list.length) {
        historyList.innerHTML = "<li>Пока нет сохранённых серий.</li>";
        return;
    }
    historyList.innerHTML = list
        .map((item) => `<li>${item.date} · ${item.mode} · медиана ${item.median} мс (лучший ${item.best} мс, фальстартов ${item.falseStarts})</li>`)
        .join("");
}

function startSeries() {
    clearTimers();
    attempts = [];
    falseStarts = 0;
    lastSummaryText = "";
    reactionResult.textContent = "";
    updateStatsUI();
    startButton.disabled = true;
    nextAttempt();
}

function nextAttempt() {
    clearTimers();
    resetScreenClasses();
    phase = "waiting";
    startButton.disabled = true;

    const attemptNum = attempts.length + 1;
    reactionHint.textContent = `Попытка ${attemptNum} из ${TOTAL_ATTEMPTS}`;

    if (currentMode === "audio") {
        reactionIcon.textContent = "🎧";
        reactionMessage.textContent = "Жди звуковой сигнал...";
    } else {
        reactionScreen.classList.add("waiting");
        reactionIcon.textContent = "⏳";
        reactionMessage.textContent = currentMode === "choice"
            ? "Жди СИНИЙ сигнал (красный — не жать)"
            : "Жди зелёный сигнал...";
    }

    const delay = Math.random() * 2600 + 1600;

    timeoutId = setTimeout(() => {
        if (currentMode === "choice" && Math.random() < 0.35) {
            phase = "trap";
            resetScreenClasses();
            reactionScreen.classList.add("choice-trap");
            reactionIcon.textContent = "✕";
            reactionMessage.textContent = "КРАСНЫЙ — НЕ ЖМИ!";
            reactionHint.textContent = "Подожди, ложный сигнал пропадёт сам";

            trapTimeoutId = setTimeout(() => {
                if (phase === "trap") {
                    nextAttempt();
                }
            }, 1300);
            return;
        }

        phase = "ready";
        resetScreenClasses();

        if (currentMode === "choice") {
            reactionScreen.classList.add("choice-target");
            reactionIcon.textContent = "◆";
            reactionMessage.textContent = "СИНИЙ — ЖМИ!";
        } else if (currentMode === "audio") {
            reactionIcon.textContent = "🔊";
            reactionMessage.textContent = "СИГНАЛ! ЖМИ!";
            playBeep(840, 170);
        } else {
            reactionScreen.classList.add("ready");
            reactionIcon.textContent = "⚡";
            reactionMessage.textContent = "ЖМИ!";
        }

        startTime = performance.now();
    }, delay);
}

function handleScreenClick() {
    if (phase === "waiting") {
        clearTimers();
        falseStarts += 1;
        phase = "review";
        resetScreenClasses();
        updateStatsUI();

        reactionIcon.textContent = "!";
        reactionMessage.textContent = "Слишком рано!";
        reactionHint.textContent = "Нажми кнопку ниже, чтобы повторить попытку";
        startButton.textContent = "Повторить попытку";
        startButton.disabled = false;
        return;
    }

    if (phase === "trap") {
        clearTimers();
        falseStarts += 1;
        phase = "review";
        resetScreenClasses();
        updateStatsUI();

        reactionIcon.textContent = "✕";
        reactionMessage.textContent = "Ложный клик!";
        reactionHint.textContent = "В режиме выбора на красный сигнал нажимать не нужно";
        startButton.textContent = "Повторить попытку";
        startButton.disabled = false;
        return;
    }

    if (phase === "ready") {
        const reactionTime = Math.round(performance.now() - startTime);
        attempts.push(reactionTime);
        phase = "review";
        resetScreenClasses();
        updateStatsUI();

        if (attempts.length < TOTAL_ATTEMPTS) {
            reactionIcon.textContent = "✓";
            reactionMessage.textContent = `${reactionTime} мс`;
            reactionHint.textContent = "Нажми кнопку ниже для следующей попытки";
            startButton.textContent = "Следующая попытка";
            startButton.disabled = false;
        } else {
            finishSeries();
        }
    }
}

function finishSeries() {
    clearTimers();
    phase = "idle";
    resetScreenClasses();

    const median = getMedian(attempts);
    const best = Math.min(...attempts);
    const average = Math.round(attempts.reduce((a, b) => a + b, 0) / attempts.length);
    const factors = getSelectedFactors();

    reactionIcon.textContent = "★";
    reactionMessage.textContent = "Серия завершена!";
    reactionHint.textContent = `Попытки: ${attempts.join(", ")} мс`;

    reactionResult.textContent =
        `Медиана: ${median} мс | Среднее: ${average} мс | Лучший: ${best} мс | Фальстартов: ${falseStarts}`;

    const now = new Date().toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    });

    lastSummaryText =
        `CS2 LAB | ${MODE_NAMES[currentMode]} | Попытки: ${attempts.join("/")} мс | ` +
        `Медиана: ${median} мс | Лучший: ${best} мс | Фальстарты: ${falseStarts}` +
        (factors.length ? ` | Факторы: ${factors.join(", ")}` : "");

    saveHistoryEntry({
        date: now,
        mode: MODE_NAMES[currentMode],
        median,
        best,
        falseStarts
    });

    startButton.textContent = "Пройти заново";
    startButton.disabled = false;
}

modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        const nextMode = btn.dataset.mode;
        if (nextMode === currentMode) return;

        currentMode = nextMode;
        modeButtons.forEach((b) => b.classList.toggle("is-active", b === btn));

        clearTimers();
        attempts = [];
        falseStarts = 0;
        phase = "idle";
        resetScreenClasses();
        updateStatsUI();

        reactionIcon.textContent = currentMode === "audio" ? "🎧" : "⚡";
        reactionMessage.textContent = "ГОТОВ К ТЕСТУ?";
        reactionHint.textContent = `Режим: ${MODE_NAMES[currentMode]}. Нажми кнопку ниже.`;
        reactionResult.textContent = "ТВОЙ РЕЗУЛЬТАТ ПОЯВИТСЯ ЗДЕСЬ";
        startButton.textContent = "НАЧАТЬ ТЕСТ";
        startButton.disabled = false;
    });
});

startButton.addEventListener("click", () => {
    if (phase === "review" && attempts.length < TOTAL_ATTEMPTS) {
        nextAttempt();
    } else {
        startSeries();
    }
});

reactionScreen.addEventListener("click", handleScreenClick);

copyProtocolButton.addEventListener("click", async () => {
    if (!lastSummaryText) {
        reactionResult.textContent = "СНАЧАЛА ЗАВЕРШИ СЕРИЮ ИЗ 5 ПОПЫТОК";
        return;
    }
    try {
        await navigator.clipboard.writeText(lastSummaryText);
        reactionResult.textContent = "СКОПИРОВАНО ДЛЯ ПРОТОКОЛА";
    } catch (_) {
        reactionResult.textContent = lastSummaryText;
    }
});

clearHistoryButton.addEventListener("click", () => {
    try {
        localStorage.removeItem(STORAGE_KEY);
    } catch (_) {
        // Игнорируем ошибки хранилища
    }
    renderHistory();
});

factorInputs.forEach((el) => el.addEventListener("change", updateFactorsSummary));

updateStatsUI();
updateFactorsSummary();
renderHistory();
