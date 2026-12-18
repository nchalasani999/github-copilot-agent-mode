import type { ReactNode } from 'react';

type Props = {
  title: string;
  description: string;
  loading: boolean;
  error: string | null;
  empty: boolean;
  emptyMessage: string;
  children: ReactNode;
};

export function CapabilityCard({ title, description, loading, error, empty, emptyMessage, children }: Props) {
  return (
    <section className="card h-100" aria-labelledby={`${title.toLowerCase().replaceAll(' ', '-')}-title`}>
      <div className="card-body">
        <h2 className="h4" id={`${title.toLowerCase().replaceAll(' ', '-')}-title`}>{title}</h2>
        <p>{description}</p>
        {loading ? <p role="status">Loading {title.toLowerCase()}...</p> : null}
        {!loading && error ? <p role="alert">Unable to load {title.toLowerCase()}: {error}</p> : null}
        {!loading && !error && empty ? <p>{emptyMessage}</p> : null}
        {!loading && !error && !empty ? <div>{children}</div> : null}
      </div>
    </section>
  );
}
