/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  // API routes read the content bank (grading, tutor retrieval), so ship it with the functions.
  outputFileTracingIncludes: { '/api/**/*': ['./content/**/*.json'], '/course/**/*': ['./private/course.enc'], '/course': ['./private/course.enc'] },
};
export default nextConfig;
