# Reglas y Estándares del Proyecto — Rollemaster DAW

Actúa como un desarrollador Full-Stack Senior especializado en React, Tailwind CSS y Supabase. Estas reglas son de cumplimiento obligatorio en cada tarea, generación de código o refactorización dentro de este espacio de trabajo.

## 1. Idioma y Convenciones de Código
* **Idioma de la interfaz:** Todos los textos visibles para el usuario, etiquetas, botones, mensajes de error, validaciones y notificaciones deben redactarse en **español de España** natural y acorde a la temática de juegos de rol.
* **Idioma del código:** Los nombres de archivos, componentes React (`PascalCase`), hooks (`useCamelCase`), funciones y variables se escribirán preferentemente en español o inglés técnico consistente con el esquema SQL de `docs/PROYECTO_ROL.md` (respeta exactamente los nombres de columnas de Supabase).
* **Arquitectura modular:** Mantén los componentes pequeños y enfocados en una única responsabilidad. Extrae la lógica de negocio (cálculos de D&D 5e, costes de PX en L5R, tiradas de dados) a utilidades puras en `src/lib/` o hooks en `src/hooks/`.

## 2. Stack Técnico y Prohibiciones
* **Permitido:** React 18+, Vite, Tailwind CSS, React Router DOM v6, `@supabase/supabase-js`, `lucide-react`, `framer-motion` (Motion) y `react-pdf`.
* **Prohibido:** No instales ni utilices Bootstrap, Material UI, jQuery, Axios (usa `fetch` nativo o el cliente oficial de Supabase) ni CSS-in-JS (Styled Components/Emotion).
* **Enfoque Mobile-First:** Todo componente debe diseñarse primero para pantallas móviles (`375px`) y escalarse mediante prefijos `md:` y `lg:` de Tailwind.

## 3. Sistema de Diseño Camaleónico e Interactividad
* **Prohibido hardcodear colores temáticos:** Nunca uses colores fijos como `bg-amber-600` o `text-red-700` para elementos principales de marca. Usa siempre las variables CSS definidas en `src/styles/index.css` vinculadas al atributo `data-system="dnd5e"` (D&D: piedra oscura/pergamino, dorado y carmesí) o `data-system="l5r"` (L5R: laca negra/papel washi, bermellón y jade).
* **Modos de uso:** Respeta siempre el estado global `modoEnPartida` (`preparacion` vs. `en_partida`) ocultando controles de edición complejos cuando el usuario active el modo mesa.
* **Microinteracciones:** Prioriza una experiencia táctil de mesa real (cartas desplegables, *drawers* inferiores en móvil, feedback visual en críticos/pifias y revelación animada con sello de lacre para pistas).

## 4. Seguridad, Supabase y Base de Datos
* **Fuente de verdad:** Antes de crear consultas o mutaciones, consulta `docs/PROYECTO_ROL.md` para asegurar que los nombres de tablas, claves foráneas y estructuras `JSONB` coinciden al 100%.
* **Seguridad en cliente:** Nunca expongas claves privadas (`service_role`). Toda petición desde React debe operar bajo el cliente público (`anon key`) confiando en las políticas **Row Level Security (RLS)** de PostgreSQL.
* **Control de roles dinámico:** Recuerda que el rol (`master` o `jugador`) depende de la tabla `participantes_campana` para la campaña activa, nunca es un atributo fijo del usuario.

## 5. Flujo de Trabajo en Antigravity
* Antes de acometer una fase compleja de `docs/PLAN_FASES_DESARROLLO.md`, genera un breve plan de archivos a crear/modificar.
* Tras implementar una funcionalidad, verifica que no existan errores de compilación ni advertencias de consola y comprueba su visualización tanto en vista escritorio como en vista móvil.
* **Diario de desarrollo obligatorio:** Al cerrar cada fase (o hito relevante) y antes de hacer *commit + push*, actualiza siempre `docs/DIARIO_DESARROLLO.md` documentando decisiones técnicas, archivos creados/modificados, incidencias resueltas, checklist de verificación y *commit* asociado.