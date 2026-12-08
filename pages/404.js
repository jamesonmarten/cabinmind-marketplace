import Link from 'next/link';
import Layout from '../components/Layout';

const links = [
  { href: '/agents', label: 'Browse AI Agents' },
  { href: '/wordpress', label: 'WordPress Plugins' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/demo', label: 'Try It Free' },
];

export default function NotFound() {
  return (
    <Layout
      title="Page Not Found | CabinMind"
      description="The page you're looking for doesn't exist."
      canonicalPath="/404"
      noindex
    >
      <section className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="max-w-xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-400">404</p>
          <h1 className="mt-3 text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Lost in the <span className="gradient-text">woods</span>
          </h1>
          <p className="mt-4 text-gray-400">
            The page you're looking for moved, was removed, or never existed.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/"
              className="px-5 py-3 rounded-lg bg-gradient-to-r from-brand-500 to-purple-600 text-white font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-brand-500/30"
            >
              Back to Home
            </Link>
            <a
              href="https://devcabin.tech"
              className="px-5 py-3 rounded-lg border border-white/15 text-gray-300 hover:text-white hover:border-white/30 transition-colors"
            >
              Visit devcabin.tech
            </a>
          </div>

          <ul className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="text-gray-400 hover:text-white transition-colors">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </Layout>
  );
}
