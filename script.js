// ─── Configuración: se carga desde /api/config (variables de entorno de Vercel) ──
let questions = [];

const DEFAULT_QUESTIONS = [
    {
        id: 1,
        question: "¿Qué selección fue la primera en ganar dos Mundiales consecutivos?",
        image: "images/02.jpg",
        options: ["Brasil", "Italia", "Alemania", "Uruguay"],
        correctIndex: 1,
    },
    {
        id: 2,
        question: "¿En qué Mundial se implementaron por primera vez las tarjetas amarilla y roja?",
        image: "images/03.jpg",
        options: ["México 1970", "Inglaterra 1966", "Alemania 1974", "España 1982"],
        correctIndex: 0,
    },
    {
        id: 3,
        question: "¿Qué jugador argentino fue el máximo goleador del Mundial 1978?",
        image: "images/04.jpg",
        options: ["Mario Kempes", "Leopoldo Luque", "Daniel Bertoni", "Osvaldo Ardiles"],
        correctIndex: 0,
    },
    {
        id: 4,
        question: "¿Cuál fue la única selección africana que llegó a semifinales de un Mundial hasta 2022?",
        image: "images/05.jpg",
        options: ["Nigeria", "Senegal", "Ghana", "Marruecos"],
        correctIndex: 3,
    },
    {
        id: 5,
        question: "¿Qué selección eliminó a Argentina en el Mundial 2002 en fase de grupos?",
        image: "images/06.jpg",
        options: ["Inglaterra", "Suecia", "Nigeria", "Dinamarca"],
        correctIndex: 1,
    }
];

// ─── Elementos del DOM ───────────────────────────────────────────────────────
const loadingOverlay    = document.getElementById("loading-overlay");
const startScreen       = document.getElementById("start-screen");
const quizScreen        = document.getElementById("quiz-screen");
const loseScreen        = document.getElementById("lose-screen");
const winScreen         = document.getElementById("win-screen");
const startButton       = document.getElementById("start-button");
const restartButtonLose = document.querySelector("#lose-screen #restart-button");
const restartButtonWin  = document.getElementById("restart-button-win");
const questionText      = document.getElementById("question-text");
const optionsContainer  = document.getElementById("options-container");
const progressLabel     = document.getElementById("progress-label");
const progressFill      = document.getElementById("progress-fill");
const progressTrack     = document.querySelector(".progress-track");
const feedback          = document.getElementById("feedback");
const scoreChip         = document.getElementById("score-chip");
const loseScore         = document.getElementById("lose-score");
const quizHeroImage     = document.getElementById("quiz-hero-img");

// ─── Estado del juego ────────────────────────────────────────────────────────
let currentQuestionIndex = 0;
let score = 0;
let isLocked = false;
let answersTimeout = null;

// ─── Inicialización: pide config y luego carga preguntas ─────────────────────
async function init() {
    showLoading(true);
    try {
        const res = await fetch("/api/public-config");
        if (!res.ok) throw new Error("Config endpoint unavailable");

        const { url, key } = await res.json();
        const supabaseClient = supabase.createClient(url, key);

        await fetchQuestions(supabaseClient);
    } catch (err) {
        console.error("No se pudo obtener la configuración:", err);
        // Fallback: usar preguntas por defecto sin Supabase
        questions = DEFAULT_QUESTIONS;
        showLoading(false);
    }
}

// ─── Supabase: Carga de preguntas ─────────────────────────────────────────────
async function fetchQuestions(supabaseClient) {
    try {
        const { data, error } = await supabaseClient
            .from("preguntas")
            .select("id, pregunta, foto, opcion_1, opcion_2, opcion_3, opcion_4, correcta")
            .order("id", { ascending: true })
            .limit(5);

        if (error || !data || data.length === 0) {
            questions = DEFAULT_QUESTIONS;
            if (!error) await seedDatabase(supabaseClient);
        } else {
            questions = data.map(item => ({
                id: item.id,
                question: item.pregunta,
                image: item.foto,
                options: [item.opcion_1, item.opcion_2, item.opcion_3, item.opcion_4],
                correctIndex: item.correcta
            }));
        }
    } catch {
        questions = DEFAULT_QUESTIONS;
    } finally {
        showLoading(false);
    }
}

async function seedDatabase(supabaseClient) {
    try {
        const inserts = DEFAULT_QUESTIONS.map(q =>
            supabaseClient.from("preguntas").insert({
                id: q.id,
                pregunta: q.question,
                foto: q.image,
                opcion_1: q.options[0],
                opcion_2: q.options[1],
                opcion_3: q.options[2],
                opcion_4: q.options[3],
                correcta: q.correctIndex
            })
        );
        await Promise.allSettled(inserts);
    } catch {
        // Silencioso en producción
    }
}

function showLoading(visible) {
    loadingOverlay.style.display = visible ? "flex" : "none";
}

// ─── Navegación de pantallas ─────────────────────────────────────────────────
function showScreen(screen) {
    [startScreen, quizScreen, loseScreen, winScreen].forEach(s => {
        s.classList.remove("screen--active");
        s.setAttribute("aria-hidden", "true");
    });
    screen.classList.add("screen--active");
    screen.removeAttribute("aria-hidden");
    screen.scrollIntoView({ behavior: "instant", block: "start" });
}

// ─── Lógica del juego ────────────────────────────────────────────────────────
function startGame() {
    if (questions.length === 0) return;
    currentQuestionIndex = 0;
    score = 0;
    isLocked = false;
    if (answersTimeout) clearTimeout(answersTimeout);
    scoreChip.textContent = `Aciertos: ${score}`;
    feedback.textContent = "";
    feedback.className = "feedback";
    showScreen(quizScreen);
    renderQuestion();
}

function renderQuestion() {
    const q = questions[currentQuestionIndex];
    if (!q) { renderFinalScreen(); return; }

    const progressPercent = Math.round(((currentQuestionIndex + 1) / questions.length) * 100);

    progressLabel.textContent = `Pregunta ${currentQuestionIndex + 1} de ${questions.length}`;
    progressFill.style.width = `${progressPercent}%`;
    progressTrack.setAttribute("aria-valuenow", progressPercent);
    questionText.textContent = q.question;

    if (quizHeroImage.getAttribute("data-src") !== q.image) {
        quizHeroImage.src = q.image;
        quizHeroImage.setAttribute("data-src", q.image);
    }

    optionsContainer.innerHTML = "";
    feedback.textContent = "";
    feedback.className = "feedback";
    isLocked = false;

    q.options.forEach((option, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "option-btn";
        button.textContent = option;
        button.setAttribute("data-index", index);
        button.addEventListener("click", handleAnswer);
        optionsContainer.appendChild(button);
    });
}

function handleAnswer(e) {
    if (isLocked) return;
    isLocked = true;

    const selectedButton = e.currentTarget;
    const selectedIndex = parseInt(selectedButton.getAttribute("data-index"), 10);
    const q = questions[currentQuestionIndex];
    const isCorrect = selectedIndex === q.correctIndex;

    optionsContainer.querySelectorAll(".option-btn").forEach(btn => { btn.disabled = true; });

    if (isCorrect) {
        score += 1;
        selectedButton.classList.add("is-correct");
        feedback.textContent = "Correcta. Sumaste un punto.";
        feedback.className = "feedback success";
    } else {
        selectedButton.classList.add("is-wrong");
        feedback.textContent = "Incorrecta.";
        feedback.className = "feedback error";
    }

    scoreChip.textContent = `Aciertos: ${score}`;

    answersTimeout = setTimeout(() => {
        currentQuestionIndex += 1;
        if (currentQuestionIndex < questions.length) {
            renderQuestion();
        } else {
            renderFinalScreen();
        }
    }, 1300);
}

function renderFinalScreen() {
    if (score === questions.length) {
        showScreen(winScreen);
    } else {
        loseScore.textContent = `Acertaste ${score} de ${questions.length} preguntas.`;
        showScreen(loseScreen);
    }
}

// ─── Event listeners ─────────────────────────────────────────────────────────
startButton.addEventListener("click", startGame);
restartButtonLose.addEventListener("click", startGame);
restartButtonWin.addEventListener("click", startGame);

// ─── Inicialización ──────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", init);