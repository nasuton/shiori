import { decodeTokenKey } from '../web/auth.js';

export function configJs(env = process.env) {
  if (!env.API_TOKEN?.trim()) throw new Error('API_TOKEN を設定してください。');
  decodeTokenKey(env.API_TOKEN_AES_KEY);
  const config = {
    apiBase: env.API_BASE_URL || '',
    apiToken: env.API_TOKEN,
    apiTokenAesKey: env.API_TOKEN_AES_KEY
  };
  return 'window.SHIORI_CONFIG=' + JSON.stringify(config) + ';\n';
}
