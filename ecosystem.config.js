module.exports = {
  apps: [
    {
      name: "es-backend",
      cwd: "./Event_Spacing_backend",
      script: "dist/server.js",
      env: {
        NODE_ENV: "production",
        PORT: 5050,
      },
    },
    {
      name: "es-customer",
      cwd: "./Event_Spacing_customer_ui",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 4000",
      env: {
        NODE_ENV: "production",
        PORT: 4000,
      },
    },
    {
      name: "es-vendor",
      cwd: "./Event_Spacing_vendor_ui",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 4001",
      env: {
        NODE_ENV: "production",
        PORT: 4001,
      },
    },
    {
      name: "es-admin",
      cwd: "./Event_Spacing_admin_ui",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 4002",
      env: {
        NODE_ENV: "production",
        PORT: 4002,
      },
    },
  ],
};
