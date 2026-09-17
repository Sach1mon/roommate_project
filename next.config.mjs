/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: [
    "roommate.o-r.kr",
  ],
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
