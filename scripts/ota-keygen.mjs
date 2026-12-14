#!/usr/bin/env node
import crypto from 'node:crypto';

const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

console.log('=== PUBLIC KEY (safe to embed in ota.crypto.ts or VAN_BLOG_OTA_PUBLIC_KEY) ===');
console.log(publicKey);
console.log('=== PRIVATE KEY (store ONLY in GitHub Secret OTA_SIGNING_PRIVATE_KEY) ===');
console.log(privateKey);
