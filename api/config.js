// Vercel Serverless Function: /api/config.js
// Expone las variables de entorno de Supabase al cliente de forma segura.
// Requiere un token de admin válido (firmado con HMAC) en el header Authorization.
// Solo el panel de admin llama a este endpoint; la trivia pública usa /api/public-config.

import { createHmac, timingSafeEqual } from "crypto";

const TOKEN_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 horas de validez

function verifyToken(token, secret) {
    if (!token || typeof token !== "string") return false;
    const parts = token.split(".");
    if (parts.length !== 2) return false;

    const [timestamp, signature] = parts;
    const ts = parseInt(timestamp, 10);
    if (isNaN(ts)) return false;

    // Verificar expiración
    if (Date.now() - ts > TOKEN_MAX_AGE_MS) return false;

    // Verificar firma con timingSafeEqual para evitar timing attacks
    const expected = createHmac("sha256", secret).update(timestamp).digest("hex");
    try {
        return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    } catch {
        return false;
    }
}

export default function handler(req, res) {
    if (req.method !== "GET") {
        return res.status(405).json({ error: "Method Not Allowed" });
    }

    const adminSecret = process.env.ADMIN_SECRET;
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY;

    if (!url || !key || !adminSecret) {
        return res.status(500).json({ error: "Environment variables not configured." });
    }

    // Validar token de autenticación del admin
    const authHeader = req.headers["authorization"] || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!verifyToken(token, adminSecret)) {
        return res.status(401).json({ error: "Unauthorized. Token inválido o expirado." });
    }

    res.setHeader("Cache-Control", "no-store, no-cache");
    res.setHeader("Content-Type", "application/json");
    return res.status(200).json({ url, key });
}
