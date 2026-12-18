
const reactionScreen = document.getElementById("reaction-screen");
const reactionMessage = document.getElementById("reaction-message");
const reactionHint = document.getElementById("reaction-hint");
const startButton = document.getElementById("start-button");
const reactionResult = document.getElementById("reaction-result");

const TOTAL_ATTEMPTS = 5;

let attempts = [];
let startTime = 0;
let timeoutId = null;
let isWaiting = false;
let isReady = false;

function startTest() {
    attempts = [];
    reactionResult.textContent = "";
    startButton.disabled = true;

    nextAttempt();
}

function nextAttempt() {
    isWaiting = true;
    isReady = false;

    reactionScreen.classList.remove("ready");
    reactionScreen.classList.add("waiting");

    reactionMessage.textContent = "Жди зелёного сигнала...";
    reactionHint.textContent = `Попытка ${attempts.length + 1} из ${TOTAL_ATTEMPTS}`;

    const delay = Math.random() * 3000 + 2000;

    timeoutId = setTimeout(() => {
        isWaiting = false;
        isReady = true;

        reactionScreen.classList.remove("waiting");
        reactionScreen.classList.add("ready");

        reactionMessage.textContent = "ЖМИ!";
        startTime = performance.now();
    }, delay);
}

function finishAttempt() {
    if (isReady) {
        const reactionTime = Math.round(performance.now() - startTime);

        attempts.push(reactionTime);

        isReady = false;

        reactionScreen.classList.remove("ready");

        if (attempts.length < TOTAL_ATTEMPTS) {
            reactionMessage.textContent = `${reactionTime} мс`;
            reactionHint.textContent = "Нажми кнопку ниже для следующей попытки";
            startButton.textContent = "Следующая попытка";
            startButton.disabled = false;
        } else {
            showResults();
        }

    } else if (isWaiting) {
        clearTimeout(timeoutId);

        isWaiting = false;

        reactionScreen.classList.remove("waiting");

        reactionMessage.textContent = "Слишком рано!";
        reactionHint.textContent = "Ты нажал до зелёного сигнала. Попробуй ещё раз.";
        startButton.textContent = "Повторить тест";
        startButton.disabled = false;

        attempts = [];
    }
}

function showResults() {
    const average = Math.round(
        attempts.reduce((sum, value) => sum + value, 0) / attempts.length
    );

    const best = Math.min(...attempts);

    reactionMessage.textContent = "Тест завершён!";
    reactionHint.textContent = "Все 5 попыток выполнены.";

    reactionResult.textContent =
        `Средняя реакция: ${average} мс | Лучший результат: ${best} мс`;

    startButton.textContent = "Пройти заново";
    startButton.disabled = false;
}

startButton.addEventListener("click", () => {
    if (attempts.length === 0 || attempts.length === TOTAL_ATTEMPTS) {
        startTest();
    } else {
        nextAttempt();
    }
});

reactionScreen.addEventListener("click", finishAttempt);