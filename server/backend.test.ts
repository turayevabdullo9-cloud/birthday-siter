import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  createScryptPasswordHash,
  extractBearerTokenFromHeader,
  extractClientIp,
  getActiveStorageBackend,
  getAuthConfigStatus,
  getHealthStatus,
  handleCreateGiftRequest,
  handleCreateSignedUploadRequest,
  handleCreateWishRequest,
  handleGetSignedPhotoUrlRequest,
  handleListGiftsRequest,
  handleListWishesRequest,
  handleLoginRequest,
  handleMeRequest,
  isAllowedSupabaseUrl,
  isValidPhotoPath,
  parseScryptPasswordHash,
  resetLoginRateLimiter,
  verifySupabaseJwt,
  verifyToken,
} from './backend.ts';

function makeTempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'sevinch-backend-test-'));
}

function generateTestPassword(): string {
  return `pw-${crypto.randomBytes(12).toString('hex')}`;
}

function withEnvAuth(
  fn: (creds: {
    friendUser: string;
    friendPass: string;
    relativeUser: string;
    relativePass: string;
    ownerUser: string;
    ownerPass: string;
  }) => void | Promise<void>,
): Promise<void> {
  const keys = [
    'AUTH_FRIEND_USERNAME',
    'AUTH_FRIEND_PASSWORD_HASH',
    'AUTH_RELATIVE_USERNAME',
    'AUTH_RELATIVE_PASSWORD_HASH',
    'AUTH_OWNER_USERNAME',
    'AUTH_OWNER_PASSWORD_HASH',
  ] as const;

  const saved: Record<string, string | undefined> = {};
  for (const k of keys) {
    saved[k] = process.env[k];
  }

  const creds = {
    friendUser: 'dugona',
    friendPass: generateTestPassword(),
    relativeUser: 'qarindosh',
    relativePass: generateTestPassword(),
    ownerUser: 'owner',
    ownerPass: generateTestPassword(),
  };

  process.env.AUTH_FRIEND_USERNAME = creds.friendUser;
  process.env.AUTH_FRIEND_PASSWORD_HASH = createScryptPasswordHash(creds.friendPass);
  process.env.AUTH_RELATIVE_USERNAME = creds.relativeUser;
  process.env.AUTH_RELATIVE_PASSWORD_HASH = createScryptPasswordHash(creds.relativePass);
  process.env.AUTH_OWNER_USERNAME = creds.ownerUser;
  process.env.AUTH_OWNER_PASSWORD_HASH = createScryptPasswordHash(creds.ownerPass);

  return Promise.resolve(fn(creds)).finally(() => {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });
}

test('parseScryptPasswordHash validates format and rejects weak/malformed hashes', () => {
  const validHash = createScryptPasswordHash(generateTestPassword());
  assert.ok(parseScryptPasswordHash(validHash));
  assert.equal(parseScryptPasswordHash(''), null);
  assert.equal(parseScryptPasswordHash('plaintext-password'), null);
  assert.equal(parseScryptPasswordHash('scrypt:short:abcd'), null);
  assert.equal(parseScryptPasswordHash(`sha256:${'a'.repeat(32)}:${'b'.repeat(128)}`), null);
});

test('login works for friend, relative, and owner via env hashes and rejects unconfigured defaults', async () => {
  resetLoginRateLimiter();

  // Without configured env hashes, login refuses with 503 (no hardcoded default passwords)
  const prevFriend = process.env.AUTH_FRIEND_PASSWORD_HASH;
  const prevRel = process.env.AUTH_RELATIVE_PASSWORD_HASH;
  const prevOwner = process.env.AUTH_OWNER_PASSWORD_HASH;
  delete process.env.AUTH_FRIEND_PASSWORD_HASH;
  delete process.env.AUTH_RELATIVE_PASSWORD_HASH;
  delete process.env.AUTH_OWNER_PASSWORD_HASH;

  try {
    assert.equal(getAuthConfigStatus().configured, false);
    assert.equal(
      handleLoginRequest({ username: 'owner', password: 'owner' + '1234' }).status,
      503,
    );
  } finally {
    if (prevFriend !== undefined) process.env.AUTH_FRIEND_PASSWORD_HASH = prevFriend;
    if (prevRel !== undefined) process.env.AUTH_RELATIVE_PASSWORD_HASH = prevRel;
    if (prevOwner !== undefined) process.env.AUTH_OWNER_PASSWORD_HASH = prevOwner;
  }

  await withEnvAuth((creds) => {
    resetLoginRateLimiter();

    const friendRes = handleLoginRequest({
      username: creds.friendUser,
      password: creds.friendPass,
      displayName: 'Madina',
    });
    assert.equal(friendRes.status, 200);
    assert.equal(friendRes.body.role, 'friend');
    assert.equal(friendRes.body.displayName, 'Madina');
    assert.equal(typeof friendRes.body.token, 'string');

    const relRes = handleLoginRequest({
      username: creds.relativeUser,
      password: creds.relativePass,
      displayName: 'Abdulaziz',
    });
    assert.equal(relRes.status, 200);
    assert.equal(relRes.body.role, 'relative');

    const ownerRes = handleLoginRequest({
      username: creds.ownerUser,
      password: creds.ownerPass,
    });
    assert.equal(ownerRes.status, 200);
    assert.equal(ownerRes.body.role, 'owner');
    assert.equal(ownerRes.body.displayName, 'Sevinch opa');

    // Legacy publicly known defaults must never work
    assert.equal(
      handleLoginRequest({ username: 'owner', password: 'owner' + '1234' }).status,
      401,
    );
    assert.equal(
      handleLoginRequest({
        username: 'dugona',
        password: 'dugona' + '1234',
        displayName: 'Madina',
      }).status,
      401,
    );
    assert.equal(
      handleLoginRequest({
        username: 'qarindosh',
        password: 'qarindosh' + '1234',
        displayName: 'Abdulaziz',
      }).status,
      401,
    );

    const missingName = handleLoginRequest({
      username: creds.friendUser,
      password: creds.friendPass,
    });
    assert.equal(missingName.status, 400);
  });
});

test('custom usernames work and duplicate usernames fail closed with 503', async () => {
  await withEnvAuth((creds) => {
    resetLoginRateLimiter();
    process.env.AUTH_OWNER_USERNAME = 'sevinch.admin';
    const ok = handleLoginRequest({
      username: 'sevinch.admin',
      password: creds.ownerPass,
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.role, 'owner');

    // Default 'owner' username is rejected when customized
    const oldName = handleLoginRequest({
      username: 'owner',
      password: creds.ownerPass,
    });
    assert.equal(oldName.status, 401);

    // Duplicate username across roles fails closed with 503
    process.env.AUTH_FRIEND_USERNAME = 'sevinch.admin';
    assert.equal(getAuthConfigStatus().duplicateUsername, true);
    assert.equal(
      handleLoginRequest({ username: 'sevinch.admin', password: creds.ownerPass }).status,
      503,
    );
  });
});

test('login rate limiter blocks repeated brute-force attempts with 429 and Retry-After', async () => {
  await withEnvAuth((creds) => {
    resetLoginRateLimiter();
    const ip = '203.0.113.42';

    for (let i = 0; i < 8; i += 1) {
      const attempt = handleLoginRequest(
        { username: creds.ownerUser, password: `wrong-${i}` },
        ip,
      );
      assert.equal(attempt.status, 401);
    }

    const blocked = handleLoginRequest(
      { username: creds.ownerUser, password: creds.ownerPass },
      ip,
    );
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers?.['Retry-After']);

    // Different IP is not blocked by another IP's failures
    const otherIp = handleLoginRequest(
      { username: creds.ownerUser, password: creds.ownerPass },
      '198.51.100.7',
    );
    assert.equal(otherIp.status, 200);

    assert.equal(
      extractClientIp({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }, '127.0.0.1'),
      '203.0.113.9',
    );
  });
});

test('bearer token extraction, me check, and tampering rejection', async () => {
  await withEnvAuth((creds) => {
    resetLoginRateLimiter();
    const login = handleLoginRequest({ username: creds.ownerUser, password: creds.ownerPass });
    const token = String(login.body.token);

    assert.equal(extractBearerTokenFromHeader(`Bearer ${token}`), token);
    assert.equal(extractBearerTokenFromHeader('Basic abc'), null);

    const meOk = handleMeRequest(`Bearer ${token}`);
    assert.equal(meOk.status, 200);
    assert.equal(meOk.body.role, 'owner');

    const tampered = `${token.slice(0, -2)}xx`;
    assert.equal(verifyToken(tampered), null);
    assert.equal(handleMeRequest(`Bearer ${tampered}`).status, 401);
  });
});

test('wishes and gifts enforce owner-only reads and persist in isolated local dev store', async () => {
  await withEnvAuth(async (creds) => {
    resetLoginRateLimiter();
    const tmpDir = makeTempDir();
    try {
      const friendToken = String(
        handleLoginRequest({
          username: creds.friendUser,
          password: creds.friendPass,
          displayName: 'Malika',
        }).body.token,
      );
      const ownerToken = String(
        handleLoginRequest({ username: creds.ownerUser, password: creds.ownerPass }).body.token,
      );

      assert.equal((await handleListWishesRequest(undefined, {}, tmpDir)).status, 401);
      assert.equal((await handleListWishesRequest(`Bearer ${friendToken}`, {}, tmpDir)).status, 403);
      assert.equal((await handleListGiftsRequest(`Bearer ${friendToken}`, {}, tmpDir)).status, 403);

      const wishCreate = await handleCreateWishRequest(
        `Bearer ${friendToken}`,
        { senderName: 'Malika', message: 'Tug‘ilgan kuningiz muborak, Sevinch opa!' },
        tmpDir,
      );
      assert.equal(wishCreate.result.status, 201);
      assert.equal(wishCreate.createdWish?.category, 'Dugona');

      const giftCreate = await handleCreateGiftRequest(
        `Bearer ${friendToken}`,
        { senderName: 'Malika', giftKey: 'rose_bouquet', note: 'Sizga eng nafis atirgullar!' },
        tmpDir,
      );
      assert.equal(giftCreate.result.status, 201);
      assert.equal(giftCreate.createdGift?.giftKey, 'rose_bouquet');

      const badGift = await handleCreateGiftRequest(
        `Bearer ${friendToken}`,
        { senderName: 'Malika', giftKey: 'invalid_key', note: 'Test' },
        tmpDir,
      );
      assert.equal(badGift.result.status, 400);

      const wishesList = await handleListWishesRequest(`Bearer ${ownerToken}`, {}, tmpDir);
      assert.equal(wishesList.status, 200);
      assert.equal((wishesList.body.wishes as unknown[]).length, 2);

      const giftsList = await handleListGiftsRequest(`Bearer ${ownerToken}`, {}, tmpDir);
      assert.equal(giftsList.status, 200);
      assert.equal((giftsList.body.gifts as unknown[]).length, 2);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

test('production requires SESSION_SECRET, all role hashes, and refuses silent fallback storage', async () => {
  await withEnvAuth(async (creds) => {
    resetLoginRateLimiter();
    const prevVercel = process.env.VERCEL;
    const prevNodeEnv = process.env.NODE_ENV;
    const prevSession = process.env.SESSION_SECRET;
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const prevSecret = process.env.SUPABASE_SECRET_KEY;
    const tmpDir = makeTempDir();

    try {
      process.env.VERCEL = '1';
      process.env.NODE_ENV = 'production';
      delete process.env.SESSION_SECRET;
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      delete process.env.SUPABASE_SECRET_KEY;

      // Missing SESSION_SECRET in production returns 503 everywhere (no ephemeral secret)
      const healthNoSecret = getHealthStatus();
      assert.equal(healthNoSecret.status, 503);
      assert.equal(healthNoSecret.body.sessionSecretConfigured, false);
      assert.equal(healthNoSecret.body.authConfigured, true);
      assert.equal(healthNoSecret.body.supabaseConfigured, false);

      assert.equal(
        handleLoginRequest({ username: creds.ownerUser, password: creds.ownerPass }).status,
        503,
      );

      // Missing even one role hash in production fails health & login with 503
      process.env.SESSION_SECRET = 'test-production-secret-at-least-32-chars-long';
      const savedOwnerHash = process.env.AUTH_OWNER_PASSWORD_HASH;
      delete process.env.AUTH_OWNER_PASSWORD_HASH;
      const healthNoOwner = getHealthStatus();
      assert.equal(healthNoOwner.status, 503);
      assert.equal(healthNoOwner.body.authConfigured, false);
      assert.equal(
        handleLoginRequest({ username: creds.ownerUser, password: creds.ownerPass }).status,
        503,
      );
      process.env.AUTH_OWNER_PASSWORD_HASH = savedOwnerHash;

      // With SESSION_SECRET + auth hashes configured but missing Supabase, storage is 'unconfigured'
      // and both reads AND writes return 503 (no silent fallback to seed/local files).
      assert.equal(getActiveStorageBackend(), 'unconfigured');

      const healthNoDb = getHealthStatus();
      assert.equal(healthNoDb.status, 503);
      assert.equal(healthNoDb.body.sessionSecretConfigured, true);
      assert.equal(healthNoDb.body.authConfigured, true);
      assert.equal(healthNoDb.body.supabaseConfigured, false);

      const ownerToken = String(
        handleLoginRequest({ username: creds.ownerUser, password: creds.ownerPass }).body.token,
      );
      assert.equal((await handleListWishesRequest(`Bearer ${ownerToken}`, {}, tmpDir)).status, 503);
      assert.equal((await handleListGiftsRequest(`Bearer ${ownerToken}`, {}, tmpDir)).status, 503);
      assert.equal(
        (
          await handleCreateWishRequest(
            `Bearer ${ownerToken}`,
            { senderName: 'Test', message: 'Hello' },
            tmpDir,
          )
        ).result.status,
        503,
      );
      assert.equal(
        (
          await handleCreateGiftRequest(
            `Bearer ${ownerToken}`,
            { senderName: 'Test', giftKey: 'rose_bouquet', note: 'Hi' },
            tmpDir,
          )
        ).result.status,
        503,
      );
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
      if (prevSession === undefined) delete process.env.SESSION_SECRET;
      else process.env.SESSION_SECRET = prevSession;
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
      if (prevSecret === undefined) delete process.env.SUPABASE_SECRET_KEY;
      else process.env.SUPABASE_SECRET_KEY = prevSecret;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

test('Supabase URL and Storage photo path validation block unsafe inputs', () => {
  assert.equal(
    isAllowedSupabaseUrl('https://cyopoeezcvqjfnednmzp.supabase.co/'),
    'https://cyopoeezcvqjfnednmzp.supabase.co',
  );
  assert.equal(isAllowedSupabaseUrl('http://localhost:54321'), 'http://localhost:54321');
  assert.equal(isAllowedSupabaseUrl('http://evil.example.com'), null);
  assert.equal(isAllowedSupabaseUrl('javascript:alert(1)'), null);

  assert.equal(isValidPhotoPath('wishes/12345678-abcd.jpg'), true);
  assert.equal(isValidPhotoPath('gifts/abcdefgh_1234.webp'), true);
  assert.equal(isValidPhotoPath('../secrets/file.jpg'), false);
  assert.equal(isValidPhotoPath('wishes/../../etc/passwd.jpg'), false);
  assert.equal(isValidPhotoPath('wishes/script.svg'), false);
});

test('Storage signed URL endpoints enforce auth, owner role, and MIME allowlist', async () => {
  await withEnvAuth(async (creds) => {
    resetLoginRateLimiter();
    const friendToken = String(
      handleLoginRequest({
        username: creds.friendUser,
        password: creds.friendPass,
        displayName: 'Madina',
      }).body.token,
    );
    const ownerToken = String(
      handleLoginRequest({ username: creds.ownerUser, password: creds.ownerPass }).body.token,
    );

    assert.equal(
      (await handleCreateSignedUploadRequest(undefined, { contentType: 'image/png' })).status,
      401,
    );
    assert.equal(
      (
        await handleCreateSignedUploadRequest(`Bearer ${friendToken}`, {
          contentType: 'image/svg+xml',
        })
      ).status,
      400,
    );

    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const prevSecret = process.env.SUPABASE_SECRET_KEY;
    const prevUrl = process.env.SUPABASE_URL;
    try {
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      delete process.env.SUPABASE_SECRET_KEY;
      assert.equal(
        (
          await handleCreateSignedUploadRequest(`Bearer ${friendToken}`, {
            contentType: 'image/jpeg',
            folder: 'wishes',
          })
        ).status,
        503,
      );

      process.env.SUPABASE_URL = 'https://cyopoeezcvqjfnednmzp.supabase.co';
      process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_placeholder_not_real';
      assert.equal(getActiveStorageBackend(), 'supabase');
    } finally {
      if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
      if (prevSecret === undefined) delete process.env.SUPABASE_SECRET_KEY;
      else process.env.SUPABASE_SECRET_KEY = prevSecret;
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
    }

    assert.equal(
      (await handleGetSignedPhotoUrlRequest(`Bearer ${friendToken}`, 'wishes/12345678.jpg')).status,
      403,
    );
    assert.equal(
      (await handleGetSignedPhotoUrlRequest(`Bearer ${ownerToken}`, '../bad.jpg')).status,
      400,
    );
    assert.equal(await verifySupabaseJwt('not-a-jwt'), null);
  });
});
