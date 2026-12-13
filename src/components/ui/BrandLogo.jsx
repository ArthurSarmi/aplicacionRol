/**
 * Logotipo oficial de Rollemaster DAW.
 * Usa la versión optimizada en /logo-app.png con borde temático camaleónico.
 */
const CLASES_TAMANO = {
  sm: 'h-10 w-10 rounded-xl',
  md: 'h-12 w-12 rounded-xl',
  lg: 'h-16 w-16 rounded-2xl',
};

export default function BrandLogo({ size = 'sm', className = '' }) {
  const tamano = CLASES_TAMANO[size] || CLASES_TAMANO.sm;

  return (
    <div
      className={`shrink-0 overflow-hidden border border-accent/40 bg-surface-elevated shadow-card ${tamano} ${className}`}
    >
      <img
        src="/logo-app.png"
        alt="Logo de Rollemaster"
        className="h-full w-full object-cover"
      />
    </div>
  );
}
