import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type Role = 'friend' | 'relative' | 'owner';
export type WishCategory = 'Dugona' | 'Qarindosh';
export type GiftKey = 'rose_bouquet' | 'silk_hijab' | 'golden_tasbih' | 'duas_keepsake';

export const VALID_GIFT_KEYS = new Set<GiftKey>([
  'rose_bouquet',
  'silk_hijab',
  'golden_tasbih',
  'duas_keepsake',
]);

export const WISH_PHOTOS_BUCKET = 'wish-photos';
export const CELEBRATION_BROADCAST_CHANNEL = 'celebration-updates';
export const CELEBRATION_BROADCAST_EVENT = 'new_entry';
export const MIN_SESSION_SECRET_LENGTH = 16;
export const MIN_SCRYPT_SALT_HEX_LENGTH = 32; // 16 bytes
export const SCRYPT_KEY_LENGTH = 64; // 64 bytes -> 128 hex chars
export const SCRYPT_HASH_HEX_LENGTH = SCRYPT_KEY_LENGTH * 2;
const USERNAME_REGEX = /^[a-z0-9._-]{2,64}$/;
const HEX_REGEX = /^[0-9a-f]+$/;

export const ALLOWED_IMAGE_MIME_TO_EXT: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export interface StoredWish {
  id: string;
  senderName: string;
  category: WishCategory;
  message: string;
  photoPath?: string | null;
  createdAt: string;
  displayDate: string;
}

export interface StoredGift {
  id: string;
  senderName: string;
  category: WishCategory;
  giftKey: GiftKey;
  note: string;
  photoPath?: string | null;
  createdAt: string;
  displayDate: string;
}

interface CredentialRecord {
  username: string;
  role: Role;
  salt: string;
  hashHex: string;
}

export interface AuthConfigStatus {
  configured: boolean;
  roles: {
    friend: boolean;
    relative: boolean;
    owner: boolean;
  };
  duplicateUsername: boolean;
}

export interface TokenPayload {
  sub: string;
  role: Role;
  displayName: string;
  iat: number;
  exp: number;
}

export interface SupabaseJwtPayload {
  sub: string;
  email?: string;
  email_verified?: boolean;
  role?: string;
  iss?: string;
  exp?: number;
  [key: string]: unknown;
}

export type StorageBackend = 'supabase' | 'local-json' | 'unconfigured';

export interface BackendResult<T> {
  status: number;
  body: T;
  headers?: Record<string, string>;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const JWKS_CACHE_TTL_MS = 1000 * 60 * 10; // 10 minutes
const JWKS_TIMEOUT_MS = 6_000;
const PHOTO_PATH_REGEX = /^(wishes|gifts)\/[a-zA-Z0-9_-]{8,80}\.(jpg|png|webp)$/;

// In-memory login brute-force rate limiter (per Vercel instance / Node process).
const LOGIN_RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILURES_PER_USER_IP = 8;
const MAX_FAILURES_PER_IP = 20;
const MAX_RATE_ENTRIES = 5_000;

interface RateEntry {
  count: number;
  resetAt: number;
}

const loginFailureBuckets = new Map<string, RateEntry>();

const MODULE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const DEFAULT_ROOT_DIR = path.resolve(MODULE_DIR, '..');

// Used strictly in non-production local development when SESSION_SECRET isn't set.
const DEV_ONLY_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
}

export function isSessionSecretConfigured(): boolean {
  const configured = process.env.SESSION_SECRET?.trim();
  return Boolean(configured && configured.length >= MIN_SESSION_SECRET_LENGTH);
}

function getRequiredSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= MIN_SESSION_SECRET_LENGTH) {
    return configured;
  }
  if (isProductionRuntime()) {
    throw new Error('SESSION_SECRET_MISSING');
  }
  return DEV_ONLY_SESSION_SECRET;
}

function pruneRateBuckets(now: number): void {
  if (loginFailureBuckets.size < MAX_RATE_ENTRIES) {
    return;
  }
  for (const [key, entry] of loginFailureBuckets) {
    if (now >= entry.resetAt) {
      loginFailureBuckets.delete(key);
    }
  }
  if (loginFailureBuckets.size >= MAX_RATE_ENTRIES) {
    const oldestKey = loginFailureBuckets.keys().next().value;
    if (typeof oldestKey === 'string') {
      loginFailureBuckets.delete(oldestKey);
    }
  }
}

function getActiveRateEntry(key: string, now: number): RateEntry | null {
  const entry = loginFailureBuckets.get(key);
  if (!entry) return null;
  if (now >= entry.resetAt) {
    loginFailureBuckets.delete(key);
    return null;
  }
  return entry;
}

function incrementRateEntry(key: string, now: number): void {
  pruneRateBuckets(now);
  const existing = getActiveRateEntry(key, now);
  if (existing) {
    existing.count += 1;
    return;
  }
  loginFailureBuckets.set(key, { count: 1, resetAt: now + LOGIN_RATE_WINDOW_MS });
}

export function resetLoginRateLimiter(): void {
  loginFailureBuckets.clear();
}

export function extractClientIp(
  headers: Record<string, string | string[] | undefined>,
  remoteAddress?: string,
): string {
  const forwarded = headers['x-forwarded-for'];
  const rawForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof rawForwarded === 'string' && rawForwarded.trim()) {
    const first = rawForwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = headers['x-real-ip'];
  const rawRealIp = Array.isArray(realIp) ? realIp[0] : realIp;
  if (typeof rawRealIp === 'string' && rawRealIp.trim()) {
    return rawRealIp.trim().slice(0, 64);
  }
  return remoteAddress?.trim().slice(0, 64) || 'unknown';
}

function checkLoginRateLimit(
  clientIp: string,
  username: string,
  now: number,
): { limited: boolean; retryAfterSec: number } {
  const ipEntry = getActiveRateEntry(`ip:${clientIp}`, now);
  const pairEntry = username ? getActiveRateEntry(`pair:${clientIp}:${username}`, now) : null;

  let blockedUntil = 0;
  if (ipEntry && ipEntry.count >= MAX_FAILURES_PER_IP) {
    blockedUntil = Math.max(blockedUntil, ipEntry.resetAt);
  }
  if (pairEntry && pairEntry.count >= MAX_FAILURES_PER_USER_IP) {
    blockedUntil = Math.max(blockedUntil, pairEntry.resetAt);
  }

  if (blockedUntil > now) {
    return {
      limited: true,
      retryAfterSec: Math.max(1, Math.ceil((blockedUntil - now) / 1000)),
    };
  }
  return { limited: false, retryAfterSec: 0 };
}

export function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString('hex');
}

export function createScryptPasswordHash(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = hashPassword(password, salt);
  return `scrypt:${salt}:${hashHex}`;
}

export function parseScryptPasswordHash(
  rawHash: string | undefined,
): { salt: string; hashHex: string } | null {
  if (typeof rawHash !== 'string') return null;
  const trimmed = rawHash.trim();
  const parts = trimmed.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return null;
  const salt = parts[1].toLowerCase();
  const hashHex = parts[2].toLowerCase();
  if (salt.length < MIN_SCRYPT_SALT_HEX_LENGTH || salt.length % 2 !== 0 || !HEX_REGEX.test(salt)) {
    return null;
  }
  if (hashHex.length !== SCRYPT_HASH_HEX_LENGTH || !HEX_REGEX.test(hashHex)) {
    return null;
  }
  return { salt, hashHex };
}

function normalizeConfiguredUsername(raw: string | undefined, fallback: string): string | null {
  const candidate = (raw?.trim() || fallback).toLowerCase();
  return USERNAME_REGEX.test(candidate) ? candidate : null;
}

// Dummy salt/hash used solely for constant-time work when an unknown username is submitted.
const DUMMY_SALT = crypto.randomBytes(16).toString('hex');
const DUMMY_HASH_BUF = crypto.scryptSync(crypto.randomBytes(24).toString('hex'), DUMMY_SALT, SCRYPT_KEY_LENGTH);

function loadCredentialStore(): {
  store: Map<string, CredentialRecord>;
  status: AuthConfigStatus;
} {
  const roleDefs: Array<{
    role: Role;
    defaultUsername: string;
    usernameEnv: string;
    hashEnv: string;
  }> = [
    {
      role: 'friend',
      defaultUsername: 'dugona',
      usernameEnv: 'AUTH_FRIEND_USERNAME',
      hashEnv: 'AUTH_FRIEND_PASSWORD_HASH',
    },
    {
      role: 'relative',
      defaultUsername: 'qarindosh',
      usernameEnv: 'AUTH_RELATIVE_USERNAME',
      hashEnv: 'AUTH_RELATIVE_PASSWORD_HASH',
    },
    {
      role: 'owner',
      defaultUsername: 'owner',
      usernameEnv: 'AUTH_OWNER_USERNAME',
      hashEnv: 'AUTH_OWNER_PASSWORD_HASH',
    },
  ];

  const store = new Map<string, CredentialRecord>();
  const roles = { friend: false, relative: false, owner: false };
  const seenUsernames = new Set<string>();
  let duplicateUsername = false;

  for (const def of roleDefs) {
    const username = normalizeConfiguredUsername(process.env[def.usernameEnv], def.defaultUsername);
    if (!username) continue;
    if (seenUsernames.has(username)) {
      duplicateUsername = true;
      continue;
    }
    seenUsernames.add(username);

    const parsedHash = parseScryptPasswordHash(process.env[def.hashEnv]);
    if (!parsedHash) continue;

    store.set(username, {
      username,
      role: def.role,
      salt: parsedHash.salt,
      hashHex: parsedHash.hashHex,
    });
    roles[def.role] = true;
  }

  return {
    store,
    status: {
      configured: roles.friend && roles.relative && roles.owner && !duplicateUsername,
      roles,
      duplicateUsername,
    },
  };
}

export function getAuthConfigStatus(): AuthConfigStatus {
  return loadCredentialStore().status;
}

export function isAuthConfigured(): boolean {
  return loadCredentialStore().status.configured;
}

export function signToken(payload: TokenPayload): string {
  const secret = getRequiredSessionSecret();
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  let secret: string;
  try {
    secret = getRequiredSessionSecret();
  } catch {
    return null;
  }

  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (
      !parsed ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.displayName !== 'string' ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (parsed.role !== 'friend' && parsed.role !== 'relative' && parsed.role !== 'owner') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function extractBearerTokenFromHeader(header: string | string[] | undefined): string | null {
  const raw = Array.isArray(header) ? header[0] : header;
  if (typeof raw !== 'string') return null;
  if (!raw.startsWith('Bearer ')) return null;
  const token = raw.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function isValidPhotoPath(photoPath: unknown): photoPath is string {
  return (
    typeof photoPath === 'string' &&
    photoPath.length <= 240 &&
    !photoPath.includes('..') &&
    PHOTO_PATH_REGEX.test(photoPath)
  );
}

export function isAllowedSupabaseUrl(rawUrl: string | undefined): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  const isLocalDevHttp =
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
  if (parsed.protocol !== 'https:' && !isLocalDevHttp) {
    return null;
  }
  return parsed.origin + parsed.pathname.replace(/\/+$/, '');
}

interface JwkKey {
  kid?: string;
  alg?: string;
  kty: string;
  [key: string]: unknown;
}

let cachedJwks: { url: string; fetchedAt: number; keys: JwkKey[] } | null = null;

async function fetchJwksKeys(jwksUrl: string): Promise<JwkKey[]> {
  if (
    cachedJwks &&
    cachedJwks.url === jwksUrl &&
    Date.now() - cachedJwks.fetchedAt < JWKS_CACHE_TTL_MS
  ) {
    return cachedJwks.keys;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), JWKS_TIMEOUT_MS);
  try {
    const res = await fetch(jwksUrl, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`JWKS fetch failed with status ${res.status}`);
    }
    const json = (await res.json()) as { keys?: unknown };
    const keys = Array.isArray(json.keys) ? (json.keys as JwkKey[]) : [];
    cachedJwks = { url: jwksUrl, fetchedAt: Date.now(), keys };
    return keys;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Helper for verifying Supabase Auth user JWTs against SUPABASE_JWKS_URL.
 * NOTE: Not currently wired into login routes — the application actively uses
 * its custom salted-scrypt + HMAC-SHA256 role-based auth system unless approved
 * to migrate to Supabase Auth.
 */
export async function verifySupabaseJwt(token: string): Promise<SupabaseJwtPayload | null> {
  const jwksUrl = isAllowedSupabaseUrl(process.env.SUPABASE_JWKS_URL);
  if (!jwksUrl || typeof token !== 'string') return null;

  const segments = token.split('.');
  if (segments.length !== 3) return null;
  const [headerB64, payloadB64, signatureB64] = segments;
  if (!headerB64 || !payloadB64 || !signatureB64) return null;

  let header: { alg?: string; kid?: string };
  let payload: SupabaseJwtPayload;
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as SupabaseJwtPayload;
  } catch {
    return null;
  }

  if (typeof payload.sub !== 'string' || !payload.sub) return null;
  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) return null;

  const expectedBase = isAllowedSupabaseUrl(process.env.SUPABASE_URL);
  if (expectedBase && payload.iss !== `${expectedBase}/auth/v1`) {
    return null;
  }

  if (header.alg !== 'RS256' && header.alg !== 'ES256') {
    return null;
  }

  let keys: JwkKey[];
  try {
    keys = await fetchJwksKeys(jwksUrl);
  } catch {
    return null;
  }

  const matchingKey = keys.find((k) => {
    if (header.kid) return k.kid === header.kid;
    return !k.alg || k.alg === header.alg;
  });
  if (!matchingKey) return null;

  try {
    const publicKey = crypto.createPublicKey({
      key: matchingKey as unknown as crypto.JsonWebKey,
      format: 'jwk',
    });
    const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
    const signature = Buffer.from(signatureB64, 'base64url');
    const ok =
      header.alg === 'RS256'
        ? crypto.verify('RSA-SHA256', signingInput, publicKey, signature)
        : crypto.verify(
            'sha256',
            signingInput,
            { key: publicKey, dsaEncoding: 'ieee-p1363' },
            signature,
          );
    return ok ? payload : null;
  } catch {
    return null;
  }
}

export function toTimestampMs(isoDate: string): number {
  const ms = new Date(isoDate).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

const DEFAULT_WISH_SEED: StoredWish[] = [
  {
    id: 'wish-initial-2',
    senderName: 'Abdullo',
    category: 'Qarindosh',
    message:
      'Sevinch opa, sizga uzoq umr, mustahkam sog‘lik, ilm-u amalda yutuqlar va ikki dunyo saodatini tilaymiz. Tug‘ilgan kuningiz muborak bo‘lsin!',
    createdAt: '2026-12-07T09:15:00.000Z',
    displayDate: '25 December',
  },
];

const DEFAULT_GIFT_SEED: StoredGift[] = [
  {
    id: 'gift-initial-2',
    senderName: 'Abdullo',
    category: 'Qarindosh',
    giftKey: 'duas_keepsake',
    note: 'Siz uchun cheksiz duolar va ezgu tilaklar to‘plami.',
    createdAt: '2026-12-07T09:20:00.000Z',
    displayDate: '25 December',
  },
];

interface DataPaths {
  dataDir: string;
  wishesFile: string;
  giftsFile: string;
}

export function resolveDataPaths(rootDir: string = DEFAULT_ROOT_DIR): DataPaths {
  const resolvedRoot = path.resolve(rootDir);
  const dataDir = path.resolve(resolvedRoot, 'data');
  const wishesFile = path.resolve(dataDir, 'wishes.json');
  const giftsFile = path.resolve(dataDir, 'gifts.json');

  if (!wishesFile.startsWith(dataDir + path.sep) || !giftsFile.startsWith(dataDir + path.sep)) {
    throw new Error('Invalid data storage path configuration');
  }

  return { dataDir, wishesFile, giftsFile };
}

export function ensureDataFiles(paths: DataPaths = resolveDataPaths()): void {
  if (!fs.existsSync(paths.dataDir)) {
    fs.mkdirSync(paths.dataDir, { recursive: true });
  }
  if (!fs.existsSync(paths.wishesFile)) {
    fs.writeFileSync(paths.wishesFile, JSON.stringify(DEFAULT_WISH_SEED, null, 2), 'utf8');
  }
  if (!fs.existsSync(paths.giftsFile)) {
    fs.writeFileSync(paths.giftsFile, JSON.stringify(DEFAULT_GIFT_SEED, null, 2), 'utf8');
  }
}

function readLocalJsonArray<T>(filePath: string, fallback: T[]): T[] {
  try {
    if (!fs.existsSync(filePath)) {
      return fallback.slice();
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback.slice();
  } catch {
    return fallback.slice();
  }
}

function writeJsonAtomic<T>(
  paths: DataPaths,
  filePath: string,
  prefix: string,
  items: T[],
): void {
  ensureDataFiles(paths);
  const tempFile = path.resolve(
    paths.dataDir,
    `${prefix}.${process.pid}.${Date.now()}.${crypto.randomUUID()}.tmp.json`,
  );
  if (!tempFile.startsWith(paths.dataDir + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  try {
    fs.writeFileSync(tempFile, JSON.stringify(items, null, 2), 'utf8');
    fs.renameSync(tempFile, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }
    } catch {
      // Ignore cleanup failure
    }
    throw err;
  }
}

let cachedServerClient: { cacheKey: string; client: SupabaseClient } | null = null;

export function getSupabaseServerClient(): SupabaseClient | null {
  const baseUrl = isAllowedSupabaseUrl(process.env.SUPABASE_URL);
  const secretKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!baseUrl || !secretKey) {
    return null;
  }

  const cacheKey = `${baseUrl}::${crypto.createHash('sha256').update(secretKey).digest('hex').slice(0, 12)}`;
  if (cachedServerClient && cachedServerClient.cacheKey === cacheKey) {
    return cachedServerClient.client;
  }

  const client = createClient(baseUrl, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  cachedServerClient = { cacheKey, client };
  return client;
}

export function getActiveStorageBackend(): StorageBackend {
  if (getSupabaseServerClient()) {
    return 'supabase';
  }
  if (isProductionRuntime()) {
    return 'unconfigured';
  }
  return 'local-json';
}

export function getHealthStatus(): BackendResult<Record<string, unknown>> {
  const sessionSecretConfigured = isSessionSecretConfigured();
  const authStatus = getAuthConfigStatus();
  const supabaseConfigured = Boolean(getSupabaseServerClient());
  const storage = getActiveStorageBackend();
  const prod = isProductionRuntime();
  const ready = prod ? sessionSecretConfigured && authStatus.configured && supabaseConfigured : true;

  return {
    status: ready ? 200 : 503,
    body: {
      ok: ready,
      status: ready ? 'ready' : 'misconfigured',
      storage,
      authMode: 'custom-scrypt-hmac',
      sessionSecretConfigured,
      authConfigured: authStatus.configured,
      configuredRoles: authStatus.roles,
      supabaseConfigured,
      realtime: {
        channel: CELEBRATION_BROADCAST_CHANNEL,
        event: CELEBRATION_BROADCAST_EVENT,
      },
    },
  };
}

async function emitRealtimeBroadcastPing(
  client: SupabaseClient,
  kind: 'wish' | 'gift',
): Promise<void> {
  try {
    const channel = client.channel(CELEBRATION_BROADCAST_CHANNEL);
    await channel.httpSend(CELEBRATION_BROADCAST_EVENT, { kind });
  } catch {
    // Non-fatal: dashboard also refreshes via SSE / periodic polling
  }
}

interface SupabaseWishRow {
  id: string;
  sender_name: string;
  category: string;
  message: string;
  photo_path?: string | null;
  created_at: string;
  display_date: string;
}

interface SupabaseGiftRow {
  id: string;
  sender_name: string;
  category: string;
  gift_key: string;
  note: string;
  photo_path?: string | null;
  created_at: string;
  display_date: string;
}

function mapSupabaseWish(row: SupabaseWishRow): StoredWish {
  return {
    id: String(row.id),
    senderName: String(row.sender_name ?? ''),
    category: row.category === 'Qarindosh' ? 'Qarindosh' : 'Dugona',
    message: String(row.message ?? ''),
    photoPath: isValidPhotoPath(row.photo_path) ? row.photo_path : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    displayDate: String(row.display_date ?? '25 December'),
  };
}

function mapSupabaseGift(row: SupabaseGiftRow): StoredGift {
  const rawKey = String(row.gift_key ?? 'rose_bouquet') as GiftKey;
  return {
    id: String(row.id),
    senderName: String(row.sender_name ?? ''),
    category: row.category === 'Qarindosh' ? 'Qarindosh' : 'Dugona',
    giftKey: VALID_GIFT_KEYS.has(rawKey) ? rawKey : 'rose_bouquet',
    note: String(row.note ?? ''),
    photoPath: isValidPhotoPath(row.photo_path) ? row.photo_path : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    displayDate: String(row.display_date ?? '25 December'),
  };
}

const SUPABASE_MISSING_MSG =
  'Serverda Supabase sozlanmagan: SUPABASE_URL va SUPABASE_SECRET_KEY qiymatlarini kiriting.';
const SESSION_SECRET_MISSING_MSG =
  'Serverda SESSION_SECRET sozlanmagan (kamida 16 belgidan iborat tasodifiy kalit kiriting).';
const AUTH_NOT_CONFIGURED_MSG =
  'Serverda kirish parol xeshlari sozlanmagan (AUTH_OWNER_PASSWORD_HASH, AUTH_FRIEND_PASSWORD_HASH, AUTH_RELATIVE_PASSWORD_HASH).';

export async function listAllWishes(
  rootDir: string = DEFAULT_ROOT_DIR,
): Promise<StoredWish[]> {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('wishes')
      .select('id,sender_name,category,message,photo_path,created_at,display_date')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      throw new Error(`Supabase wishes query failed: ${error.message}`);
    }
    return ((data ?? []) as SupabaseWishRow[]).map(mapSupabaseWish);
  }

  if (isProductionRuntime()) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  const paths = resolveDataPaths(rootDir);
  ensureDataFiles(paths);
  return readLocalJsonArray<StoredWish>(paths.wishesFile, DEFAULT_WISH_SEED).sort(
    (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt),
  );
}

export async function createStoredWish(
  wish: StoredWish,
  rootDir: string = DEFAULT_ROOT_DIR,
): Promise<StoredWish> {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const insertPayload: Record<string, unknown> = {
      id: wish.id,
      sender_name: wish.senderName,
      category: wish.category,
      message: wish.message,
      created_at: wish.createdAt,
      display_date: wish.displayDate,
    };
    if (wish.photoPath && isValidPhotoPath(wish.photoPath)) {
      insertPayload.photo_path = wish.photoPath;
    }

    const { data, error } = await supabase
      .from('wishes')
      .insert(insertPayload)
      .select('id,sender_name,category,message,photo_path,created_at,display_date')
      .single();

    if (error) {
      throw new Error(`Supabase wish insert failed: ${error.message}`);
    }
    await emitRealtimeBroadcastPing(supabase, 'wish');
    return data ? mapSupabaseWish(data as SupabaseWishRow) : wish;
  }

  if (isProductionRuntime()) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  const paths = resolveDataPaths(rootDir);
  const existing = readLocalJsonArray<StoredWish>(paths.wishesFile, DEFAULT_WISH_SEED);
  existing.unshift(wish);
  writeJsonAtomic(paths, paths.wishesFile, 'wishes', existing);
  return wish;
}

export async function listAllGifts(
  rootDir: string = DEFAULT_ROOT_DIR,
): Promise<StoredGift[]> {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('gifts')
      .select('id,sender_name,category,gift_key,note,photo_path,created_at,display_date')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      throw new Error(`Supabase gifts query failed: ${error.message}`);
    }
    return ((data ?? []) as SupabaseGiftRow[]).map(mapSupabaseGift);
  }

  if (isProductionRuntime()) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  const paths = resolveDataPaths(rootDir);
  ensureDataFiles(paths);
  return readLocalJsonArray<StoredGift>(paths.giftsFile, DEFAULT_GIFT_SEED).sort(
    (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt),
  );
}

export async function createStoredGift(
  gift: StoredGift,
  rootDir: string = DEFAULT_ROOT_DIR,
): Promise<StoredGift> {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const insertPayload: Record<string, unknown> = {
      id: gift.id,
      sender_name: gift.senderName,
      category: gift.category,
      gift_key: gift.giftKey,
      note: gift.note,
      created_at: gift.createdAt,
      display_date: gift.displayDate,
    };
    if (gift.photoPath && isValidPhotoPath(gift.photoPath)) {
      insertPayload.photo_path = gift.photoPath;
    }

    const { data, error } = await supabase
      .from('gifts')
      .insert(insertPayload)
      .select('id,sender_name,category,gift_key,note,photo_path,created_at,display_date')
      .single();

    if (error) {
      throw new Error(`Supabase gift insert failed: ${error.message}`);
    }
    await emitRealtimeBroadcastPing(supabase, 'gift');
    return data ? mapSupabaseGift(data as SupabaseGiftRow) : gift;
  }

  if (isProductionRuntime()) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  const paths = resolveDataPaths(rootDir);
  const existing = readLocalJsonArray<StoredGift>(paths.giftsFile, DEFAULT_GIFT_SEED);
  existing.unshift(gift);
  writeJsonAtomic(paths, paths.giftsFile, 'gifts', existing);
  return gift;
}

export function handleLoginRequest(
  body: unknown,
  clientIp = 'unknown',
): BackendResult<Record<string, unknown>> {
  if (isProductionRuntime() && !isSessionSecretConfigured()) {
    return { status: 503, body: { error: SESSION_SECRET_MISSING_MSG } };
  }

  const now = Date.now();
  const recordBody =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : undefined;
  const usernamePreview =
    recordBody && typeof recordBody.username === 'string'
      ? recordBody.username.trim().toLowerCase()
      : '';

  const rateStatus = checkLoginRateLimit(clientIp, usernamePreview, now);
  if (rateStatus.limited) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rateStatus.retryAfterSec) },
      body: {
        error:
          'Juda ko‘p muvaffaqiyatsiz urinish. Iltimos, birozdan keyin qayta urinib ko‘ring.',
      },
    };
  }

  if (
    !recordBody ||
    typeof recordBody.username !== 'string' ||
    typeof recordBody.password !== 'string'
  ) {
    return {
      status: 400,
      body: { error: 'Login va parol matn ko‘rinishida kiritilishi shart.' },
    };
  }

  const username = recordBody.username.trim().toLowerCase();
  const password = recordBody.password.trim();
  const rawDisplayName =
    typeof recordBody.displayName === 'string' ? recordBody.displayName.trim() : '';

  if (!username || !password) {
    return { status: 400, body: { error: 'Login va parolni kiriting.' } };
  }

  const { store: credentialStore, status: authStatus } = loadCredentialStore();
  if (authStatus.duplicateUsername) {
    return {
      status: 503,
      body: { error: 'Serverda bir xil login bir nechta rolga biriktirilgan.' },
    };
  }
  if (!authStatus.configured && isProductionRuntime()) {
    return { status: 503, body: { error: AUTH_NOT_CONFIGURED_MSG } };
  }
  if (credentialStore.size === 0) {
    return { status: 503, body: { error: AUTH_NOT_CONFIGURED_MSG } };
  }

  const record = credentialStore.get(username);
  if (!record) {
    // Perform equivalent scrypt work to reduce username-enumeration timing signal.
    const dummyCandidate = Buffer.from(hashPassword(password, DUMMY_SALT), 'hex');
    if (dummyCandidate.length === DUMMY_HASH_BUF.length) {
      crypto.timingSafeEqual(dummyCandidate, DUMMY_HASH_BUF);
    }
    incrementRateEntry(`ip:${clientIp}`, now);
    incrementRateEntry(`pair:${clientIp}:${username}`, now);
    return { status: 401, body: { error: 'Login yoki parol noto‘g‘ri.' } };
  }

  const candidateHash = Buffer.from(hashPassword(password, record.salt), 'hex');
  const storedHash = Buffer.from(record.hashHex, 'hex');
  if (
    candidateHash.length !== storedHash.length ||
    !crypto.timingSafeEqual(candidateHash, storedHash)
  ) {
    incrementRateEntry(`ip:${clientIp}`, now);
    incrementRateEntry(`pair:${clientIp}:${username}`, now);
    return { status: 401, body: { error: 'Login yoki parol noto‘g‘ri.' } };
  }

  if ((record.role === 'friend' || record.role === 'relative') && !rawDisplayName) {
    return {
      status: 400,
      body: {
        error:
          record.role === 'relative'
            ? 'Iltimos, qarindoshning ismini kiriting.'
            : 'Iltimos, dugonaning ismini kiriting.',
      },
    };
  }

  if (rawDisplayName.length > 80) {
    return { status: 400, body: { error: 'Ism 80 belgidan oshmasligi kerak.' } };
  }

  // Successful login resets the per-user/IP failure bucket.
  loginFailureBuckets.delete(`pair:${clientIp}:${username}`);

  const displayName = record.role === 'owner' ? 'Sevinch opa' : rawDisplayName;
  let token: string;
  try {
    token = signToken({
      sub: record.username,
      role: record.role,
      displayName,
      iat: now,
      exp: now + TOKEN_TTL_MS,
    });
  } catch {
    return { status: 503, body: { error: SESSION_SECRET_MISSING_MSG } };
  }

  return {
    status: 200,
    body: {
      token,
      role: record.role,
      username: record.username,
      displayName,
    },
  };
}

export function handleMeRequest(
  authHeader: string | string[] | undefined,
): BackendResult<Record<string, unknown>> {
  if (isProductionRuntime() && !isSessionSecretConfigured()) {
    return { status: 503, body: { error: SESSION_SECRET_MISSING_MSG } };
  }
  const token = extractBearerTokenFromHeader(authHeader);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return { status: 401, body: { error: 'Sessiya muddati tugagan yoki tasdiqlanmagan.' } };
  }
  return {
    status: 200,
    body: {
      role: payload.role,
      username: payload.sub,
      displayName: payload.displayName,
    },
  };
}

export async function handleCreateWishRequest(
  authHeader: string | string[] | undefined,
  body: unknown,
  rootDir: string = DEFAULT_ROOT_DIR,
): Promise<{ result: BackendResult<Record<string, unknown>>; createdWish?: StoredWish }> {
  if (isProductionRuntime() && !isSessionSecretConfigured()) {
    return { result: { status: 503, body: { error: SESSION_SECRET_MISSING_MSG } } };
  }
  const token = extractBearerTokenFromHeader(authHeader);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return {
      result: { status: 401, body: { error: 'Tilak yuborish uchun tizimga kiring.' } },
    };
  }

  const recordBody =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : undefined;
  if (!recordBody || typeof recordBody.message !== 'string') {
    return { result: { status: 400, body: { error: 'Tilak matni noto‘g‘ri.' } } };
  }

  const rawName = typeof recordBody.senderName === 'string' ? recordBody.senderName.trim() : '';
  const senderName = rawName || payload.displayName;
  const message = recordBody.message.trim();

  if (senderName.length < 1 || senderName.length > 80) {
    return {
      result: { status: 400, body: { error: 'Ism 1 dan 80 belgigacha bo‘lishi kerak.' } },
    };
  }
  if (message.length < 1 || message.length > 1200) {
    return {
      result: {
        status: 400,
        body: { error: 'Tilak matni 1 dan 1200 belgigacha bo‘lishi kerak.' },
      },
    };
  }

  let photoPath: string | null = null;
  if (
    recordBody.photoPath !== undefined &&
    recordBody.photoPath !== null &&
    recordBody.photoPath !== ''
  ) {
    if (!isValidPhotoPath(recordBody.photoPath)) {
      return { result: { status: 400, body: { error: 'Rasm manzili noto‘g‘ri.' } } };
    }
    photoPath = recordBody.photoPath;
  }

  const category: WishCategory =
    payload.role === 'relative'
      ? 'Qarindosh'
      : payload.role === 'friend'
        ? 'Dugona'
        : recordBody.category === 'Qarindosh'
          ? 'Qarindosh'
          : 'Dugona';

  const newWish: StoredWish = {
    id: `wish-${crypto.randomUUID()}`,
    senderName,
    category,
    message,
    photoPath,
    createdAt: new Date().toISOString(),
    displayDate: '25 December',
  };

  try {
    const saved = await createStoredWish(newWish, rootDir);
    return { result: { status: 201, body: { wish: saved } }, createdWish: saved };
  } catch (err) {
    if (err instanceof Error && err.message === 'SUPABASE_NOT_CONFIGURED') {
      return { result: { status: 503, body: { error: SUPABASE_MISSING_MSG } } };
    }
    return {
      result: { status: 500, body: { error: 'Tilakni saqlashda xatolik yuz berdi.' } },
    };
  }
}

export async function handleListWishesRequest(
  authHeader: string | string[] | undefined,
  query: { category?: string; search?: string },
  rootDir: string = DEFAULT_ROOT_DIR,
): Promise<BackendResult<Record<string, unknown>>> {
  if (isProductionRuntime() && !isSessionSecretConfigured()) {
    return { status: 503, body: { error: SESSION_SECRET_MISSING_MSG } };
  }
  const token = extractBearerTokenFromHeader(authHeader);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return { status: 401, body: { error: 'Kirish talab etiladi.' } };
  }
  if (payload.role !== 'owner') {
    return {
      status: 403,
      body: { error: 'Ushbu bo‘lim faqat Sevinch opa uchun mo‘ljallangan.' },
    };
  }

  const categoryFilter = typeof query.category === 'string' ? query.category : 'all';
  const searchQuery =
    typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';

  try {
    const allWishes = await listAllWishes(rootDir);
    const filtered = allWishes.filter((wish) => {
      if (categoryFilter === 'Dugona' || categoryFilter === 'Qarindosh') {
        if (wish.category !== categoryFilter) return false;
      }
      if (searchQuery) {
        return (
          wish.senderName.toLowerCase().includes(searchQuery) ||
          wish.message.toLowerCase().includes(searchQuery)
        );
      }
      return true;
    });

    return {
      status: 200,
      body: {
        wishes: filtered,
        total: allWishes.length,
        storage: getActiveStorageBackend(),
      },
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'SUPABASE_NOT_CONFIGURED') {
      return { status: 503, body: { error: SUPABASE_MISSING_MSG } };
    }
    return { status: 500, body: { error: 'Tilaklarni o‘qishda xatolik yuz berdi.' } };
  }
}

export async function handleCreateGiftRequest(
  authHeader: string | string[] | undefined,
  body: unknown,
  rootDir: string = DEFAULT_ROOT_DIR,
): Promise<{ result: BackendResult<Record<string, unknown>>; createdGift?: StoredGift }> {
  if (isProductionRuntime() && !isSessionSecretConfigured()) {
    return { result: { status: 503, body: { error: SESSION_SECRET_MISSING_MSG } } };
  }
  const token = extractBearerTokenFromHeader(authHeader);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return {
      result: { status: 401, body: { error: 'Sovg‘a yuborish uchun tizimga kiring.' } },
    };
  }

  const recordBody =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : undefined;
  if (
    !recordBody ||
    typeof recordBody.giftKey !== 'string' ||
    typeof recordBody.note !== 'string'
  ) {
    return {
      result: { status: 400, body: { error: 'Sovg‘a ma’lumotlari noto‘g‘ri.' } },
    };
  }

  const giftKey = recordBody.giftKey as GiftKey;
  if (!VALID_GIFT_KEYS.has(giftKey)) {
    return {
      result: { status: 400, body: { error: 'Noto‘g‘ri sovg‘a turi tanlandi.' } },
    };
  }

  const rawName = typeof recordBody.senderName === 'string' ? recordBody.senderName.trim() : '';
  const senderName = rawName || payload.displayName;
  const note = recordBody.note.trim();

  if (senderName.length < 1 || senderName.length > 80) {
    return {
      result: { status: 400, body: { error: 'Ism 1 dan 80 belgigacha bo‘lishi kerak.' } },
    };
  }
  if (note.length < 1 || note.length > 400) {
    return {
      result: {
        status: 400,
        body: { error: 'Sovg‘a izohi 1 dan 400 belgigacha bo‘lishi kerak.' },
      },
    };
  }

  let photoPath: string | null = null;
  if (
    recordBody.photoPath !== undefined &&
    recordBody.photoPath !== null &&
    recordBody.photoPath !== ''
  ) {
    if (!isValidPhotoPath(recordBody.photoPath)) {
      return { result: { status: 400, body: { error: 'Rasm manzili noto‘g‘ri.' } } };
    }
    photoPath = recordBody.photoPath;
  }

  const category: WishCategory =
    payload.role === 'relative'
      ? 'Qarindosh'
      : payload.role === 'friend'
        ? 'Dugona'
        : recordBody.category === 'Qarindosh'
          ? 'Qarindosh'
          : 'Dugona';

  const newGift: StoredGift = {
    id: `gift-${crypto.randomUUID()}`,
    senderName,
    category,
    giftKey,
    note,
    photoPath,
    createdAt: new Date().toISOString(),
    displayDate: '25 December',
  };

  try {
    const saved = await createStoredGift(newGift, rootDir);
    return { result: { status: 201, body: { gift: saved } }, createdGift: saved };
  } catch (err) {
    if (err instanceof Error && err.message === 'SUPABASE_NOT_CONFIGURED') {
      return { result: { status: 503, body: { error: SUPABASE_MISSING_MSG } } };
    }
    return {
      result: { status: 500, body: { error: 'Sovg‘ani saqlashda xatolik yuz berdi.' } },
    };
  }
}

export async function handleListGiftsRequest(
  authHeader: string | string[] | undefined,
  query: { category?: string; search?: string },
  rootDir: string = DEFAULT_ROOT_DIR,
): Promise<BackendResult<Record<string, unknown>>> {
  if (isProductionRuntime() && !isSessionSecretConfigured()) {
    return { status: 503, body: { error: SESSION_SECRET_MISSING_MSG } };
  }
  const token = extractBearerTokenFromHeader(authHeader);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return { status: 401, body: { error: 'Kirish talab etiladi.' } };
  }
  if (payload.role !== 'owner') {
    return {
      status: 403,
      body: { error: 'Ushbu bo‘lim faqat Sevinch opa uchun mo‘ljallangan.' },
    };
  }

  const categoryFilter = typeof query.category === 'string' ? query.category : 'all';
  const searchQuery =
    typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';

  try {
    const allGifts = await listAllGifts(rootDir);
    const filtered = allGifts.filter((gift) => {
      if (categoryFilter === 'Dugona' || categoryFilter === 'Qarindosh') {
        if (gift.category !== categoryFilter) return false;
      }
      if (searchQuery) {
        return (
          gift.senderName.toLowerCase().includes(searchQuery) ||
          gift.note.toLowerCase().includes(searchQuery)
        );
      }
      return true;
    });

    return {
      status: 200,
      body: {
        gifts: filtered,
        total: allGifts.length,
        storage: getActiveStorageBackend(),
      },
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'SUPABASE_NOT_CONFIGURED') {
      return { status: 503, body: { error: SUPABASE_MISSING_MSG } };
    }
    return { status: 500, body: { error: 'Sovg‘alarni o‘qishda xatolik yuz berdi.' } };
  }
}

export async function handleCreateSignedUploadRequest(
  authHeader: string | string[] | undefined,
  body: unknown,
): Promise<BackendResult<Record<string, unknown>>> {
  if (isProductionRuntime() && !isSessionSecretConfigured()) {
    return { status: 503, body: { error: SESSION_SECRET_MISSING_MSG } };
  }
  const token = extractBearerTokenFromHeader(authHeader);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return { status: 401, body: { error: 'Rasm yuklash uchun tizimga kiring.' } };
  }

  const recordBody =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : undefined;
  const contentType =
    typeof recordBody?.contentType === 'string' ? recordBody.contentType.trim().toLowerCase() : '';
  const folder = recordBody?.folder === 'gifts' ? 'gifts' : 'wishes';

  const ext = ALLOWED_IMAGE_MIME_TO_EXT[contentType];
  if (!ext) {
    return {
      status: 400,
      body: { error: 'Faqat JPEG, PNG yoki WebP rasmlar qabul qilinadi.' },
    };
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return {
      status: 503,
      body: { error: SUPABASE_MISSING_MSG },
    };
  }

  const objectPath = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await supabase.storage
    .from(WISH_PHOTOS_BUCKET)
    .createSignedUploadUrl(objectPath);

  if (error || !data) {
    return { status: 500, body: { error: 'Rasm yuklash havolasini yaratib bo‘lmadi.' } };
  }

  return {
    status: 201,
    body: {
      bucket: WISH_PHOTOS_BUCKET,
      photoPath: objectPath,
      signedUrl: data.signedUrl,
    },
  };
}

export async function handleGetSignedPhotoUrlRequest(
  authHeader: string | string[] | undefined,
  photoPath: string | undefined,
): Promise<BackendResult<Record<string, unknown>>> {
  if (isProductionRuntime() && !isSessionSecretConfigured()) {
    return { status: 503, body: { error: SESSION_SECRET_MISSING_MSG } };
  }
  const token = extractBearerTokenFromHeader(authHeader);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return { status: 401, body: { error: 'Kirish talab etiladi.' } };
  }
  if (payload.role !== 'owner') {
    return { status: 403, body: { error: 'Ushbu bo‘lim faqat Sevinch opa uchun mo‘ljallangan.' } };
  }
  if (!isValidPhotoPath(photoPath)) {
    return { status: 400, body: { error: 'Rasm manzili noto‘g‘ri.' } };
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { status: 503, body: { error: SUPABASE_MISSING_MSG } };
  }

  const { data, error } = await supabase.storage
    .from(WISH_PHOTOS_BUCKET)
    .createSignedUrl(photoPath, 60);

  if (error || !data) {
    return { status: 404, body: { error: 'Rasm topilmadi.' } };
  }

  return {
    status: 200,
    body: {
      signedUrl: data.signedUrl,
      expiresIn: 60,
    },
  };
}
