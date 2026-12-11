/** @type {import('next').NextConfig} */
// Static export: `next build` writes plain HTML/CSS/JS to out/, which GitHub Pages serves.
const nextConfig = {
  output: "export",
  reactStrictMode: true,
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
