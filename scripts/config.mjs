// Generates web/config.js content from environment variables (.env).
export function configJs(env=process.env){
 const config={apiBase:env.API_BASE_URL||''};
 if(env.API_TOKEN)config.apiToken=env.API_TOKEN;
 return 'window.SHIORI_CONFIG='+JSON.stringify(config)+';\n';
}