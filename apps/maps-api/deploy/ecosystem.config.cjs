// PM2 config for the maps-api server. The build copies it next to main.js.
// Start: pm2 start ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: 'bsab-api',
      script: './main.js',
      cwd: __dirname,
      // Loads secrets from .env next to main.js. Requires Node.js 20.6 or later.
      node_args: '--env-file=.env',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
