import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';

function Message({ title, body, retry }: { title: string; body: string; retry?: boolean }) {
  return (
    <section className="container-luxury flex min-h-[70vh] flex-col items-start justify-center gap-6">
      <h1 className="section-heading text-primary">{title}</h1>
      <p className="max-w-xl text-base leading-8 text-muted-foreground">{body}</p>
      <div className="flex flex-wrap gap-3">
        {retry ? (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full border border-border bg-white px-6 py-4 text-sm font-semibold text-primary hover:border-secondary"
          >
            Reload page
          </button>
        ) : null}
        <Link to="/" className="rounded-full bg-primary px-6 py-4 text-sm font-semibold text-primary-foreground">
          Back to home
        </Link>
      </div>
    </section>
  );
}

export function NotFoundPage() {
  return <Message title="This page doesn’t exist." body="The link may be old or mistyped. Everything we do is on the home page." />;
}

export function ErrorPage() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />;
  }

  return <Message title="This page didn’t load." body="Reloading usually fixes it. Your saved selections are safe." retry />;
}
