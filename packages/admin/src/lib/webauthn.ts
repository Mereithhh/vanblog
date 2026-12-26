export function isPasskeySupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.credentials)
  );
}

export function isSecurePasskeyContext(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.isSecureContext) return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export function base64UrlToUint8Array(base64url: string): Uint8Array {
  const padded =
    base64url.replace(/-/g, '+').replace(/_/g, '/') +
    '='.repeat((4 - (base64url.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function arrayBufferToBase64Url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export async function startPasskeyRegistration(serverOptions: any) {
  const publicKey: PublicKeyCredentialCreationOptions = {
    challenge: toArrayBuffer(base64UrlToUint8Array(serverOptions.challenge)),
    rp: serverOptions.rp,
    user: {
      ...serverOptions.user,
      id: toArrayBuffer(base64UrlToUint8Array(serverOptions.user.id)),
    },
    pubKeyCredParams: serverOptions.pubKeyCredParams,
    timeout: serverOptions.timeout ?? 60000,
    attestation: serverOptions.attestation ?? 'none',
    authenticatorSelection: serverOptions.authenticatorSelection,
    excludeCredentials: (serverOptions.excludeCredentials || []).map((c: any) => ({
      type: 'public-key' as const,
      id: toArrayBuffer(base64UrlToUint8Array(c.id)),
      transports: c.transports,
    })),
  };

  const cred = (await navigator.credentials.create({
    publicKey,
  })) as PublicKeyCredential | null;

  if (!cred) {
    throw new Error('Passkey registration was cancelled');
  }

  const response = cred.response as AuthenticatorAttestationResponse;
  const transports =
    typeof response.getTransports === 'function' ? response.getTransports() : [];

  return {
    id: cred.id,
    transports,
    response: {
      clientDataJSON: arrayBufferToBase64Url(response.clientDataJSON),
      attestationObject: arrayBufferToBase64Url(response.attestationObject),
    },
  };
}

export async function startPasskeyAuthentication(serverOptions: any) {
  const publicKey: PublicKeyCredentialRequestOptions = {
    challenge: toArrayBuffer(base64UrlToUint8Array(serverOptions.challenge)),
    rpId: serverOptions.rpId,
    timeout: serverOptions.timeout ?? 60000,
    userVerification: serverOptions.userVerification ?? 'preferred',
    ...(Array.isArray(serverOptions.allowCredentials) && serverOptions.allowCredentials.length > 0
      ? {
          allowCredentials: serverOptions.allowCredentials.map((c: any) => ({
            type: 'public-key' as const,
            id: toArrayBuffer(base64UrlToUint8Array(c.id)),
            transports: c.transports,
          })),
        }
      : {}),
  };

  const cred = (await navigator.credentials.get({
    publicKey,
  })) as PublicKeyCredential | null;

  if (!cred) {
    throw new Error('Passkey authentication was cancelled');
  }

  const response = cred.response as AuthenticatorAssertionResponse;

  return {
    id: cred.id,
    response: {
      clientDataJSON: arrayBufferToBase64Url(response.clientDataJSON),
      authenticatorData: arrayBufferToBase64Url(response.authenticatorData),
      signature: arrayBufferToBase64Url(response.signature),
      ...(response.userHandle
        ? { userHandle: arrayBufferToBase64Url(response.userHandle) }
        : {}),
    },
  };
}
