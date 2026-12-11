# Plan de Trabajo Estructurado y Verificación por Fases
## Hoja de Ruta para Desarrollo en Google Antigravity y Memoria de DAW

Este documento divide la construcción del proyecto en **7 fases incrementales**. Cada fase está diseñada para ser implementada, probada y documentada (con capturas de pantalla y pruebas funcionales) antes de avanzar a la siguiente.

---

## Fase 0: Configuración del Entorno, Estructura y Reglas de Antigravity
**Objetivo:** Preparar la base técnica, el repositorio Git y las instrucciones de contexto para los agentes de Google Antigravity.

### Tareas a realizar
1. Inicializar repositorio Git (`main` y rama `develop`) y crear proyecto con `npm create vite@latest` (plantilla React + JavaScript/TypeScript).
2. Instalar dependencias base: `tailwindcss`, `postcss`, `autoprefixer`, `react-router-dom`, `@supabase/supabase-js`, `lucide-react`, `framer-motion`, `react-pdf`.
3. Configurar estructura de carpetas limpia por dominio:
   ```text
   src/
   ├── components/
   │   ├── ui/          # Botones, modales, drawers, tarjetas base
   │   ├── dice/        # Lanzador de dados animado e historial
   │   ├── character/   # Ficha interactiva, wizard, inventario
   │   ├── master/      # PNJs, iniciativa, revelación de pistas
   │   └── manuals/     # Buscador Ctrl+K, visor PDF, cartas de regla
   ├── context/         # AuthContext, CampaignContext, ThemeContext
   ├── hooks/           # useRealtime, useDiceRoller, useCharacterStats
   ├── lib/             # supabaseClient.js, utilidades de cálculo D&D y L5R
   ├── pages/           # Rutas principales (Login, Dashboard, Campaña, Manuales)
   └── styles/          # index.css con variables de tema (dnd5e / l5r)
   ```
4. Crear archivo `.agents/rules/project-standards.md` en Antigravity definiendo el uso obligatorio de Tailwind *mobile-first*, español en la interfaz, respeto a las políticas RLS de Supabase y diseño camaleónico por sistema.
5. Crear proyecto en Supabase (región Europa) y configurar variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

### Criterios de verificación (Checklist Fase 0)
* [ ] La aplicación arranca en `localhost:5173` sin errores de consola.
* [ ] Tailwind CSS aplica estilos correctamente y la conexión con el cliente de Supabase responde.
* [ ] El primer *commit* limpio está subido a GitHub.

---

## Fase 1: Base de Datos, Autenticación y Perfil de Usuario
**Objetivo:** Implementar el esquema SQL completo, seguridad RLS y el ciclo de vida completo de la cuenta de usuario.

### Tareas a realizar
1. Ejecutar en el SQL Editor de Supabase las tablas `perfiles`, `campanas`, `participantes_campana`, el *trigger* `handle_new_user` y sus políticas RLS.
2. Crear los *buckets* en Supabase Storage: `avatares` (público para lectura, restringido por carpeta de usuario para escritura) y `manuales-pdf` (privado con acceso mediante URLs firmadas).
3. Desarrollar las pantallas públicas:
   * `/login`: Acceso por email/contraseña y botón OAuth opcional.
   * `/registro`: Alta con envío automático de correo de confirmación (`emailRedirectTo`).
   * `/recuperar-password` y `/actualizar-password`: Flujo completo de restablecimiento de contraseña por email.
4. Crear `AuthContext` para proteger rutas privadas (`/dashboard`, `/perfil`) y permitir editar el perfil (`nombre_mostrar`, avatar, tema claro/oscuro y sistema favorito).

### Criterios de verificación (Checklist Fase 1)
* [ ] Al registrar un usuario nuevo, llega el correo de confirmación y se crea automáticamente su fila en `public.perfiles`.
* [ ] El flujo de "Olvidé mi contraseña" permite cambiar la clave y acceder de nuevo.
* [ ] Un usuario no autenticado que intenta entrar en `/dashboard` es redirigido automáticamente a `/login`.
* [ ] *Documentación DAW:* Capturar el diagrama entidad-relación de Supabase y ejemplos de políticas RLS para el apartado de BD/DWES.

---

## Fase 2: Sistema de Diseño Camaleónico y Campañas (Roles Dinámicos + Demo)
**Objetivo:** Construir el núcleo de campañas con diferenciación visual entre D&D 5e y L5R, gestión de roles (*Máster/Jugador*) y campaña de demostración inicial.

### Tareas a realizar
1. Implementar `ThemeContext` y las variables CSS para alternar dinámicamente entre tema **D&D 5e** (dorado/carmesí/grimorio) y **L5R** (bermellón/jade/washi-laca), además de modo claro y oscuro.
2. Crear el interruptor global de **Modo Preparación** vs. **Modo En Partida**.
3. Desarrollar el Dashboard de Campañas:
   * Creación de campaña (generando código de invitación único y asignando al creador el rol `master` en `participantes_campana`).
   * Unión a campaña mediante código de invitación (asignando rol `jugador`).
4. Cargar mediante script SQL (`seed.sql`) una **Campaña de Demostración** accesible para nuevos usuarios en su *onboarding* con personajes y reglas de ejemplo.

### Criterios de verificación (Checklist Fase 2)
* [ ] Al entrar en una campaña de D&D y luego en una de L5R, toda la paleta de colores y tipografías cambian automáticamente.
* [ ] Un mismo usuario puede ser `master` en una campaña y `jugador` en otra, viendo opciones distintas en cada caso.
* [ ] Un usuario recién registrado ve la pantalla de bienvenida y puede abrir la campaña de demostración.

---

## Fase 3: Repositorio de Manuales, Buscador Global (`Ctrl + K`), Homebrew y PDFs
**Objetivo:** Disponer de la base de conocimiento estructurada y documental antes de enlazarla con las fichas de personaje.

### Tareas a realizar
1. Ejecutar tablas `manuales_entradas`, `campana_homebrew`, `manuales_pdf`, `favoritos_colecciones` y `favoritos_items`.
2. Cargar contenido inicial estructurado (SRD básico de D&D 5e y reglas/clanes/anillos base de L5R) en `manuales_entradas`.
3. Implementar la **Paleta de Comandos (`Ctrl + K`)** con búsqueda instantánea filtrable por sistema y categoría, y visualización en tarjetas limpias.
4. Desarrollar el módulo de **Homebrew personal del DM**: formulario para crear reglas/objetos propios reutilizables entre sus campañas.
5. Integrar el gestor de **PDFs privados** con subida a Supabase Storage, visor `react-pdf` y creación de **marcadores de página** guardables en la sección de Favoritos (*Grimorio* / *Pantalla del Máster*).

### Criterios de verificación (Checklist Fase 3)
* [ ] Pulsar `Ctrl + K` desde cualquier vista abre el buscador y encuentra entradas de D&D o L5R al instante.
* [ ] Un Máster puede crear un objeto/conjuro Homebrew e importarlo en dos campañas diferentes.
* [ ] Se puede subir un archivo PDF, abrirlo en el navegador y guardar un marcador a la página 42 en Favoritos.

---

## Fase 4: Asistente de Personajes, Ficha Interactiva e Inventario con Modificadores
**Objetivo:** Construir el corazón jugable de la aplicación para los jugadores y el Máster.

### Tareas a realizar
1. Ejecutar tabla `personajes` con políticas RLS (dueño y Máster de la campaña).
2. Desarrollar el **Wizard de Creación en 5 pasos** adaptado dinámicamente a `dnd5e` y `l5r` (incluyendo subida de retrato y separación entre `historia_publica` e `historia_secreta`).
3. Construir la **Ficha de Personaje Interactiva**:
   * **Cartas desplegables 3D** para conjuros, habilidades y técnicas conectadas a `manuales_entradas`.
   * **Widget interactivo de los 5 Anillos** para personajes de L5R.
   * **Inventario de combate:** Al marcar armas o armaduras como *Equipadas*, recalcula automáticamente defensas/CA y añade botones de tirada rápida; incluye contadores simples de dinero.
   * Contadores rápidos `+` / `-` para PV, Aguante, Compostura y espacios de conjuro.
4. Implementar el **Asistente de Subida de Nivel / Gasto de PX** junto con el botón de **Modo Edición Libre**.
5. Añadir el bloque de `notas_master` visible y editable únicamente cuando el usuario activo tiene rol `master`.

### Criterios de verificación (Checklist Fase 4)
* [ ] Equipar un escudo o armadura en el inventario actualiza automáticamente la defensa en la cabecera de la ficha.
* [ ] Pulsar una carta de conjuro/técnica la voltea y muestra su descripción completa del manual.
* [ ] Un jugador no puede ver ni leer `notas_master` ni la `historia_secreta` de otro compañero, pero el Máster sí ve todo.

---

## Fase 5: Lanzador de Dados Personal, Escena en Tiempo Real y Narrativa (Pistas/Diario)
**Objetivo:** Añadir las herramientas dinámicas de sesión en vivo y la interactividad diferencial de mesa.

### Tareas a realizar
1. Ejecutar tablas `tiradas_historial`, `escena_pnjs`, `escena_iniciativa`, `campana_pistas` y `campana_diario`.
2. Desarrollar el **Lanzador de Dados Animado**:
   * Tiradas personales por defecto con efecto visual de crítico/pifia, historial personal para el jugador, vista de auditoría para el Máster y opción de **tirada oculta tras la pantalla** para el DM.
3. Implementar las **Herramientas de Escena del Máster** con *Supabase Realtime*:
   * Gestor rápido de PNJs/enemigos con clonado exprés (`Bandido 1`, `Bandido 2`) y control de visibilidad.
   * **Rastreador de Iniciativa** sincronizado en tiempo real en las pantallas de todos los jugadores conectados.
4. Desarrollar el **Tablón de Pistas** (con animación de **sello de lacre** al revelar una pista oculta) y el **Diario de Sesiones** cronológico.

### Criterios de verificación (Checklist Fase 5)
* [ ] Al pulsar *"Siguiente turno"* en el navegador del Máster, el indicador activo cambia al instante en el móvil de un jugador sin recargar la página.
* [ ] Al revelar una pista oculta, aparece en la vista del jugador con la animación del sello rompiéndose.
* [ ] Las tiradas de un jugador no aparecen en la pantalla de otro jugador, pero el Máster puede auditarlas.

---

## Fase 6: Pulido Responsive, Optimización PWA y Despliegue en Producción
**Objetivo:** Asegurar una experiencia impecable en móvil y escritorio, desplegar la aplicación en internet y preparar la defensa del proyecto.

### Tareas a realizar
1. Auditoría *Responsive* completa (375px móvil, 768px tablet, 1440px escritorio) verificando navegación inferior móvil, *drawers* táctiles y contraste en modos claro/oscuro.
2. Configurar `vercel.json` para el enrutamiento SPA y desplegar el proyecto en **Vercel** conectado a GitHub.
3. Registrar la URL de producción (`https://tu-proyecto.vercel.app`) en **Supabase $\rightarrow$ Authentication $\rightarrow$ URL Configuration** para que el registro por email y la recuperación de contraseña funcionen desde cualquier dispositivo.
4. Opcional: Añadir `manifest.json` y *Service Worker* básico para permitir instalar la app como PWA en el móvil.
5. Realizar pruebas de extremo a extremo (*End-to-End*) con dos cuentas simultáneas (una actuando como Máster en PC y otra como Jugador en móvil) y recopilar capturas y métricas para la memoria final de DAW.

### Criterios de verificación (Checklist Fase 6)
* [ ] Recargar la página dentro de una ruta interna en producción (`/campana/xyz`) no produce error `404`.
* [ ] El flujo completo (registro con email $\rightarrow$ crear campaña $\rightarrow$ unir jugador $\rightarrow$ crear ficha $\rightarrow$ combatir en tiempo real) funciona en producción sin errores.