import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Allow CORS headers for iframe embedding
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ]
  },
}

export default nextConfig
