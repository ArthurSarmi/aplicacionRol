import { Fragment } from 'react';

function renderizarLineaInline(texto) {
  // Soporta **negrita**, *cursiva* y `código` sin usar dangerouslySetInnerHTML
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const partes = texto.split(regex);

  return partes.map((parte, idx) => {
    if (parte.startsWith('**') && parte.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {parte.slice(2, -2)}
        </strong>
      );
    }
    if (parte.startsWith('`') && parte.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[12px] text-accent"
        >
          {parte.slice(1, -1)}
        </code>
      );
    }
    if (parte.startsWith('*') && parte.endsWith('*') && parte.length > 2) {
      return (
        <em key={idx} className="italic">
          {parte.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={idx}>{parte}</Fragment>;
  });
}

export default function SimpleMarkdown({ contenido = '' }) {
  // Normaliza saltos literales "\n" provenientes de scripts SQL y saltos reales
  const normalizado = String(contenido).replace(/\\n/g, '\n');
  const lineas = normalizado.split('\n');

  const bloques = [];
  let listaActual = [];

  const vaciarLista = (clave) => {
    if (listaActual.length > 0) {
      bloques.push(
        <ul key={`ul-${clave}`} className="list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
          {listaActual.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {renderizarLineaInline(item)}
            </li>
          ))}
        </ul>
      );
      listaActual = [];
    }
  };

  lineas.forEach((lineaRaw, idx) => {
    const linea = lineaRaw.trim();
    if (!linea) {
      vaciarLista(idx);
      return;
    }

    if (linea.startsWith('* ') || linea.startsWith('- ')) {
      listaActual.push(linea.slice(2));
      return;
    }

    vaciarLista(idx);

    if (linea.startsWith('### ')) {
      bloques.push(
        <h4 key={idx} className="pt-1 font-display text-base font-bold text-ink">
          {renderizarLineaInline(linea.slice(4))}
        </h4>
      );
      return;
    }

    if (linea.startsWith('## ')) {
      bloques.push(
        <h3 key={idx} className="pt-1 font-display text-lg font-bold text-ink">
          {renderizarLineaInline(linea.slice(3))}
        </h3>
      );
      return;
    }

    bloques.push(
      <p key={idx} className="text-sm leading-relaxed text-ink-muted">
        {renderizarLineaInline(linea)}
      </p>
    );
  });

  vaciarLista('fin');

  return <div className="space-y-2.5">{bloques}</div>;
}
