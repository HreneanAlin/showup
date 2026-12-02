const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export default function Home() {
  return (
    <main>
      <p className="eyebrow">Turborepo starter</p>
      <h1>Next.js client, Fastify API.</h1>
      <p>Start both applications with <code>pnpm dev</code>.</p>
      <a href={`${apiUrl}/health`} target="_blank" rel="noreferrer">
        Check API health
      </a>
    </main>
  );
}
