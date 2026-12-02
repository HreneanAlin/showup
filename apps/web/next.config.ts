import type { NextConfig } from 'next';

// Server-only: where the Fastify API listens. Proxying `/api/*` through this origin
// keeps the admin session cookie first-party (no cross-site cookies, no token in JS).
const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:3001';

const nextConfig: NextConfig = {
  // Don't let `next dev` write apps/web/AGENTS.md: Claude Code reads CLAUDE.md files, and
  // repo-wide agent guidance lives in the root CLAUDE.md / AGENTS.md.
  agentRules: false,
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiOrigin}/api/:path*` }];
  },
};

export default nextConfig;
