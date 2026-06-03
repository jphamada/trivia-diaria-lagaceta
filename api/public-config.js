// Vercel Serverless Function: /api/public-config.js
// Devuelve solo la configuración necesaria para la trivia pública (lectura de preguntas).
// No requiere autenticación de admin — Supabase RLS garantiza acceso de solo lectura.

export default function handler(req, res) {
    if (req.method !== "GET") {
        return res.status(405).json({ error: "Method Not Allowed" });
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY;

    if (!url || !key) {
        return res.status(500).json({ error: "Supabase environment variables not configured." });
    }

    res.setHeader("Cache-Control", "no-store, no-cache");
    res.setHeader("Content-Type", "application/json");
    return res.status(200).json({ url, key });
}
