// pm2: `pm2 start ecosystem.config.cjs` (first time) / `pm2 reload ecosystem.config.cjs --update-env` (updates)
module.exports = {
  apps: [
    {
      name: "zayona",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start",
      env: { NODE_ENV: "production", PORT: process.env.ZAYONA_PORT || 3210 }, // pick a port no other app on the VPS uses
      max_memory_restart: "700M",
      time: true,
    },
  ],
};
