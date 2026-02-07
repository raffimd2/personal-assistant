/** @type {import('next').NextConfig} */
const nextConfig = {
  // Export as static site for Firebase Hosting
  output: 'export',

  // Disable image optimization for static export
  images: {
    unoptimized: true,
  },

  reactStrictMode: true,

  // Trailing slashes for Firebase Hosting compatibility
  trailingSlash: true,
}

module.exports = nextConfig
