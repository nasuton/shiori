// The Go API expects v1.<base64url(12-byte IV || ciphertext || 16-byte GCM tag)>.
export function decodeTokenKey(encodedKey) {
  const message = 'API_TOKEN_AES_KEY に標準Base64で表した32バイトの鍵を設定してください。';
  if (typeof encodedKey !== 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(encodedKey)) {
    throw new Error(message);
  }
  const binary = atob(encodedKey);
  if (btoa(binary) !== encodedKey) throw new Error(message);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

export function createAuthorization(config) {
  let keyPromise;
  return async function authorization() {
    if (!config.apiToken?.trim()) throw new Error('API_TOKEN を設定してください。');
    if (!globalThis.crypto?.subtle) throw new Error('認証にはHTTPSまたはlocalhostでページを開いてください。');
    keyPromise ??= crypto.subtle.importKey('raw', decodeTokenKey(config.apiTokenAesKey), 'AES-GCM', false, ['encrypt']);
    const key = await keyPromise;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode(config.apiToken);
    const ciphertext = await crypto.subtle.encrypt({name: 'AES-GCM', iv, tagLength: 128}, key, plaintext);
    const envelope = new Uint8Array(iv.length + ciphertext.byteLength);
    envelope.set(iv);
    envelope.set(new Uint8Array(ciphertext), iv.length);
    const encoded = btoa(Array.from(envelope, byte => String.fromCharCode(byte)).join(''));
    return 'Bearer v1.' + encoded.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  };
}
