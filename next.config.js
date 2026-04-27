/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'https://apnastore-api-csa6fcaucufjg5ff.centralindia-01.azurewebsites.net',
  },
};

module.exports = nextConfig;
