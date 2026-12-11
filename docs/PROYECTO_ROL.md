# Documentación Previa del Proyecto Intermodular (CFGS DAW)
## Plataforma Web Multiplataforma de Gestión de Partidas de Rol y Repositorio de Manuales

---

## 1. Contextualización Académica y Relación con los Módulos de DAW

El presente proyecto integra las competencias profesionales, personales y sociales adquiridas a lo largo del **Ciclo Formativo de Grado Superior en Desarrollo de Aplicaciones Web (DAW)**, articulando su arquitectura y desarrollo en torno a los siguientes módulos profesionales:

* **Desarrollo Web en Entorno Cliente (DWEC):**
  * Construcción de una *Single Page Application* (SPA) reactiva mediante **React 18+ y Vite**.
  * Gestión de estado complejo (contextos de autenticación, estado de campaña activa, modo *Preparación / En Partida* y cálculos automáticos de estadísticas derivadas del equipo).
  * Manipulación dinámica del DOM, formularios multipaso (*Wizard* de creación y asistente de subida de nivel), validación en cliente y consumo asíncrono de APIs REST y WebSockets (*Supabase Realtime*).
* **Desarrollo Web en Entorno Servidor (DWES) y Bases de Datos:**
  * Implementación de arquitectura *Backend-as-a-Service* (BaaS) con **Supabase (PostgreSQL)**.
  * Diseño relacional normalizado combinado con tipos documentales `JSONB` para soportar múltiples reglamentos de rol sin duplicar tablas.
  * Programación de lógica en servidor mediante funciones y disparadores (*Triggers* en PL/pgSQL) y control de acceso granular mediante políticas **Row Level Security (RLS)**.
  * Gestión de identidad y sesiones (registro con verificación por correo electrónico, recuperación de contraseña y OAuth) y almacenamiento seguro de archivos binarios en *Buckets* privados (*Supabase Storage*).
* **Diseño de Interfaces Web (DIW):**
  * Maquetación *Mobile-First* y diseño *Responsive* adaptable a escritorio (pantalla del Director de Juego) y dispositivos móviles (consulta rápida en mesa) utilizando **Tailwind CSS**.
  * Creación de un sistema de diseño camaleónico con **temas dinámicos** según el sistema de juego (*Dungeons & Dragons 5e* vs. *La Leyenda de los 5 Anillos*), soporte de modo claro/oscuro, tipografía jerárquica y cumplimiento de criterios de accesibilidad (contraste WCAG, navegación por teclado mediante paleta de comandos `Ctrl + K` y componentes accesibles).
  * Microinteracciones y feedback visual orientado a la experiencia de usuario (cartas desplegables 3D, animaciones con *Motion*, revelación de pistas con sello de lacre y estados visuales de alerta).
* **Despliegue de Aplicaciones Web (DAW):**
  * Control de versiones distribuido con **Git y GitHub** siguiendo una estrategia de ramas por fases/funcionalidades.
  * Gestión de variables de entorno (`.env`), compilación y empaquetado optimizado (*bundling*) con Vite.
  * Despliegue continuo (CI/CD) en la nube mediante **Vercel** (o Netlify) con HTTPS, redirección de rutas SPA (`vercel.json`) y configuración de dominios autorizados en Supabase.
  * Soporte opcional de empaquetado como **PWA** (*Progressive Web App*) mediante *Service Workers* para consulta offline en mesa.

---

## 2. Descripción General y Propuesta de Valor

### 2.1. Problema que resuelve
Las plataformas virtuales tradicionales (VTT como Roll20 o Foundry) resultan excesivamente pesadas, complejas y poco amigables en pantallas móviles, mientras que las hojas de personaje en papel obligan a interrumpir constantemente el ritmo de la partida para buscar reglas en manuales PDF extensos.

### 2.2. Solución propuesta
Una plataforma web ligera, inmersiva y responsive diseñada tanto para **partidas presenciales** (como apoyo digital en mesa) como para **partidas online ligeras**. Integra en un mismo espacio:
1. **Gestión colaborativa de campañas** con roles dinámicos por partida (*Director de Juego* vs. *Jugador*).
2. **Fichas de personaje interactivas** conectadas directamente con las reglas del manual.
3. **Repositorio híbrido de manuales** (reglas estructuradas buscables + biblioteca privada de PDFs con marcadores de página + base de datos personal de reglas caseras *Homebrew* reutilizable entre campañas).

### 2.3. Sistemas de Juego Soportados Inicialmente
* **Dungeons & Dragons 5ª Edición (D&D 5e):** Basado en el documento de referencia abierto (SRD). Utiliza características clásicas (FUE, DES, CON, INT, SAB, CAR), nivel, clase, raza, Clase de Armadura (CA) y espacios de conjuro.
* **La Leyenda de los 5 Anillos (L5R):** Elegido por su contraste estructural para demostrar la flexibilidad del modelo de datos. Utiliza los **5 Anillos Elementales** (Tierra, Agua, Fuego, Aire, Vacío), Clan, Familia, Escuela, Honor, Gloria, Estatus, Aguante y Compostura.

---

## 3. Stack Tecnológico Definitivo

| Capa | Tecnología | Propósito |
| :--- | :--- | :--- |
| **Framework Frontend** | React 18 + Vite | Arquitectura basada en componentes y tiempos de compilación ultrarrápidos. |
| **Enrutamiento** | React Router DOM v6 | Navegación SPA con rutas protegidas por sesión y rol de campaña. |
| **Estilos y UI** | Tailwind CSS + Shadcn/ui (Radix) | Maquetación *mobile-first*, temas dinámicos y componentes accesibles. |
| **Animaciones e Iconos** | Motion (Framer Motion) + Lucide React | Transiciones fluidas, cartas volteables, *drawers* táctiles e iconografía temática. |
| **Visor Documental** | `react-pdf` | Renderizado de manuales PDF privados en navegador con salto a página marcada. |
| **Base de Datos y Auth** | Supabase (PostgreSQL + Auth) | Persistencia relacional/JSONB, registro con confirmación email y recuperación de clave. |
| **Almacenamiento** | Supabase Storage | *Buckets* separados para retratos/avatares y manuales PDF privados. |
| **Tiempo Real** | Supabase Realtime | Sincronización en vivo de rastreador de iniciativa, estado de personajes y revelación de pistas. |
| **Despliegue** | Vercel + GitHub | CI/CD automático en cada `push` a `main`. |

---

## 4. Arquitectura de Base de Datos (Supabase / PostgreSQL)

### 4.1. Diagrama Lógico de Entidades

```text
[auth.users] 1 ─── 1 [perfiles]
                        │
        ┌───────────────┼───────────────┬───────────────────┐
        ▼ (1:N)         ▼ (1:N)         ▼ (1:N)             ▼ (1:N)
[participantes_campana] [manuales_pdf]  [homebrew_items]    [favoritos_colecciones]
        │                                                           │
        ▼ (N:1)                                                     ▼ (1:N)
   [campanas] ◄─── (1:N) ─── [personajes]                   [favoritos_items]
        │
        ├──► (1:N) [escena_pnjs]
        ├──► (1:N) [escena_iniciativa]
        ├──► (1:N) [campana_pistas]
        ├──► (1:N) [campana_diario]
        └──► (1:N) [tiradas_historial]
```

### 4.2. Esquema SQL Detallado

```sql
-- ============================================================================
-- 1. PERFILES DE USUARIO Y TRIGGER DE REGISTRO AUTOMÁTICO
-- ============================================================================
CREATE TABLE public.perfiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  nombre_usuario TEXT UNIQUE NOT NULL,
  nombre_mostrar TEXT,
  avatar_url TEXT,
  biografia TEXT,
  tema_interfaz TEXT DEFAULT 'oscuro' CHECK (tema_interfaz IN ('claro', 'oscuro')),
  sistema_favorito TEXT DEFAULT 'dnd5e',
  preferencias_json JSONB DEFAULT '{"sonido_dados": true, "vista_compacta": false}'::jsonb,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombre_usuario, nombre_mostrar, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'user_name', split_part(NEW.email, '@', 1) || '_' || substr(NEW.id::text, 1, 4)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ============================================================================
-- 2. CAMPAÑAS Y ROLES CONTEXTUALES (MÁSTER VS JUGADOR)
-- ============================================================================
CREATE TABLE public.campanas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  sistema_juego TEXT NOT NULL CHECK (sistema_juego IN ('dnd5e', 'l5r')),
  codigo_invitacion TEXT UNIQUE NOT NULL,
  imagen_portada_url TEXT,
  es_demo BOOLEAN DEFAULT false,
  creador_id UUID REFERENCES public.perfiles(id) ON DELETE SET NULL,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.participantes_campana (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('master', 'jugador')),
  unido_en TIMESTAMPTZ DEFAULT now(),
  UNIQUE(campana_id, usuario_id)
);

-- ============================================================================
-- 3. PERSONAJES (ESTRUCTURA HÍBRIDA RELACIONAL + JSONB POR SISTEMA)
-- ============================================================================
CREATE TABLE public.personajes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  sistema_juego TEXT NOT NULL CHECK (sistema_juego IN ('dnd5e', 'l5r')),
  avatar_url TEXT,
  nivel_o_rango INTEGER DEFAULT 1,
  -- Atributos específicos del sistema (FUE/DES... en D&D o Anillos/Honor/Gloria en L5R)
  atributos_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Recursos vitales actuales y máximos (PV, Aguante, Compostura, Espacios de conjuro)
  recursos_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Lista de IDs o referencias a habilidades, conjuros y técnicas aprendidas
  habilidades_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Equipo estructurado (armas, armaduras con flag 'equipado' y modificadores) + dinero simple
  inventario_json JSONB NOT NULL DEFAULT '{"monedas": {}, "objetos": []}'::jsonb,
  historia_publica TEXT,
  historia_secreta TEXT, -- Solo editable/visible por el dueño y el Máster
  notas_master TEXT,     -- Visible y editable EXCLUSIVAMENTE por el Máster de la campaña
  actualizado_en TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- 4. REPOSITORIO DE MANUALES, HOMEBREW PERSONAL Y PDFS PRIVADOS
-- ============================================================================
CREATE TABLE public.manuales_entradas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sistema_juego TEXT NOT NULL CHECK (sistema_juego IN ('dnd5e', 'l5r')),
  categoria TEXT NOT NULL, -- 'conjuro', 'clase', 'raza', 'clan', 'escuela', 'tecnica', 'equipo', 'regla'
  titulo TEXT NOT NULL,
  resumen TEXT,
  contenido_md TEXT NOT NULL,
  datos_mecanicos_json JSONB DEFAULT '{}'::jsonb, -- Ej: bonificador CA, dado de daño, coste de anillo
  es_oficial BOOLEAN DEFAULT true,
  creador_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE, -- NULL si es oficial SRD; UUID si es Homebrew del DM
  creado_en TIMESTAMPTZ DEFAULT now()
);

-- Relación para importar elementos de la base personal de Homebrew de un DM a una campaña concreta
CREATE TABLE public.campana_homebrew (
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE,
  entrada_id UUID REFERENCES public.manuales_entradas(id) ON DELETE CASCADE,
  PRIMARY KEY (campana_id, entrada_id)
);

CREATE TABLE public.manuales_pdf (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE NOT NULL,
  sistema_juego TEXT CHECK (sistema_juego IN ('dnd5e', 'l5r', 'otro')),
  titulo TEXT NOT NULL,
  ruta_storage TEXT NOT NULL, -- Ruta interna en el bucket privado 'manuales-pdf'
  total_paginas INTEGER,
  creado_en TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- 5. HERRAMIENTAS DE ESCENA DEL MÁSTER (PNJS E INICIATIVA EN TIEMPO REAL)
-- ============================================================================
CREATE TABLE public.escena_pnjs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  pv_actual INTEGER NOT NULL DEFAULT 10,
  pv_max INTEGER NOT NULL DEFAULT 10,
  defensa INTEGER DEFAULT 10,
  notas_combate TEXT,
  visible_jugadores BOOLEAN DEFAULT false,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.escena_iniciativa (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  nombre_combatiente TEXT NOT NULL,
  valor_iniciativa INTEGER NOT NULL DEFAULT 0,
  es_pnj BOOLEAN DEFAULT false,
  referencia_id UUID, -- ID del personaje o PNJ
  es_turno_actual BOOLEAN DEFAULT false,
  visible_jugadores BOOLEAN DEFAULT true
);

-- ============================================================================
-- 6. NARRATIVA: TABLÓN DE PISTAS REVELABLES Y DIARIO DE SESIONES
-- ============================================================================
CREATE TABLE public.campana_pistas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  titulo TEXT NOT NULL,
  contenido TEXT NOT NULL,
  imagen_url TEXT,
  estado_revelado BOOLEAN DEFAULT false, -- Al pasar a true dispara animación de sello de lacre
  destinatario_id UUID REFERENCES public.perfiles(id) ON DELETE SET NULL, -- NULL = todo el grupo; UUID = jugador específico
  revelado_en TIMESTAMPTZ,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.campana_diario (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  numero_sesion INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  resumen_md TEXT NOT NULL,
  autor_id UUID REFERENCES public.perfiles(id) ON DELETE SET NULL,
  fecha_sesion DATE DEFAULT CURRENT_DATE,
  creado_en TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- 7. HISTORIAL DE TIRADAS Y COLECCIONES DE FAVORITOS
-- ============================================================================
CREATE TABLE public.tiradas_historial (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE NOT NULL,
  personaje_nombre TEXT,
  etiqueta_tirada TEXT, -- Ej: "Ataque con Espada Larga" o "Cortesía (Aire)"
  formula TEXT NOT NULL,
  desglose_dados JSONB NOT NULL,
  total INTEGER NOT NULL,
  es_critico BOOLEAN DEFAULT false,
  es_pifia BOOLEAN DEFAULT false,
  es_oculta_master BOOLEAN DEFAULT false, -- Solo visible para el DM
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.favoritos_colecciones (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL, -- Ej: "Grimorio de Magia", "Pantalla del Máster"
  icono TEXT DEFAULT 'bookmark',
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.favoritos_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  coleccion_id UUID REFERENCES public.favoritos_colecciones(id) ON DELETE CASCADE NOT NULL,
  tipo_item TEXT NOT NULL CHECK (tipo_item IN ('entrada_manual', 'marcador_pdf')),
  entrada_manual_id UUID REFERENCES public.manuales_entradas(id) ON DELETE CASCADE,
  manual_pdf_id UUID REFERENCES public.manuales_pdf(id) ON DELETE CASCADE,
  pagina_pdf INTEGER,
  nota_personal TEXT,
  anclado_rapido BOOLEAN DEFAULT false,
  creado_en TIMESTAMPTZ DEFAULT now()
);
```

### 4.3. Seguridad y Políticas RLS (*Row Level Security*)
Todas las tablas tendrán `ENABLE ROW LEVEL SECURITY`. Las reglas clave de negocio garantizadas desde la base de datos son:
1. **Aislamiento de Campaña:** Un usuario solo puede leer datos de campañas en las que figure en `participantes_campana` (o campañas con `es_demo = true`).
2. **Privilegios del Director de Juego:** Si `rol = 'master'` en `participantes_campana` para esa `campana_id`, puede leer y actualizar cualquier personaje de dicha campaña, gestionar `escena_pnjs`, `escena_iniciativa` y cambiar `estado_revelado` en `campana_pistas`.
3. **Privacidad de Notas y Tiradas:**
   * Los jugadores no pueden consultar `notas_master` de ningún personaje ni `historia_secreta` de personajes ajenos.
   * En `tiradas_historial`, cada jugador lee únicamente sus propias tiradas (`usuario_id = auth.uid()`), mientras que el Máster de la campaña puede auditar todas las tiradas de esa partida (incluidas las suyas con `es_oculta_master = true`).
4. **Privacidad de PDFs y Homebrew:** Cada usuario accede únicamente a sus archivos en el *bucket* `manuales-pdf` mediante URLs firmadas temporales (`createSignedUrl`), y sus entradas en `manuales_entradas` (`es_oficial = false`) solo son visibles para él y para los jugadores de las campañas donde él las vincule vía `campana_homebrew`.

---

## 5. Especificación Funcional por Módulos

### 5.1. Autenticación y Onboarding
* **Registro con verificación:** Formulario con email, contraseña y nombre de usuario mediante `supabase.auth.signUp()` con `emailRedirectTo`. El usuario recibe un correo de confirmación antes de activar su acceso completo.
* **Recuperación de contraseña:** Flujo en dos pasos (`/recuperar-password` con `resetPasswordForEmail` $\rightarrow$ `/actualizar-password` con `updateUser`).
* **Onboarding guiado:** Al iniciar sesión por primera vez, el panel principal muestra accesos rápidos (*Crear campaña*, *Unirse por código*, *Crear personaje*) junto con una **Campaña de Demostración precargada** (con personajes de D&D 5e y L5R listos para explorar la ficha y lanzar dados al instante).

### 5.2. Creación y Progresión de Personajes
* **Asistente de Creación (*Wizard* en 5 pasos):**
  1. Selección de sistema de juego (`dnd5e` o `l5r`) y nombre.
  2. Elección de arquetipo (Raza/Clase en D&D; Clan/Familia/Escuela en L5R) conectada a `manuales_entradas`.
  3. Distribución de características o Anillos elementales y cálculo automático de valores derivados (PV base, CA, Aguante, Compostura).
  4. Selección de habilidades iniciales, conjuros o técnicas del repositorio.
  5. Subida de retrato (*Supabase Storage*) y redacción de historia pública e historia secreta.
* **Subida de Nivel y Edición Libre:**
  * **Asistente de progresión:** Guía al jugador al subir de nivel en D&D (incremento de PV y selección de nuevos rasgos/conjuros) o al invertir PX en L5R (cálculo automático de coste por rango de Anillo/Habilidad).
  * **Modo Edición Libre:** Botón de desbloqueo manual para ajustar cualquier estadística, recurso o nota en cualquier momento (tanto por el jugador como por el Máster).

### 5.3. Ficha Interactiva e Inventario de Combate
* **Cartas desplegables de habilidades/conjuros:** Las habilidades y conjuros preparados se presentan como tarjetas interactivas que, al pulsarlas, se voltean o despliegan mostrando la descripción oficial del manual y un botón de ejecución directa.
* **Inventario estructurado con modificadores:**
  * Permite añadir armas, armaduras y objetos desde el manual o personalizados.
  * Al marcar un arma o armadura como **"Equipada"**, la ficha recalcula automáticamente la Clase de Armadura / Defensa y genera botones de ataque y daño rápido en la cabecera de combate.
  * **Dinero simplificado:** Contadores numéricos directos por divisa (PO/PP/PC en D&D; *Koku/Bu/Zeni* en L5R) sin cálculo de peso ni conversiones complejas.
* **Lanzador de dados personal y auditoría:**
  * Lanzador flotante (`d4`, `d6`, `d8`, `d10`, `d12`, `d20`, `d100` y dados de Anillo/Habilidad de L5R) con animaciones y efectos visuales en críticos y pifias.
  * Las tiradas son personales por defecto (pensadas para que el jugador las comunique en mesa), quedando registradas en base de datos para consulta del propio jugador y auditoría del Director de Juego.

### 5.4. Panel del Director de Juego en Escena
* **Vista panorámica del grupo:** Tarjetas resumen de todos los personajes jugadores con barras de estado en tiempo real y edición rápida de vida/recursos.
* **Gestor rápido de PNJs y Enemigos:** Creación exprés de enemigos con PV, defensa y notas de ataque, botón de duplicar/clonar (`Bandido 1`, `Bandido 2`...) y control de visibilidad para los jugadores.
* **Rastreador de Iniciativa en vivo:** Cola de turnos ordenada compartida en tiempo real mediante *Supabase Realtime*, con botón *"Siguiente turno"* que resalta visualmente al combatiente activo en las pantallas de toda la mesa.
* **Tiradas ocultas tras la pantalla:** Interruptor en el lanzador del Máster para realizar tiradas secretas invisibles para los jugadores.

### 5.5. Narrativa: Tablón de Pistas y Diario de Sesiones
* **Tablón de Pistas revelables:** El Máster prepara tarjetas de lore, rumores, cartas o mapas (con imagen adjunta) en estado oculto. Al pulsar *"Revelar"*, la pista aparece en la pantalla de los jugadores (o de un jugador concreto) mediante una **animación de sello de lacre que se rompe**.
* **Diario de Sesiones:** Registro cronológico en Markdown donde el Máster o un jugador cronista documenta el resumen de cada sesión jugada.

### 5.6. Repositorio de Manuales, Homebrew y PDFs
* **Buscador global instantáneo (`Ctrl + K`):** Paleta de comandos accesible desde cualquier pantalla para buscar reglas, conjuros, técnicas o lanzar dados mediante texto (`/tirar 1d20+5`).
* **Biblioteca personal de Homebrew del DM:** Cada Director de Juego dispone de su propia base de datos de reglas personalizadas reutilizables entre distintas campañas sin alterar el repositorio oficial.
* **Visor de PDFs con marcadores:** Subida de manuales PDF propios a *Storage* privado, lectura integrada con `react-pdf` y creación de marcadores de página anclables en la sección de Favoritos (*Grimorio* / *Pantalla del Máster*).

---

## 6. Guía de Diseño Visual, Temas e Interactividad (DIW)

### 6.1. Sistema de Temas Camaleónicos (Tailwind CSS + Variables CSS)
El contenedor raíz de la aplicación aplica dinámicamente un atributo `data-system="dnd5e"` o `data-system="l5r"` junto con la clase `dark` o `light`:

* **Tema Dungeons & Dragons (`dnd5e`):**
  * *Paleta:* Fondos en piedra oscura (`#18181B` / `#27272A`) en modo oscuro o pergamino cálido (`#FAF6F0`) en modo claro; acentos en **Dorado envejecido** (`#D97706` / `#F59E0B`) y **Carmesí** (`#991B1B`).
  * *Tipografía:* Títulos con remates clásicos (`Cinzel` / `Merriweather`) y cuerpo legible sans-serif (`Inter`).
* **Tema La Leyenda de los 5 Anillos (`l5r`):**
  * *Paleta:* Fondos en laca negra/carbón (`#121316`) en modo oscuro o papel *washi* (`#F7F4EB`) en modo claro; acentos en **Rojo Bermellón** (`#DC2626`) y **Verde Jade** (`#059669`).
  * *Elemento distintivo:* Widget interactivo de los **5 Anillos Elementales** en la cabecera de la ficha para seleccionar o consultar cada elemento al tocarlo.
  * *Tipografía:* Títulos estilizados (`Cormorant Garamond` / `Noto Serif JP`) y cuerpo limpio (`Plus Jakarta Sans`).

### 6.2. Modo "Preparación" vs. Modo "En Partida"
Un conmutador en la barra superior adapta la densidad de la interfaz:
* **Modo Preparación:** Muestra barras laterales completas, edición de ficha, gestión de Homebrew, subida de PDFs y redacción de diario/pistas.
* **Modo En Partida (Mesa):** Oculta menús de configuración y deja en primer plano las estadísticas vitales, el equipo activo, los accesos anclados de favoritos, el rastreador de iniciativa y el lanzador de dados.

### 6.3. Diseño Responsive (Escritorio vs. Móvil)
* **Escritorio (`lg:`):** Distribución multipanel tipo pantalla del Máster (panel izquierdo de navegación/manual, área central de ficha o escena, panel derecho de iniciativa/dados).
* **Móvil (Base):** Navegación inferior fija (*Bottom Bar* con 4 pestañas principales: *Ficha, Escena/Mesa, Manuales, Favoritos*), paneles deslizables inferiores (*Drawers* táctiles) para leer reglas con una mano y alertas visuales en el borde del retrato cuando un personaje tiene baja salud o compostura.