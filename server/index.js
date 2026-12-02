/* Запуск: npm start (или npm run dev). Приложение и API на одном адресе: http://localhost:8000 */
'use strict';
const { createApp } = require('./app');

const arg = process.argv.indexOf('--port');
const port = Number(arg > 0 ? process.argv[arg + 1] : process.env.PORT) || 8000;
const { server, stop, config } = createApp();
server.listen(port, () => {
  console.log(`Сбер Улыбка: http://localhost:${port}`);
  console.log(`API:         http://localhost:${port}/api/health`);
  console.log(`Админка:     http://localhost:${port}/admin  (ключ — в файле ${config.dataDir}/admin-token.txt)`);
  console.log(`Данные:      ${config.dataDir}`);
  if (config.smsMode === 'demo') console.log('СМС: режим demo — код входа приходит в ответе API и подставляется в приложении');
});
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { stop().then(() => process.exit(0)); setTimeout(() => process.exit(0), 1500).unref(); });
