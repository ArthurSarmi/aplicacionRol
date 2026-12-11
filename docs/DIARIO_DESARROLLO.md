# Diario de Desarrollo — Rollemaster DAW

Registro cronológico de decisiones técnicas, pasos ejecutados, incidencias resueltas, verificaciones y *commits* realizados a lo largo del desarrollo del Proyecto Intermodular (CFGS DAW). Pensado para trazabilidad del proyecto y apoyo directo a la redacción de la memoria final.

---

## Sesión 1 — 11/12/2026

### 1. Inicialización del repositorio y conexión con GitHub
- **Módulo DAW relacionado:** Despliegue de Aplicaciones Web (DAW).
- **Acciones realizadas:**
  1. Revisión de la documentación previa ([PROYECTO_ROL.md](PROYECTO_ROL.md), [PLAN_FASES_DESARROLLO.md](PLAN_FASES_DESARROLLO.md)), las reglas del espacio de trabajo (`.agents/rules/project-rules.md`) y los datos semilla iniciales (`supabase/seed.sql`).
  2. Creación de `.gitignore` protegiendo archivos sensibles (`.env`, `.env.*.local`), dependencias (`node_modules/`), compilación (`dist/`) y temporales de editor/Supabase.
  3. Inicialización de Git local con rama principal `main` y creación de la rama de trabajo `develop`.
  4. Vinculación con el repositorio remoto `https://github.com/ArthurSarmi/aplicacionRol.git` y primer *push* de ambas ramas.
- **Commit asociado:** `ebae9ad` — `chore: inicializacion de repositorio con documentacion, reglas y seed SQL`.

---

### 2. Fase 0 — Configuración del Entorno, Estructura y Conexión con Supabase
- **Módulos DAW relacionados:** DWEC, DIW, DWES y DAW.
- **Decisiones técnicas tomadas:**
  - **Lenguaje Frontend:** JavaScript (JSX) con **React 18.3** y **Vite 6**, alineado con el plan de fases y asegurando plena compatibilidad con `react-pdf` v9 y `framer-motion` v11.
  - **Sistema de estilos camaleónico (DIW):** Tailwind CSS v3 configurado con variables CSS en formato de canales RGB (`rgb(var(--color-*) / <alpha-value>)`) en `src/styles/index.css` y `tailwind.config.js`, permitiendo alternar dinámicamente `data-system="dnd5e"` vs. `data-system="l5r"` y modo `.dark` / `.light` sin hardcodear colores en los componentes.
  - **Tipografías temáticas:** Carga desde Google Fonts en `index.html` (`Cinzel` + `Inter` para D&D 5e; `Cormorant Garamond` + `Plus Jakarta Sans` para L5R).
  - **Seguridad en cliente (DWES):** Uso exclusivo de la clave pública (`VITE_SUPABASE_ANON_KEY`) a través de `.env` (ignorado por Git) y plantilla `.env.example` versionada.
- **Estructura de archivos creada:**
  - Configuración raíz: `package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `.env.example` y `.env` (local).
  - Estructura modular por dominio en `src/`:
    - `src/components/{ui, dice, character, master, manuals}/`
    - `src/context/`, `src/hooks/`, `src/pages/`
    - `src/lib/supabaseClient.js` (cliente Supabase + función `comprobarConexionSupabase()` con comprobación real contra `/auth/v1/settings`)
    - `src/styles/index.css`
    - `src/main.jsx` (con `BrowserRouter`) y `src/App.jsx` (pantalla temporal de verificación de Fase 0 con selector D&D/L5R, modo claro/oscuro y diagnóstico en vivo de Supabase).
- **Incidencias encontradas y resueltas:**
  - *Directiva de ejecución de PowerShell en Windows:* Al ejecutar `npm` directamente en PowerShell se bloqueó `npm.ps1` por no estar firmado digitalmente. Se resolvió invocando el binario `npm.cmd` sin necesidad de alterar directivas del sistema.
  - *Validación real de Supabase:* `supabase.auth.getSession()` comprueba sesión local sin realizar petición de red si no hay sesión iniciada. Se mejoró `comprobarConexionSupabase()` para validar además la respuesta HTTP de `${VITE_SUPABASE_URL}/auth/v1/settings` con el encabezado `apikey`.
- **Configuración de Supabase:**
  - Creación del proyecto en Supabase (`https://woygnsicaskxhdgurrvm.supabase.co`, región Europa) y configuración de la URL y clave pública (`publishable`) en `.env`.
- **Verificación (Checklist Fase 0):**
  - [x] Instalación limpia de dependencias (`192` paquetes con `npm.cmd install`).
  - [x] Compilación de producción sin errores (`vite build` → `dist/` generado correctamente).
  - [x] Servidor de desarrollo verificado en `http://localhost:5173/` (respuesta HTTP `200`).
  - [x] Conectividad real verificada contra Supabase (respuesta HTTP `200` en `/auth/v1/settings`).
  - [x] `.env` verificado fuera del control de versiones.
  - [x] Código subido a GitHub en `develop` y sincronizado en `main`.
- **Commit asociado:** `b33c480` — `feat(fase-0): configuracion base Vite, React 18, Tailwind camaleonico y cliente Supabase`.
- **Evidencias recomendadas para la memoria DAW:**
  - Captura de `http://localhost:5173/` en modo **D&D 5e oscuro** y en modo **L5R claro** mostrando el indicador verde **Cliente conectado**.
  - Captura de la estructura de carpetas en el editor y del historial de ramas/commits en GitHub.
