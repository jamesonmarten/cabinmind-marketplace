const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://products.devcabin.tech';

export async function getServerSideProps({ res }) {
  // One group for every crawler, AI search and training bots named explicitly
  // so they get the same rules as everyone else.
  const robots = `User-agent: *
User-agent: Googlebot
User-agent: Bingbot
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-User
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
Allow: /
Disallow: /admin
Disallow: /api
Disallow: /dashboard
Disallow: /checkout

Sitemap: ${SITE_URL}/sitemap.xml
`;

  res.setHeader('Content-Type', 'text/plain');
  res.write(robots);
  res.end();

  return { props: {} };
}

export default function Robots() {
  return null;
}
