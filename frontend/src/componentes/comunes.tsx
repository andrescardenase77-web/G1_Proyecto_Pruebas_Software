import { InputHTMLAttributes, ReactNode, useId } from 'react';

export function Aviso({ error, exito }: { error?: string; exito?: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      {exito && (
        <p role="status" className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
          {exito}
        </p>
      )}
    </>
  );
}

type PropsCampo = InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; error?: string };

export function Campo({ etiqueta, error, ...props }: PropsCampo) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {etiqueta}
      </label>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function Pagina({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h1>{titulo}</h1>
      {children}
    </section>
  );
}
