// Vercel Serverless Function: /api/config.js
// Expone las variables de entorno de Supabase al cliente de forma segura.
// Las variables reales se configuran en el dashboard de Vercel, nunca en el código.

export default function handler(req, res) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY;

    if (!url || !key) {
        return res.status(500).json({ error: "Supabase environment variables are not configured." });
    }

    // Solo GET permitido
    if (req.method !== "GET") {
        return res.status(405).json({ error: "Method Not Allowed" });
    }

    // Cabeceras de seguridad
    res.setHeader("Cache-Control", "no-store, no-cache");
    res.setHeader("Content-Type", "application/json");

    return res.status(200).json({ url, key });
}
