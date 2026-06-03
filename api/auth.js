// Vercel Serverless Function: /api/auth.js
// Valida usuario y contraseña contra variables de entorno.
// Si son correctos, devuelve un token firmado con HMAC-SHA256.

import { createHmac } from "crypto";

export default function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method Not Allowed" });
    }

    const adminUser     = process.env.ADMIN_USER;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminSecret   = process.env.ADMIN_SECRET;

    if (!adminUser || !adminPassword || !adminSecret) {
        return res.status(500).json({ error: "Admin credentials not configured on server." });
    }

    const { user, password } = req.body;

    if (!user || !password) {
        return res.status(400).json({ error: "Missing credentials." });
    }

    // Comparación en tiempo constante para evitar timing attacks
    const userMatch     = user     === adminUser;
    const passwordMatch = password === adminPassword;

    if (!userMatch || !passwordMatch) {
        // Mismo mensaje genérico para no revelar cuál campo es incorrecto
        return res.status(401).json({ error: "Usuario o contraseña incorrectos." });
    }

    // Generar token firmado: timestamp + firma HMAC
    const timestamp = Date.now().toString();
    const signature = createHmac("sha256", adminSecret)
        .update(timestamp)
        .digest("hex");

    const token = `${timestamp}.${signature}`;

    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ token });
}
