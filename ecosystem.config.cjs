// Config de pm2 para el VPS. El workflow de deploy la copia a $DEPLOY_PATH y
// exporta DEPLOY_PATH, APP_NAME, APP_PORT y APP_HOSTS antes de recargar.
const deployPath = process.env.DEPLOY_PATH || '/var/www/admin.boutiqueana.com.pe';
const current = `${deployPath}/current`;

module.exports = {
  apps: [
    {
      name: process.env.APP_NAME || 'tienda-ana-admin',
      script: `${current}/dist/tienda-ana-admin/server/server.mjs`,
      cwd: current,
      autorestart: true,
      max_memory_restart: '300M',
      listen_timeout: 10000,
      kill_timeout: 5000,
      env: {
        NODE_ENV: 'production',
        PORT: process.env.APP_PORT || '4005',
        NG_ALLOWED_HOSTS: process.env.APP_HOSTS || 'admin.boutiqueana.com.pe',
      },
    },
  ],
};
