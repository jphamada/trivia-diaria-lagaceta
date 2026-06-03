// ─── Configuración: se carga desde /api/config (variables de entorno de Vercel) ──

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

// ─── Referencias del DOM ─────────────────────────────────────────────────────
const container  = document.getElementById("questions-container");
const loadingEl  = document.getElementById("loading");

// ─── Inicialización: pide config y luego carga preguntas ─────────────────────
async function init() {
    try {
        const res = await fetch("/api/config");
        if (!res.ok) throw new Error("Config endpoint unavailable");
        const { url, key } = await res.json();
        const supabaseClient = supabase.createClient(url, key);
        await loadAdminData(supabaseClient);
    } catch (err) {
        console.error("No se pudo obtener la configuración:", err);
        renderEditor(DEFAULT_QUESTIONS, null);
    }
}

// ─── Carga de datos del admin ─────────────────────────────────────────────────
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
    } catch (err) {
        console.error("Could not seed database:", err);
    }
}

async function loadAdminData(supabaseClient) {
    try {
        const { data, error } = await supabaseClient
            .from("preguntas")
            .select("*")
            .order("id", { ascending: true });

        if (error) {
            console.error("Error fetching database", error);
            alert("Error al conectar con la base de datos de Supabase. Verifique las políticas de RLS o la creación de la tabla.");
            renderEditor(DEFAULT_QUESTIONS, supabaseClient);
            return;
        }

        if (data && data.length > 0) {
            const formatted = data.map(item => ({
                id: item.id,
                question: item.pregunta,
                image: item.foto,
                options: [item.opcion_1, item.opcion_2, item.opcion_3, item.opcion_4],
                correctIndex: item.correcta
            }));
            renderEditor(formatted, supabaseClient);
        } else {
            console.log("Table is empty, seeding defaults...");
            await seedDatabase(supabaseClient);
            setTimeout(() => loadAdminData(supabaseClient), 1000);
        }
    } catch (err) {
        console.error(err);
        renderEditor(DEFAULT_QUESTIONS, supabaseClient);
    }
}

// ─── Renderizado del editor ──────────────────────────────────────────────────
function renderEditor(questionsArray, supabaseClient) {
    loadingEl.style.display = "none";
    container.style.display = "grid";
    container.innerHTML = "";

    const activeQuestions = questionsArray.slice(0, 5);

    activeQuestions.forEach((q) => {
        const card = document.createElement("div");
        card.className = "question-card";
        card.id = `card-${q.id}`;

        card.innerHTML = `
            <span class="card-number">Pregunta ${q.id}</span>
            <h3>Configuración de Tarjeta</h3>
            
            <form id="form-${q.id}" class="sorteo-form" style="margin-bottom: 0;">
                <div class="form-group">
                    <label>Pregunta</label>
                    <input type="text" name="pregunta" value="${q.question.replace(/"/g, '&quot;')}" required />
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>URL de la Foto</label>
                        <input type="text" name="foto" id="img-url-${q.id}" value="${q.image}" required />
                    </div>
                    <div class="image-preview">
                        <img id="preview-${q.id}" src="${q.image}" onerror="this.src='https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=400&q=80'" />
                    </div>
                </div>

                <div class="options-group">
                    <label style="font-size: 0.85rem; font-weight: 700; color: var(--muted);">Opciones y Respuesta Correcta (Seleccioná la correcta)</label>
                    
                    <div class="option-edit-row">
                        <label class="correct-radio-label">
                            <input type="radio" name="correcta-${q.id}" value="0" ${q.correctIndex === 0 ? "checked" : ""} />
                        </label>
                        <input type="text" name="opcion_1" value="${q.options[0].replace(/"/g, '&quot;')}" placeholder="Opción A" required />
                    </div>

                    <div class="option-edit-row">
                        <label class="correct-radio-label">
                            <input type="radio" name="correcta-${q.id}" value="1" ${q.correctIndex === 1 ? "checked" : ""} />
                        </label>
                        <input type="text" name="opcion_2" value="${q.options[1].replace(/"/g, '&quot;')}" placeholder="Opción B" required />
                    </div>

                    <div class="option-edit-row">
                        <label class="correct-radio-label">
                            <input type="radio" name="correcta-${q.id}" value="2" ${q.correctIndex === 2 ? "checked" : ""} />
                        </label>
                        <input type="text" name="opcion_3" value="${q.options[2].replace(/"/g, '&quot;')}" placeholder="Opción C" required />
                    </div>

                    <div class="option-edit-row">
                        <label class="correct-radio-label">
                            <input type="radio" name="correcta-${q.id}" value="3" ${q.correctIndex === 3 ? "checked" : ""} />
                        </label>
                        <input type="text" name="opcion_4" value="${q.options[3].replace(/"/g, '&quot;')}" placeholder="Opción D" required />
                    </div>
                </div>

                <div class="btn-container">
                    <button type="submit" class="save-btn" id="save-btn-${q.id}">Guardar Tarjeta ${q.id}</button>
                </div>
                <div class="status-msg" id="status-${q.id}"></div>
            </form>
        `;

        container.appendChild(card);

        // Previsualización en tiempo real
        const imgInput = card.querySelector(`#img-url-${q.id}`);
        const preview  = card.querySelector(`#preview-${q.id}`);
        imgInput.addEventListener("input", (e) => { preview.src = e.target.value; });

        // Guardar
        const form = card.querySelector(`#form-${q.id}`);
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (!supabaseClient) {
                document.getElementById(`status-${q.id}`).textContent = "✗ Sin conexión a Supabase.";
                document.getElementById(`status-${q.id}`).className = "status-msg error";
                return;
            }
            await saveQuestion(q.id, form, supabaseClient);
        });
    });
}

// ─── Guardar pregunta en Supabase ────────────────────────────────────────────
async function saveQuestion(id, form, supabaseClient) {
    const btn    = document.getElementById(`save-btn-${id}`);
    const status = document.getElementById(`status-${id}`);
    const originalText = btn.textContent;

    btn.textContent = "Guardando...";
    btn.disabled = true;
    status.className = "status-msg";
    status.textContent = "";

    const formData  = new FormData(form);
    const pregunta  = (formData.get("pregunta")  || "").trim();
    const foto      = (formData.get("foto")      || "").trim();
    const opcion_1  = (formData.get("opcion_1")  || "").trim();
    const opcion_2  = (formData.get("opcion_2")  || "").trim();
    const opcion_3  = (formData.get("opcion_3")  || "").trim();
    const opcion_4  = (formData.get("opcion_4")  || "").trim();
    const correctaRaw = formData.get(`correcta-${id}`);
    const correcta  = correctaRaw !== null ? parseInt(correctaRaw, 10) : NaN;

    if (!pregunta || !foto || !opcion_1 || !opcion_2 || !opcion_3 || !opcion_4 || isNaN(correcta)) {
        status.className = "status-msg error";
        status.textContent = "✗ Completá todos los campos y seleccioná la respuesta correcta.";
        btn.textContent = originalText;
        btn.disabled = false;
        return;
    }

    try {
        const { error } = await supabaseClient
            .from("preguntas")
            .upsert({ id, pregunta, foto, opcion_1, opcion_2, opcion_3, opcion_4, correcta });

        if (error) throw error;

        status.className = "status-msg success";
        status.textContent = "✓ Cambios guardados correctamente";
    } catch (err) {
        console.error("Error saving:", err);
        const errMsg = err.message || err.details || "Error desconocido";
        status.className = "status-msg error";
        status.textContent = `✗ Error al guardar: ${errMsg}`;
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}

// ─── Arranque ────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", init);
