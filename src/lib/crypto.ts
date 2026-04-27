const encoder = new TextEncoder();
const decoder = new TextDecoder();

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach(b => binary += String.fromCharCode(b));
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// --- Key Pair Generation (ECDH P-256) ---

export interface KeyPairStrings {
  publicKey: string;   // base64-encoded SPKI
  privateKey: string;  // base64-encoded PKCS8
}

export async function generateKeyPair(): Promise<KeyPairStrings> {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey', 'deriveBits']
  );
  const publicKeyBuffer = await crypto.subtle.exportKey('spki', keyPair.publicKey);
  const privateKeyBuffer = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
  return {
    publicKey: arrayBufferToBase64(publicKeyBuffer),
    privateKey: arrayBufferToBase64(privateKeyBuffer),
  };
}

async function importPublicKey(base64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'spki',
    base64ToArrayBuffer(base64),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
}

async function importPrivateKey(base64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'pkcs8',
    base64ToArrayBuffer(base64),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveKey', 'deriveBits']
  );
}

// Derive AES key from ECDH shared secret
async function deriveSharedKey(privateKey: CryptoKey, publicKey: CryptoKey): Promise<CryptoKey> {
  return crypto.subtle.deriveKey(
    { name: 'ECDH', public: publicKey },
    privateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// --- Password-based key derivation (fallback) ---

async function deriveKeyFromPassword(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoded = encoder.encode(password);
  const keyMaterial = await crypto.subtle.importKey(
    'raw', encoded.buffer as ArrayBuffer, 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// --- Encrypt with key pair (hybrid: ephemeral ECDH + AES-GCM) ---

export async function encryptWithPublicKey(plaintext: string, recipientPublicKeyBase64: string): Promise<{
  ciphertext: string;
  ephemeralPublicKey: string;
}> {
  // Generate ephemeral key pair
  const ephemeral = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey', 'deriveBits']
  );
  const recipientPubKey = await importPublicKey(recipientPublicKeyBase64);
  const sharedKey = await deriveSharedKey(ephemeral.privateKey, recipientPubKey);

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    sharedKey,
    encoder.encode(plaintext)
  );

  // Pack iv + ciphertext
  const packed = new Uint8Array(iv.length + new Uint8Array(ciphertextBuffer).length);
  packed.set(iv, 0);
  packed.set(new Uint8Array(ciphertextBuffer), iv.length);

  const ephemeralPubBuffer = await crypto.subtle.exportKey('spki', ephemeral.publicKey);

  return {
    ciphertext: arrayBufferToBase64(packed.buffer),
    ephemeralPublicKey: arrayBufferToBase64(ephemeralPubBuffer),
  };
}

export async function decryptWithPrivateKey(
  ciphertextBase64: string,
  ephemeralPublicKeyBase64: string,
  recipientPrivateKeyBase64: string
): Promise<string> {
  const recipientPrivKey = await importPrivateKey(recipientPrivateKeyBase64);
  const ephemeralPubKey = await importPublicKey(ephemeralPublicKeyBase64);
  const sharedKey = await deriveSharedKey(recipientPrivKey, ephemeralPubKey);

  const packed = new Uint8Array(base64ToArrayBuffer(ciphertextBase64));
  const iv = packed.slice(0, 12);
  const ciphertext = packed.slice(12);

  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    sharedKey,
    ciphertext
  );
  return decoder.decode(plaintext);
}

// --- Password-based encrypt/decrypt ---

export async function encryptData(plaintext: string, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKeyFromPassword(password, salt);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(plaintext)
  );
  const packed = new Uint8Array(salt.length + iv.length + new Uint8Array(ciphertext).length);
  packed.set(salt, 0);
  packed.set(iv, salt.length);
  packed.set(new Uint8Array(ciphertext), salt.length + iv.length);
  return arrayBufferToBase64(packed.buffer);
}

export async function decryptData(encoded: string, password: string): Promise<string> {
  const packed = new Uint8Array(base64ToArrayBuffer(encoded));
  const salt = packed.slice(0, 16);
  const iv = packed.slice(16, 28);
  const ciphertext = packed.slice(28);
  const key = await deriveKeyFromPassword(password, salt);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );
  return decoder.decode(plaintext);
}

// --- ID & Storage ---

export function generateId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map(b => b.toString(16).padStart(2, '0')).join('');
}

export interface StoredSecret {
  id: string;
  data: string;
  expiresAt: number;
  hasPassword: boolean;
  ephemeralPublicKey?: string;
  mode: 'password' | 'keypair';
  isFile?: boolean;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
}

// --- File encryption helpers ---

export async function encryptFile(file: File, password: string): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const fileBytes = new Uint8Array(arrayBuffer);
  // Encode metadata + file content as JSON-like structure: [metadataLength][metadata][fileBytes]
  const metadata = JSON.stringify({ name: file.name, type: file.type, size: file.size });
  const metaBytes = encoder.encode(metadata);
  const metaLen = new Uint8Array(4);
  new DataView(metaLen.buffer).setUint32(0, metaBytes.length);
  
  const combined = new Uint8Array(4 + metaBytes.length + fileBytes.length);
  combined.set(metaLen, 0);
  combined.set(metaBytes, 4);
  combined.set(fileBytes, 4 + metaBytes.length);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKeyFromPassword(password, salt);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    combined
  );
  const packed = new Uint8Array(salt.length + iv.length + new Uint8Array(ciphertext).length);
  packed.set(salt, 0);
  packed.set(iv, salt.length);
  packed.set(new Uint8Array(ciphertext), salt.length + iv.length);
  return arrayBufferToBase64(packed.buffer);
}

export async function decryptFile(encoded: string, password: string): Promise<{ name: string; type: string; size: number; data: Uint8Array }> {
  const packed = new Uint8Array(base64ToArrayBuffer(encoded));
  const salt = packed.slice(0, 16);
  const iv = packed.slice(16, 28);
  const ciphertext = packed.slice(28);
  const key = await deriveKeyFromPassword(password, salt);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );
  const combined = new Uint8Array(decrypted);
  const metaLen = new DataView(combined.buffer).getUint32(0);
  const metaBytes = combined.slice(4, 4 + metaLen);
  const metadata = JSON.parse(decoder.decode(metaBytes));
  const fileData = combined.slice(4 + metaLen);
  return { name: metadata.name, type: metadata.type, size: metadata.size, data: fileData };
}

export async function encryptFileWithPublicKey(file: File, recipientPublicKeyBase64: string): Promise<{
  ciphertext: string;
  ephemeralPublicKey: string;
}> {
  const arrayBuffer = await file.arrayBuffer();
  const fileBytes = new Uint8Array(arrayBuffer);
  const metadata = JSON.stringify({ name: file.name, type: file.type, size: file.size });
  const metaBytes = encoder.encode(metadata);
  const metaLen = new Uint8Array(4);
  new DataView(metaLen.buffer).setUint32(0, metaBytes.length);
  
  const combined = new Uint8Array(4 + metaBytes.length + fileBytes.length);
  combined.set(metaLen, 0);
  combined.set(metaBytes, 4);
  combined.set(fileBytes, 4 + metaBytes.length);

  const ephemeral = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey', 'deriveBits']
  );
  const recipientPubKey = await importPublicKey(recipientPublicKeyBase64);
  const sharedKey = await deriveSharedKey(ephemeral.privateKey, recipientPubKey);

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    sharedKey,
    combined
  );

  const packed = new Uint8Array(iv.length + new Uint8Array(ciphertextBuffer).length);
  packed.set(iv, 0);
  packed.set(new Uint8Array(ciphertextBuffer), iv.length);

  const ephemeralPubBuffer = await crypto.subtle.exportKey('spki', ephemeral.publicKey);

  return {
    ciphertext: arrayBufferToBase64(packed.buffer),
    ephemeralPublicKey: arrayBufferToBase64(ephemeralPubBuffer),
  };
}

export async function decryptFileWithPrivateKey(
  ciphertextBase64: string,
  ephemeralPublicKeyBase64: string,
  recipientPrivateKeyBase64: string
): Promise<{ name: string; type: string; size: number; data: Uint8Array }> {
  const recipientPrivKey = await importPrivateKey(recipientPrivateKeyBase64);
  const ephemeralPubKey = await importPublicKey(ephemeralPublicKeyBase64);
  const sharedKey = await deriveSharedKey(recipientPrivKey, ephemeralPubKey);

  const packed = new Uint8Array(base64ToArrayBuffer(ciphertextBase64));
  const iv = packed.slice(0, 12);
  const ciphertext = packed.slice(12);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    sharedKey,
    ciphertext
  );
  const combined = new Uint8Array(decrypted);
  const metaLen = new DataView(combined.buffer).getUint32(0);
  const metaBytes = combined.slice(4, 4 + metaLen);
  const metadata = JSON.parse(decoder.decode(metaBytes));
  const fileData = combined.slice(4 + metaLen);
  return { name: metadata.name, type: metadata.type, size: metadata.size, data: fileData };
}

export async function storeSecret(secret: StoredSecret): Promise<void> {
  const { supabase } = await import('@/integrations/supabase/client');
  const { error } = await supabase.from('encrypted_secrets').insert({
    secret_id: secret.id,
    data: secret.data,
    expires_at: new Date(secret.expiresAt).toISOString(),
    has_password: secret.hasPassword,
    ephemeral_public_key: secret.ephemeralPublicKey || null,
    mode: secret.mode,
    is_file: secret.isFile || false,
    file_name: secret.fileName || null,
    file_type: secret.fileType || null,
    file_size: secret.fileSize || null,
  });
  if (error) throw new Error(`Failed to store secret: ${error.message}`);
}

export async function getSecret(id: string): Promise<StoredSecret | null> {
  const { supabase } = await import('@/integrations/supabase/client');
  const { data, error } = await supabase
    .from('encrypted_secrets')
    .select('*')
    .eq('secret_id', id)
    .maybeSingle();
  if (error || !data) return null;
  const expiresAt = new Date(data.expires_at).getTime();
  if (Date.now() > expiresAt) {
    await supabase.from('encrypted_secrets').delete().eq('secret_id', id);
    return null;
  }
  return {
    id: data.secret_id,
    data: data.data,
    expiresAt,
    hasPassword: data.has_password,
    ephemeralPublicKey: data.ephemeral_public_key || undefined,
    mode: data.mode as 'password' | 'keypair',
    isFile: data.is_file || undefined,
    fileName: data.file_name || undefined,
    fileType: data.file_type || undefined,
    fileSize: data.file_size || undefined,
  };
}

export async function deleteSecret(id: string): Promise<void> {
  const { supabase } = await import('@/integrations/supabase/client');
  await supabase.from('encrypted_secrets').delete().eq('secret_id', id);
}
