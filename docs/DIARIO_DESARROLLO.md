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


---

### 3. Fase 1 — Base de Datos Inicial, Autenticación, RLS y Perfil de Usuario
- **Módulos DAW relacionados:** DWES / Bases de Datos, DWEC y DIW.
- **Decisiones técnicas tomadas:**
  - **Migración SQL idempotente (`supabase/migrations/01_fase1_auth_campanas.sql`):** Creación de las tablas `public.perfiles`, `public.campanas` y `public.participantes_campana`, junto con el *trigger* `on_auth_user_created` (`handle_new_user()`) con manejo de colisiones `unique_violation` en `nombre_usuario`.
  - **Seguridad RLS sin recursión:** Definición de funciones auxiliares `SECURITY DEFINER` (`es_miembro_campana`, `es_master_campana`, `comparte_campana_con`) con `SET search_path = public` para evitar la recursión infinita de PostgreSQL en políticas sobre `participantes_campana`.
  - **Storage seguro:** Creación de los *buckets* `avatares` (público en lectura, escritura restringida a la carpeta `{auth.uid()}/*`, límite 2 MB) y `manuales-pdf` (estrictamente privado por usuario, límite 50 MB).
  - **Desacoplamiento en `AuthContext`:** La consulta a `public.perfiles` se ejecuta en un `useEffect` independiente de `onAuthStateChange` para evitar bloqueos internos del cliente de Supabase Auth v2.
  - **Experiencia en español de España:** Traducción centralizada de errores de Supabase Auth en `src/lib/authErrors.js` y navegación móvil con barra inferior fija en `AppShell`.
- **Archivos creados y modificados:**
  - Base de datos: `supabase/migrations/01_fase1_auth_campanas.sql`.
  - Estado y utilidades: `src/context/AuthContext.jsx`, `src/lib/authErrors.js`.
  - Componentes de enrutamiento y layout: `src/components/ui/ProtectedRoute.jsx`, `src/components/ui/PublicOnlyRoute.jsx`, `src/components/ui/AuthLayout.jsx`, `src/components/ui/AppShell.jsx`.
  - Páginas: `src/pages/LoginPage.jsx`, `src/pages/RegisterPage.jsx`, `src/pages/ForgotPasswordPage.jsx`, `src/pages/UpdatePasswordPage.jsx`, `src/pages/DashboardPage.jsx`, `src/pages/ProfilePage.jsx` y `src/App.jsx`.
- **Incidencias encontradas y resueltas:**
  - *Pantalla en blanco tras cambio de rama con Vite encendido:* Al hacer `git checkout main` en Fase 0 mientras el servidor de desarrollo seguía activo, Vite recargó momentáneamente sin `vite.config.js` ni `@vitejs/plugin-react`, compilando JSX a `React.createElement` sin `React` en ámbito y creando una caché `.vite/` en raíz. Solución: reiniciar el servidor de Vite en limpio, eliminar `.vite/` y añadir `.vite` a `.gitignore`.
  - *Error `permission denied for table perfiles` al actualizar el perfil:* En PostgreSQL, además de las políticas RLS, el rol `authenticated` requería permisos explícitos `GRANT` sobre el esquema `public`, las tablas y las funciones auxiliares. Solución: añadir bloque `GRANT` y respaldo seguro (*backfill*) de perfiles en `01_fase1_auth_campanas.sql`.
  - *Pruebas sin límite de correos en desarrollo:* Se optó por desactivar temporalmente "Confirm email" en Supabase durante el desarrollo local para agilizar pruebas (se reactivará para pruebas finales de verificación de correo y despliegue).
- **Verificación (Checklist Fase 1):**
  - [x] Tablas `perfiles`, `campanas`, `participantes_campana`, trigger `handle_new_user`, RLS y *buckets* (`avatares`, `manuales-pdf`) ejecutados en Supabase.
  - [x] Redirección automática a `/login` al intentar acceder sin sesión a `/dashboard`.
  - [x] Registro de usuario, creación automática de fila en `public.perfiles` y acceso a `/dashboard`.
  - [x] Edición completa de perfil (`nombre_mostrar`, `biografia`, `tema_interfaz`, `sistema_favorito`, preferencias y subida de avatar a Storage) verificada en vivo.
  - [x] Flujos de recuperación (`/recuperar-password` → `/actualizar-password`) implementados y compilados sin errores (`vite build`).
- **Commit asociado:** `feat(fase-1): esquema SQL inicial, RLS, autenticacion completa y perfil con avatar` (rama `develop` y sincronizado en `main`).
- **Evidencias recomendadas para la memoria DAW:**
  - Captura del **Schema Visualizer** de Supabase mostrando `perfiles`, `campanas` y `participantes_campana`.
  - Captura de las políticas RLS activas en Supabase y de la pantalla `/perfil` tras guardar cambios y avatar.


---

### 4. Fase 2 — Sistema de Diseño Camaleónico, Campañas, Roles Dinámicos y Demos
- **Módulos DAW relacionados:** DWEC, DIW y DWES / Bases de Datos.
- **Decisiones técnicas tomadas:**
  - **Contexto camaleónico centralizado (`ThemeContext`):** Unifica el sistema visual activo (`data-system="dnd5e|l5r"`), el modo claro/oscuro y el conmutador global `modoEnPartida` (`preparacion` vs. `en_partida`). En el Dashboard respeta el `sistema_favorito` del perfil, y al entrar en una campaña fuerza automáticamente el tema del `sistema_juego` de dicha campaña.
  - **Roles contextuales y seguridad de invitaciones (`02_fase2_campanas_demo.sql`):**
    - Trigger `on_campaign_created` (`handle_new_campaign`) que asigna automáticamente el rol `master` al creador de la campaña en `participantes_campana`.
    - Función RPC `unirse_campana_por_codigo(p_codigo TEXT)` con `SECURITY DEFINER` para permitir unirse como `jugador` mediante código de invitación sin exponer campañas privadas por `SELECT` directo.
    - Carga idempotente de las 2 campañas de demostración públicas (`DEMO-DND5` y `DEMO-L5R5`).
  - **Simulador de rol en Demos:** Dentro de las campañas `es_demo = true`, el usuario puede alternar en vivo entre **Vista Jugador** y **Vista Máster** para explorar ambos roles sin cambiar de cuenta.
  - **Gestión completa de campañas:** Creación con código legible en mesa (`generarCodigoInvitacion`), copia en 1 clic, regeneración de código, edición de título/sinopsis y eliminación/abandono con modal de confirmación (ocultando controles administrativos al activar **Modo En Partida**).
- **Archivos creados y modificados:**
  - Base de datos: `supabase/migrations/02_fase2_campanas_demo.sql`.
  - Contextos y utilidades: `src/context/ThemeContext.jsx`, `src/context/CampaignContext.jsx`, `src/lib/campaignUtils.js` (y limpieza de escritura directa al DOM en `src/context/AuthContext.jsx`).
  - Componentes: `src/components/ui/Modal.jsx`, `src/components/ui/AppShell.jsx`, `src/components/ui/AuthLayout.jsx`, `src/components/campaigns/CampaignCard.jsx`, `src/components/campaigns/CreateCampaignModal.jsx`, `src/components/campaigns/JoinCampaignModal.jsx`, `src/components/campaigns/EditCampaignModal.jsx`.
  - Páginas y rutas: `src/pages/DashboardPage.jsx`, `src/pages/CampaignPage.jsx` (`/campana/:id`) y `src/App.jsx`.
- **Incidencias encontradas y resueltas:**
  - *Campañas demo no visibles hasta recargar:* Si el usuario ejecutaba la migración SQL mientras el Dashboard ya estaba montado, el listado permanecía vacío hasta refrescar la pestaña. Se añadió un botón **Comprobar ahora** en el bloque de demostración para reconsultar `campanas` al instante.
- **Verificación (Checklist Fase 2):**
  - [x] Al entrar en la Demo de D&D 5e y luego en la Demo de L5R, toda la paleta de colores y tipografías cambian automáticamente (incluyendo el widget interactivo de los 5 Anillos en L5R).
  - [x] Roles dinámicos verificados: el creador recibe rol `master` en su campaña, puede copiar/regenerar código y editar/eliminar; los invitados por código entran con rol `jugador`; y en Demos se puede alternar entre ambas vistas.
  - [x] El conmutador global **Preparación / En Partida** oculta los controles de edición/configuración al activar el modo mesa.
  - [x] Compilación limpia (`vite build`) sin errores ni advertencias de consola.
- **Commit asociado:** `feat(fase-2): sistema camaleonico, campañas con roles dinamicos, invitaciones RPC y demos` (rama `develop` y sincronizado en `main`).
- **Evidencias recomendadas para la memoria DAW:**
  - Capturas comparativas entrando en la **Demo D&D 5e** (dorado/carmesí/Cinzel) vs. **Demo L5R** (bermellón/jade/Cormorant + 5 Anillos).
  - Captura del conmutador **Preparación vs. En Partida** y del modal de creación/invitación por código.


---

### 5. Fase 3 — Repositorio de Manuales, Buscador Global (`Ctrl + K`), Homebrew, PDFs Privados y Favoritos
- **Módulos DAW relacionados:** DWEC, DWES / Bases de Datos y DIW.
- **Decisiones técnicas tomadas:**
  - **Esquema documental y seguridad (`03_fase3_manuales_homebrew_pdfs.sql`):** Creación de `manuales_entradas`, `campana_homebrew`, `manuales_pdf`, `favoritos_colecciones` y `favoritos_items` con RLS estricto y permisos `GRANT` explícitos. Las reglas Homebrew (`es_oficial = false`) solo son visibles para su creador y para los miembros de las campañas vinculadas en `campana_homebrew`.
  - **Catálogo oficial ampliado:** 27 entradas estructuradas de D&D 5e (clases, razas, conjuros, equipo y reglas) y L5R (clanes, escuelas, técnicas, equipo y reglas) cargadas de forma idempotente, listas para alimentar también el asistente de personajes de la Fase 4.
  - **Renderizador Markdown sin dependencias (`SimpleMarkdown.jsx`):** Interpreta encabezados, listas, negritas, cursivas y código en línea sin usar `dangerouslySetInnerHTML`, normalizando tanto saltos `\n` literales de SQL como saltos reales.
  - **Paleta de Comandos Global (`Ctrl + K`):** Implementada en `CommandPalette.jsx` con búsqueda instantánea priorizando el sistema activo, filtro por reglamento, acceso directo a marcadores de PDF y comando rápido `/tirar` (`evaluarTiradaRapida`) con detección de críticos y pifias.
  - **Visor PDF seguro (`react-pdf` + URLs firmadas):** `PdfViewerModal.jsx` configura el *worker* de `pdfjs-dist/build/pdf.worker.min.mjs` compatible con Vite 6, genera URLs firmadas temporales (`createSignedUrl`) desde el *bucket* privado `manuales-pdf`, guarda automáticamente `total_paginas` y permite crear marcadores directos a la página actual dentro de cualquier colección de Favoritos.
  - **Colecciones iniciales automáticas:** Al entrar por primera vez, `ManualsContext` inicializa *Grimorio de Reglas* y *Pantalla del Máster*, con soporte de anclaje rápido (`anclado_rapido`) para consulta en mesa.
- **Archivos creados y modificados:**
  - Base de datos: `supabase/migrations/03_fase3_manuales_homebrew_pdfs.sql`.
  - Contexto y utilidades: `src/context/ManualsContext.jsx`, `src/lib/manualsUtils.js`, `src/components/ui/SimpleMarkdown.jsx`.
  - Componentes de manuales y visor: `src/components/manuals/CommandPalette.jsx`, `src/components/manuals/RuleDetailModal.jsx`, `src/components/manuals/HomebrewFormModal.jsx`, `src/components/manuals/HomebrewCampaignsModal.jsx`, `src/components/manuals/UploadPdfModal.jsx`, `src/components/manuals/PdfViewerModal.jsx`.
  - Páginas y navegación: `src/pages/ManualsPage.jsx`, `src/pages/FavoritesPage.jsx`, `src/components/ui/AppShell.jsx`, `src/pages/CampaignPage.jsx` y `src/App.jsx`.
- **Verificación (Checklist Fase 3):**
  - [x] `Ctrl + K` abre el buscador desde cualquier vista, encuentra entradas de D&D 5e / L5R y ejecuta `/tirar 1d20+5` correctamente.
  - [x] Un Máster puede crear reglas/objetos Homebrew, editarlos e importarlos en varias campañas propias, visualizándose dentro de la campaña.
  - [x] Subida de PDF privado al *bucket* `manuales-pdf`, lectura integrada en navegador con `react-pdf` y guardado de marcador de página en Favoritos con salto directo a esa página.
  - [x] Compilación limpia (`vite build`) con *worker* PDF empaquetado sin errores.
- **Commit asociado:** `feat(fase-3): repositorio de manuales, buscador Ctrl+K, homebrew DM, visor PDF y favoritos` (rama `develop` y sincronizado en `main`).
- **Evidencias recomendadas para la memoria DAW:**
  - Captura de la paleta `Ctrl + K` buscando reglas y ejecutando `/tirar 1d20+5`.
  - Captura del visor `react-pdf` abierto en una página marcada y de la vista `/favoritos` con accesos anclados.


---

### 6. Fase 4 — Asistente de Personajes, Ficha Interactiva e Inventario con Modificadores
- **Módulos DAW relacionados:** DWEC, DWES / Bases de Datos y DIW.
- **Decisiones técnicas tomadas:**
  - **Modelo híbrido relacional + JSONB (`04_fase4_personajes.sql`):** Tabla `public.personajes` con `atributos_json`, `recursos_json`, `habilidades_json` e `inventario_json` soportando tanto D&D 5e como L5R en una sola tabla.
  - **Blindaje real de privacidad por columnas en PostgreSQL:** Se revocó `SELECT` directo sobre `notas_master` e `historia_secreta` en `public.personajes`, protegiéndolas además en escritura mediante el *trigger* `proteger_campos_personaje()`. Las lecturas autorizadas se realizan a través de las RPC `SECURITY DEFINER` `obtener_personajes_campana` y `obtener_personaje_seguro`, que enmascaran `notas_master` (solo Máster) e `historia_secreta` (solo dueño y Máster) directamente en servidor.
  - **Motor de cálculos puros (`src/lib/characterStats.js` y `src/hooks/useCharacterStats.js`):** Recálculo automático de CA según armadura + escudo equipados y bonificadores de ataque/daño en D&D 5e; cálculo automático de Aguante, Compostura, Concentración, Vigilancia, defensa física y costes de PX (`Anillo × 3`, `Habilidad × 2`) en L5R; y simulador de dados de Anillo + Habilidad de L5R.
  - **Interactividad de mesa (DIW):** Cartas desplegables 3D volteables (`AbilityFlipCard.jsx`), alerta visual pulsante en el borde del retrato cuando baja salud o compostura, *toast* flotante animado para tiradas rápidas (`QuickRollToast.jsx`), asistente de Subida de Nivel / Gasto de PX (`LevelUpModal.jsx`) y botón de **Modo Edición Libre**.
  - **Personajes de demostración precargados:** *Aldric Valen (Demo D&D 5e)* y *Akodo Kenji (Demo L5R)* listos para explorar con equipo, conjuros/técnicas, historias y notas del Máster.
- **Archivos creados y modificados:**
  - Base de datos: `supabase/migrations/04_fase4_personajes.sql`.
  - Lógica y hooks: `src/lib/characterStats.js`, `src/hooks/useCharacterStats.js`.
  - Componentes de personaje: `src/components/character/CharacterWizardModal.jsx`, `src/components/character/AbilityFlipCard.jsx`, `src/components/character/InventorySection.jsx`, `src/components/character/LevelUpModal.jsx`, `src/components/character/QuickRollToast.jsx`.
  - Páginas y enrutamiento: `src/pages/CharacterSheetPage.jsx` (`/personaje/:id`), `src/pages/CampaignPage.jsx` y `src/App.jsx`.
- **Verificación (Checklist Fase 4):**
  - [x] Equipar/desequipar armadura o escudo en el inventario recalcula automáticamente la CA / Defensa en la cabecera de la ficha y actualiza los botones de combate.
  - [x] Pulsar una carta de conjuro o técnica la voltea en 3D mostrando su descripción oficial del manual y permitiendo ejecutarla con aviso animado.
  - [x] Privacidad verificada: `notas_master` solo es visible y editable por el Director de Juego, e `historia_secreta` únicamente por el dueño y el Máster (blindado en PostgreSQL).
  - [x] Asistente de creación en 5 pasos probado guardando personaje real en `public.personajes` en Supabase.
  - [x] Compilación limpia (`vite build`) sin errores.
- **Commit asociado:** `feat(fase-4): wizard 5 pasos, ficha interactiva 3D, inventario con modificadores y blindaje RLS` (rama `develop` y sincronizado en `main`).
- **Evidencias recomendadas para la memoria DAW:**
  - Captura de la ficha de **Aldric Valen (D&D 5e)** con carta volteada e inventario recalculando CA, y de **Akodo Kenji (L5R)** con los 5 Anillos y el asistente de PX.
  - Captura de la tabla `personajes` en el **Table Editor** de Supabase mostrando las columnas `JSONB`.


---

### 7. Fase 5 — Lanzador de Dados Personal, Escena en Tiempo Real y Narrativa (Pistas y Diario)
- **Módulos DAW relacionados:** DWEC, DWES / Bases de Datos (Realtime y RLS) y DIW.
- **Decisiones técnicas tomadas:**
  - **Esquema en tiempo real y seguridad (`05_fase5_realtime_escena_narrativa.sql`):** Creación de `escena_pnjs`, `escena_iniciativa`, `campana_pistas`, `campana_diario` y `tiradas_historial` con políticas RLS estrictas, permisos `GRANT` explícitos y publicación idempotente en `supabase_realtime` (incluyendo también `personajes` para sincronizar el estado vital del grupo).
  - **Privacidad y auditoría de tiradas:** En `tiradas_historial`, cada jugador solo puede consultar sus propias tiradas (`usuario_id = auth.uid()`), mientras que el Director de Juego audita todas las tiradas de la campaña y dispone de tiradas ocultas tras la pantalla (`es_oculta_master = true`).
  - **Audio resiliente sin dependencias (`src/lib/diceAudio.js`):** Efectos sintetizados con Web Audio API respetando `preferencias_json.sonido_dados` y con fallo silencioso seguro en entornos sin dispositivo de audio, priorizando un feedback visual claro (brillo en críticos, alerta en pifias y animación de sello de lacre).
  - **Hook reutilizable de WebSockets (`src/hooks/useRealtimeTable.js`):** Centraliza la suscripción `postgres_changes` filtrada por `campana_id` para iniciativa, PNJs, pistas, diario, tiradas y personajes.
  - **Narrativa inmersiva:** Tablón de Pistas con carga de imagen (subida directa a Supabase Storage o URL externa), destinatario selectivo (todo el grupo o jugador concreto) y animación de **sello de lacre rompiéndose** al revelar pistas ocultas; Diario de Sesiones en Markdown abierto tanto al Máster como a jugadores cronistas.
- **Archivos creados y modificados:**
  - Base de datos: `supabase/migrations/05_fase5_realtime_escena_narrativa.sql`.
  - Lógica y hooks: `src/lib/diceAudio.js`, `src/hooks/useRealtimeTable.js`, `src/hooks/useDiceRoller.js`.
  - Componentes de dados y escena: `src/components/dice/FloatingDiceRoller.jsx`, `src/components/master/NpcManager.jsx`, `src/components/master/InitiativeTracker.jsx`, `src/components/master/CluesBoard.jsx`, `src/components/master/SessionJournal.jsx`.
  - Integración en vistas: `src/pages/CampaignPage.jsx` y `src/pages/CharacterSheetPage.jsx`.
- **Verificación (Checklist Fase 5):**
  - [x] Migración SQL y publicación `supabase_realtime` preparadas con datos de demostración en Demo D&D 5e y Demo L5R.
  - [x] Lanzador flotante de dados (poliédricos + L5R), tiradas ocultas del Máster y pestaña de Auditoría del DM implementados.
  - [x] Gestor exprés de PNJs con clonado automático (`Bandido 1` → `Bandido 2`) y Rastreador de Iniciativa sincronizado vía Realtime implementados.
  - [x] Tablón de Pistas con animación de sello de lacre y Diario de Sesiones en Markdown implementados.
  - [x] Compilación limpia (`vite build`) sin errores ni advertencias de iconos o sintaxis.
- **Commit asociado:** `feat(fase-5): lanzador de dados personal/auditoria, escena Realtime, pistas con lacre y diario` (rama `develop` y sincronizado en `main`).
- **Nota de entorno:** Las pruebas de audio de Web Audio API quedan pendientes para un entorno con salida de sonido; la aplicación gestiona de forma silenciosa los entornos sin audio.

---

## Sesión 2 — 13/12/2026

### 8. Incorporación de Manuales Reales (D&D 5e SRD en español y L5A 4ª Edición)
- **Módulos DAW relacionados:** DWES / Bases de Datos, DWEC y DIW.
- **Decisiones técnicas tomadas:**
  - **Extracción automática de L5A 4ª Edición desde PDF (`scripts/generate-l5a-sql.mjs`):** Uso de `pdfjs-dist` en Node.js con lectura en doble columna, deduplicación de capas de sombra tipográfica, limpieza de cabeceras/pies de página y normalización de versalitas en español para generar `supabase/migrations/07_manuales_reales_l5a.sql` (**292 entradas**: 9 clanes, 38 familias, 23 escuelas, 182 conjuros/técnicas elementales, 34 piezas de equipo y 6 bloques de reglas base).
  - **Carga completa de D&D 5e SRD 5.1 en español (`scripts/generate-dnd5e-sql.mjs` + `scripts/dnd5e-es-dict.mjs`):** Combinación del repositorio abierto en español `Magical20-ai/5e-database-spanish` (clases y conjuros) con diccionario completo al español para razas, 237 objetos de equipo, 33 secciones de reglas SRD y 15 estados de combate (**622 entradas** totales en `06_manuales_reales_dnd5e_p1..p4.sql`), manteniendo compatibilidad exacta con `datos_mecanicos_json` del Wizard e Inventario.
  - **Paginación sin límite de 1.000 filas (`ManualsContext.jsx`):** Actualización de `cargarEntradas()` para consultar `manuales_entradas` en bloques paginados con `.range()` de 1.000 registros y evitar el truncado por defecto de PostgREST al superar las 1.000 entradas entre oficiales y *homebrew*.
  - **Seguridad y control de versiones (`.gitignore`):** Exclusión de `docs/fuentes/` y `*.pdf` para mantener fuera del repositorio los PDFs originales y JSONs en bruto.
- **Incidencias encontradas y resueltas:**
  - *Deshidratación de `node_modules` por OneDrive:* Varios archivos de `@babel/helper-compilation-targets` quedaron como marcadores en la nube provocando pantalla en blanco en `vite dev`. Resuelto reinstalando en limpio con `npm.cmd ci`.
  - *Cortes al pegar SQL extenso en el SQL Editor web de Supabase:* Un archivo único de ~758 KB con saltos de línea literales provocaba truncados (`ERROR: 42P01`). Solución: compactar cada fila a una sola línea (`\n` literal compatible con `SimpleMarkdown.jsx`, apóstrofe tipográfico en prosa) y dividir la carga en 4 partes (`p1`–`p4`, < 225 KB cada una).
  - *Limpieza de títulos extraídos del PDF de L5A:* Se eliminaron duplicados de sombra (`Dai Tsuchi`, `Tetsubo`, `Aiguchi y Tanto`), cabeceras coladas y cortes de versalitas con tilde (`Álzate, Agua/Aire/Tierra`, `Inversión de Suerte`).
- **Verificación:**
  - [x] Migraciones `06_manuales_reales_dnd5e_p1..p4.sql` (622 entradas) y `07_manuales_reales_l5a.sql` (292 entradas) ejecutadas en Supabase sin errores.
  - [x] Visualización homogénea en español verificada en vivo en `http://localhost:5173/`.
  - [x] Compilación limpia (`vite build`) tras los cambios en `ManualsContext.jsx`.

### 9. Acceso directo "Mis Personajes" en Dashboard y Tablero Táctico en Tiempo Real (VTT)
- **Módulos DAW relacionados:** DWEC, DIW y DWES / Bases de Datos (Realtime y RLS).
- **Decisiones técnicas tomadas:**
  - **Acceso directo a personajes desde Dashboard (`MyCharacterCard.jsx` + `DashboardPage.jsx`):** Consulta segura de columnas públicas/propias de `public.personajes` (respetando la revocación de `notas_master` e `historia_secreta`) mostrando el retrato/avatar del personaje, sistema (`D&D` / `L5R`), campaña y estado vital (PV / Aguante) con enlace directo a `/personaje/:id`.
  - **Tablero / Mapa Táctico en Tiempo Real (`08_mapa_tablero_realtime.sql` + `TacticalMapBoard.jsx`):** Nueva pestaña **Mapa / Tablero** en `CampaignPage.jsx` con tablas `escena_mapas` y `escena_mapa_tokens` publicadas en `supabase_realtime`.
  - **Funcionalidades VTT para DM y Jugadores:** Carga de imagen de mapa o escena (Storage o URL), alternancia entre modo tablero con cuadrícula configurable (10–24 columnas) y modo imagen descriptiva, importación en 1 clic de PJs de la campaña y PNJs de la escena, creación de fichas personalizadas (PJ, Aliado, Enemigo, Marcador) con tamaño (`1×1`, `2×2`, `3×3`) y visibilidad oculta/visible, arrastre táctil/ratón (*Pointer Events*) con imán opcional a casillas y control RLS para permitir o bloquear que los jugadores muevan su propia ficha.
- **Incidencias resueltas y estado al pausar (13/12/2026):**
  - *Seed de tableros demo en `08_mapa_tablero_realtime.sql`:* Se sustituyeron los UUID fijos por `INSERT ... SELECT` dinámico sobre `campanas` (`es_demo = true`) y `personajes`.
  - *Prop `personajesCampana` y controles en `TacticalMapBoard.jsx`:* Se corrigió la prop en `CampaignPage.jsx`, se mantuvieron visibles los controles del Máster tanto en *Preparación* como en *En Partida*, se añadió soporte en memoria para modo Demo (`esDemo`) y accesos directos en el estado vacío del tablero.

### 10. Fichas Estándar (D&D 5e y L5A 4ª Ed.), Avatares VTT, Personajes Independientes y Paleta Unificada
- **Módulos DAW relacionados:** DWEC, DIW, DWES / Bases de Datos y Despliegue (DAW).
- **Decisiones técnicas tomadas:**
  - **Retratos editables y sincronizados en el Tablero (`CharacterSheetPage.jsx` + `TacticalMapBoard.jsx`):** Botón de subida/cambio de retrato (máx. 2 MB) dentro de **Edición libre**; resolución automática de `avatar_url` en fichas de PJs en el tablero y soporte de subida/URL de imagen también para fichas manuales del Máster (enemigos, aliados, marcadores).
  - **Rediseño completo a Fichas Estándar (`characterStats.js`, `DndStandardSections.jsx`, `L5a4eStandardSections.jsx`, `LevelUpModal.jsx`, `CharacterWizardModal.jsx`, `09_fichas_estandar_demos.sql`):**
    - **D&D 5e:** 6 salvaciones, 18 habilidades estándar (competencia y pericia `×2`), Percepción Pasiva, Inspiración, PV temporales, Dados de Golpe, Salvaciones contra Muerte, Estados/Condiciones, Aptitud Mágica y espacios de conjuro por nivel (1º–9º), competencias/idiomas y personalidad.
    - **L5A 4ª Edición:** 8 Rasgos agrupados en los 5 Anillos, Reconocimiento (*Insight*) y Rango, Honor/Gloria/Estatus/Mancha, Puntos de Vacío, NO de Armadura + Reducción, Iniciativa `(Rango + Reflejos)g(Reflejos)`, tabla de 8 Niveles de Heridas por Tierra, catálogo completo de 42 habilidades con filtros, marcación de Escuela, ajuste de rango, tiradas `XgG` (*Roll & Keep* con `d10` explosivos) y Ventajas/Desventajas.
  - **Personajes independientes sin campaña (`10_personajes_independientes.sql` + `DashboardPage.jsx`):** `campana_id` opcional en `public.personajes`, actualización de RLS y `obtener_personaje_seguro` con `LEFT JOIN`, y botón **Crear personaje** en la sección **Mis personajes** del Dashboard (visible en modo *Preparación*).
  - **Identidad visual global unificada (`index.html`, `src/styles/index.css`, `CampaignCard.jsx`):** Tipografías únicas (`Cinzel` + `Plus Jakarta Sans`) y paleta de marca fija idéntica en claro y oscuro (**Amatista Astral `#7C3AED`** + **Cian Rúnico `#06B6D4`**), diferenciando los sistemas mediante iconos dedicados.
  - **Preparación de despliegue y PWA (`vercel.json`, `public/manifest.json`):** Reescritura SPA para evitar `404` en rutas internas y manifiesto PWA instalable.
- **Verificación:**
  - [x] Compilación limpia (`vite build`) sin errores tras todos los cambios.

### 11. Logotipo Oficial, Iconos PWA y Rediseño Equilibrado del Encabezado
- **Módulos DAW relacionados:** DIW (Diseño de Interfaces Web) y Despliegue (PWA).
- **Decisiones técnicas tomadas:**
  - **Optimización de activos gráficos desde `docs/fuentes/logo_app.jpeg`:** Generación en `public/` de versiones recortadas y comprimidas (`logo-app.png` 256×256, `favicon-32x32.png` 32×32, `apple-touch-icon.png` 180×180, `icon-192.png` y `icon-512.png`) e integración en `index.html` y `public/manifest.json`.
  - **Componente reutilizable `BrandLogo.jsx`:** Encapsulación del logotipo con tamaños `sm`, `md` y `lg` y borde temático camaleónico, integrado en `AppShell.jsx` y `AuthLayout.jsx` (cabecera y tarjeta de acceso/registro).
  - **Equilibrio visual y responsivo del encabezado (`AppShell.jsx` y `AuthLayout.jsx`):** Altura fija `h-16`, botones y enlaces normalizados a `h-9` y `rounded-xl`, divisores verticales entre grupos funcionales, contenedor `max-w-7xl`, protección `shrink-0` + `whitespace-nowrap` en navegación y expansión escalonada de etiquetas (`lg:` / `xl:`) para evitar solapamientos con `Favoritos`.
- **Verificación:**
  - [x] Compilación limpia (`vite build`) sin errores tras todos los cambios.
  - [x] Comprobación visual en vivo en `http://localhost:5173/`.

---

## Próximos hitos (QA Integral y Despliegue en Producción)
1. **Ejecutar migraciones pendientes en Supabase SQL Editor:** `09_fichas_estandar_demos.sql` y `10_personajes_independientes.sql`.
2. **Batería de testeo general guiado (QA integral):**
   - Registro con confirmación de email real y recuperación de contraseña.
   - Creación de personaje independiente en Dashboard y personaje dentro de campaña (D&D 5e y L5A 4ª Ed.).
   - Prueba simultánea con dos cuentas (Máster en PC + Jugador en móvil): iniciativa, tablero táctico Realtime, pistas con sello de lacre y auditoría de dados.
3. **Despliegue en Vercel (Fase 6):** Conectar rama `main` en Vercel, configurar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, y registrar la URL de producción en **Supabase → Authentication → URL Configuration**.
