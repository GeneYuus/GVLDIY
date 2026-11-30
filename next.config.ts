import fs from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

function resolveDevBootDeploymentId(): string {
  const fromEnv = process.env.NEXT_DEPLOYMENT_ID?.trim();
  if (fromEnv) {
    return fromEnv;
  }

  const stampDir = path.join(process.cwd(), '.next-dev');
  const stampFile = path.join(stampDir, 'dpl-id.txt');

  try {
    const existing = fs.readFileSync(stampFile, 'utf8').trim();
    if (existing) {
      process.env.NEXT_DEPLOYMENT_ID = existing;
      return existing;
    }
  } catch {
    // Stamp file does not exist yet on fresh boot
  }

  const candidate = `gvldiy-${Date.now()}`;
  try {
    fs.mkdirSync(stampDir, { recursive: true });
    fs.writeFileSync(stampFile, candidate, { encoding: 'utf8', flag: 'wx' });
    process.env.NEXT_DEPLOYMENT_ID = candidate;
    return candidate;
  } catch {
    try {
      const winner = fs.readFileSync(stampFile, 'utf8').trim();
      if (winner) {
        process.env.NEXT_DEPLOYMENT_ID = winner;
        return winner;
      }
    } catch {
      // Fallback to in-memory candidate if filesystem is read-only
    }
    process.env.NEXT_DEPLOYMENT_ID = candidate;
    return candidate;
  }
}

export default function createNextConfig(phase: string): NextConfig {
  const isDevServer = phase === PHASE_DEVELOPMENT_SERVER;
  const devDeploymentId = isDevServer ? resolveDevBootDeploymentId() : undefined;
  const isHostingerProduction =
    !isDevServer &&
    Boolean(
      process.env.DB_HOST?.trim() ||
        process.env.ADMIN_PASSWORD_HASH?.trim() ||
        process.env.ADMIN_PASSKEY?.trim()
    );

  const baseCspDirectives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDevServer ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.r2.dev https://*.greenvillediyarchive.org https://www.googleapis.com https://i.ytimg.com",
    "media-src 'self' data: blob: https://*.r2.dev https://*.greenvillediyarchive.org https://www.googleapis.com https://samply.app",
    "font-src 'self' data:",
    `connect-src 'self' data: blob:${isDevServer ? ' ws: wss:' : ''} https://*.r2.dev https://*.greenvillediyarchive.org https://samply.app`,
    "frame-src 'self' https://www.youtube-nocookie.com https://samply.app",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];

  const publicCsp = baseCspDirectives.join('; ');
  const prodAdminCsp = [...baseCspDirectives, "frame-ancestors 'none'"].join('; ');

  return {
    distDir: isDevServer ? '.next-dev' : '.next',
    deploymentId: devDeploymentId,
    output: isDevServer ? undefined : 'standalone',
    devIndicators: false,
    reactStrictMode: true,
    productionBrowserSourceMaps: false,
    eslint: {
      ignoreDuringBuilds: true,
    },
    // Type-checking runs sequentially via `tsc --noEmit` in `npm run build` before `next build`
    // to avoid spawning a concurrent 550MB TypeScript worker during Webpack bundling.
    typescript: {
      ignoreBuildErrors: true,
    },
    experimental: {
      webpackMemoryOptimizations: true,
      cpus: 1,
      workerThreads: false,
      optimizePackageImports: ['lucide-react', '@puckeditor/core'],
    },
    images: {
      remotePatterns: [
        {
          protocol: 'https',
          hostname: '**.r2.dev',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: '**.greenvillediyarchive.org',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'www.googleapis.com',
          port: '',
          pathname: '/**',
        },
      ],
    },
    async headers() {
      const staticCacheRules = isDevServer
        ? [
            {
              source: '/_next/static/media/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
            {
              source: '/_next/static/chunks/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'private, max-age=300',
                },
              ],
            },
            {
              source: '/_next/static/css/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'private, max-age=300',
                },
              ],
            },
            {
              source: '/assets/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=86400',
                },
              ],
            },
          ]
        : [
            {
              source: '/_next/static/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
            {
              source: '/assets/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
          ];

      const rules = [
        ...staticCacheRules,
        {
          source: '/:path*',
          headers: [
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            {
              key: 'Referrer-Policy',
              value: 'strict-origin-when-cross-origin',
            },
            {
              key: 'Permissions-Policy',
              value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
            },
            {
              key: 'Content-Security-Policy',
              value: publicCsp,
            },
          ],
        },
      ];

      // Enforce strict anti-framing on /admin when Hostinger production credentials are set,
      // while allowing AI Studio Dev Preview and Shared Applet iframes to render /admin cleanly.
      if (isHostingerProduction) {
        rules.push(
          {
            source: '/admin',
            headers: [
              { key: 'X-Frame-Options', value: 'DENY' },
              { key: 'Content-Security-Policy', value: prodAdminCsp },
            ],
          },
          {
            source: '/admin/:path*',
            headers: [
              { key: 'X-Frame-Options', value: 'DENY' },
              { key: 'Content-Security-Policy', value: prodAdminCsp },
            ],
          }
        );
      }

      return rules;
    },
    transpilePackages: ['motion'],
    webpack: (config, { dev }) => {
      // Disable multi-hundred-MB persistent webpack packfiles on tmpfs RAM disk
      config.cache = false;
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      if (dev && process.env.DISABLE_HMR === 'true') {
        config.watchOptions = {
          ignored: /.*/,
        };
      }
      return config;
    },
  };
}
