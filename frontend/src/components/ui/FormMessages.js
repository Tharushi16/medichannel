export function FieldError({ id, message }) {
  if (!message) return null;

  return (
    <p id={id} className="mt-1 text-sm text-rose-600">
      {message}
    </p>
  );
}

export function FormError({ message }) {
  if (!message) return null;

  return (
    <div
      className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
      role="alert"
    >
      {message}
    </div>
  );
}

export function FormSuccess({ message }) {
  if (!message) return null;

  return (
    <div
      className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
      role="status"
    >
      {message}
    </div>
  );
}