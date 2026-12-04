import type { NextConfig } from "next";
import path from "path";

const rawBackendApiBaseUrl =
  process.env.BACKEND_API_BASE_URL ||
  process.env.BACKEND_API_URL ||
  "http://localhost:5000";
const backendApiBaseUrl = rawBackendApiBaseUrl.replace(/\/+$/, "");
const useBackendApiProxy = process.env.USE_BACKEND_API_PROXY !== "false";

const backendProxyRules = [
  {
    source: "/api/user/:path*",
    destination: `${backendApiBaseUrl}/api/user/:path*`,
  },
  {
    source: "/api/syllabus/:path*",
    destination: `${backendApiBaseUrl}/api/syllabus/:path*`,
  },
  {
    source: "/api/subject/:path*",
    destination: `${backendApiBaseUrl}/api/subject/:path*`,
  },
  {
    source: "/api/schedule/:path*",
    destination: `${backendApiBaseUrl}/api/schedule/:path*`,
  },
  {
    source: "/api/rbac/:path*",
    destination: `${backendApiBaseUrl}/api/rbac/:path*`,
  },
  {
    source: "/api/notice/:path*",
    destination: `${backendApiBaseUrl}/api/notice/:path*`,
  },
  {
    source: "/api/logbook/:path*",
    destination: `${backendApiBaseUrl}/api/logbook/:path*`,
  },
  {
    source: "/api/class/:path*",
    destination: `${backendApiBaseUrl}/api/class/:path*`,
  },
  {
    source: "/api/department/:path*",
    destination: `${backendApiBaseUrl}/api/department/:path*`,
  },
  {
    source: "/api/staff-attendance/:path*",
    destination: `${backendApiBaseUrl}/api/staff-attendance/:path*`,
  },
  {
    source: "/api/batch/:path*",
    destination: `${backendApiBaseUrl}/api/batch/:path*`,
  },
  {
    source: "/api/attendance/:path*",
    destination: `${backendApiBaseUrl}/api/attendance/:path*`,
  },
  {
    source: "/api/attendance-device/:path*",
    destination: `${backendApiBaseUrl}/api/attendance-device/:path*`,
  },
  {
    source: "/api/academic-year/:path*",
    destination: `${backendApiBaseUrl}/api/academic-year/:path*`,
  },
  {
    source: "/api/admin/library/:path*",
    destination: `${backendApiBaseUrl}/api/admin/library/:path*`,
  },
  {
    source: "/api/exam/:path*",
    destination: `${backendApiBaseUrl}/api/exam/:path*`,
  },
  {
    source: "/api/student-attendance/:path*",
    destination: `${backendApiBaseUrl}/api/student-attendance/:path*`,
  },
];

const nextConfig: NextConfig = {
  // funnel ko lagi
  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        "nishans-macbook-air.tailfa1af7.ts.net",
        "nishans-macbook-air-1.tailfa1af7.ts.net",
      ],
    },
  },

  headers: async () => {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,DELETE,PATCH,POST,PUT",
          },
          {
            key: "Access-Control-Allow-Headers",
            value:
              "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version",
          },
        ],
      },
    ];
  },

  async rewrites() {
    const beforeFiles = useBackendApiProxy ? backendProxyRules : [];

    return {
      beforeFiles,
      afterFiles: [
        {
          // 1. Catch the heartbeat/ping (The device "checks in" here)
          source: "/iclock/getrequest",
          destination: "/api/attendance/heartbeat", // Your API route
        },
        {
          // 2. Catch the actual attendance logs
          source: "/iclock/cdata",
          destination: "/api/attendance/receive", // Your API route
        },
        // Note: Some devices use /iclock/devicecmd for commands
      ],
    };
  },

  // funnel yaha sakiyo

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  allowedDevOrigins: ['192.168.1.143', '10.167.5.157'],

  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
