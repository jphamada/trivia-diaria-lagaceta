# Trivia Mundial 2026 - LA GACETA

App de trivia interactiva con 5 preguntas configurables vía panel de administración.

## Estructura del proyecto

```
trivia-mundial/
├── index.html          # App principal (trivia pública)
├── admin.html          # Panel de administración de preguntas
├── script.js           # Lógica de la trivia
├── admin-script.js     # Lógica del panel admin
├── styles.css          # Estilos compartidos
├── images/             # Imágenes locales de la trivia
├── api/sorteo.js       # (Legacy) Handler Supabase para sorteos
└── package.json
```

## Configuración

### Variables de Supabase

Las credenciales están configuradas directamente en `script.js` y `admin-script.js`:

```js
const SUPABASE_URL = "https://vkwvdhxdwtmdqdmzibex.supabase.co";
const SUPABASE_KEY = "sb_publishable_..."; // Clave pública anon
```

> ⚠️ La clave usada es la **publishable/anon key** (segura para el cliente). No utilices la `service_role` key en el frontend.

### Base de datos en Supabase

Ejecutar el siguiente SQL en el **SQL Editor** del dashboard de Supabase:

```sql
create table preguntas (
  id int primary key,
  pregunta text not null,
  foto text not null,
  opcion_1 text not null,
  opcion_2 text not null,
  opcion_3 text not null,
  opcion_4 text not null,
  correcta int not null check (correcta between 0 and 3)
);

alter table preguntas enable row level security;
create policy "Lectura libre de preguntas" on preguntas for select using (true);
create policy "Inserción libre de preguntas" on preguntas for insert with check (true);
create policy "Actualización libre de preguntas" on preguntas for update using (true) with check (true);
```

## Deploy en servidor online

### Opción A: Vercel / Netlify (recomendado)
1. Subir el proyecto a un repositorio de GitHub.
2. Conectar el repo a Vercel o Netlify.
3. Asegurarse de que `index.html` sea el punto de entrada.
4. El panel de admin (`admin.html`) NO requiere autenticación especial pero tiene `<meta name="robots" content="noindex, nofollow">` para evitar indexación.

### Opción B: Apache / Nginx (servidor propio)
Copiar los archivos del proyecto a la carpeta `public_html` o `www`.  
No se requiere ningún servidor Node.js — la app es 100% estática.

### Seguridad recomendada en servidor
Agregar en la configuración de tu servidor (`.htaccess` para Apache):

```apache
# Proteger el panel de admin con autenticación básica
<Files "admin.html">
    AuthType Basic
    AuthName "Admin"
    AuthUserFile /ruta/a/.htpasswd
    Require valid-user
</Files>

# Cabeceras de seguridad
Header always set X-Content-Type-Options "nosniff"
Header always set X-Frame-Options "DENY"
Header always set Referrer-Policy "strict-origin-when-cross-origin"
```
