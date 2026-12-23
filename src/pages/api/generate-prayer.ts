import type { APIRoute } from 'astro';
export const POST: APIRoute = () => new Response(null, { status: 410 });
