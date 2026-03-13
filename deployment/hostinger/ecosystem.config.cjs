module.exports = {
  apps: [
    {
      name: "nexto-backend",
      cwd: "./backend",
      script: "src/index.js",
      interpreter: "node",
      exec_mode: "fork",
      instances: 1,
      watch: false,
      max_memory_restart: "300M",
      env: {
        NODE_ENV: "production",
        PORT: 5000,
      },
    },
  ],
};
