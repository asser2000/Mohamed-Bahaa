import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type StaffRole = 'admin' | 'doctor' | 'reception_1' | 'reception_2';

interface StaffAccountConfig {
  username: string;
  normalizedUsername: string;
  role: StaffRole;
  displayNameAr: string;
  displayNameEn: string;
  envVar: string;
  fallbackScryptHash: string;
}

interface ActiveSession {
  username: string;
  role: StaffRole;
  displayNameAr: string;
  displayNameEn: string;
  expiresAt: number;
}

// Pre-computed salted scrypt hashes used when corresponding env overrides are unset.
// Plaintext passwords are never stored in source code or sent to the browser.
const STAFF_ACCOUNTS: StaffAccountConfig[] = [
  {
    username: 'admin',
    normalizedUsername: 'admin',
    role: 'admin',
    displayNameAr: 'إدارة العيادات (Admin)',
    displayNameEn: 'Clinic Administration',
    envVar: 'ADMIN_PASSWORD',
    fallbackScryptHash:
      'cfd615c622180eed8650ddf7e83ac3cd:70fa857cceffdd1a50138373dec821ef1339a6c92d016ce38b3c2db4bfed8315bceac91c96bc98295732c65d34055ecd5e7611c45dc21742983a76cbc2d56084',
  },
  {
    username: 'doctor',
    normalizedUsername: 'doctor',
    role: 'doctor',
    displayNameAr: 'د. محمد أحمد بهاء الدين',
    displayNameEn: 'Dr. Mohamed Ahmed Bahaa Eldin',
    envVar: 'DOCTOR_PASSWORD',
    fallbackScryptHash:
      '73a946e157c3cdd245f8a972632c0663:9b320b1344f09930d420a710c407bfe3a9e5d55afc26d368064fb63a789f5156f7e10d7c187fafdeb218db36764939d5309c24e2168a93f2ea363eb8187dcfda',
  },
  {
    username: 'Clinic1',
    normalizedUsername: 'clinic1',
    role: 'reception_1',
    displayNameAr: 'تمريض / استقبال فرع المعادي',
    displayNameEn: 'Maadi Clinic Reception',
    envVar: 'CLINIC1_PASSWORD',
    fallbackScryptHash:
      'bfb04eaec446645b0c8095a378e2bf19:5fc5193f44bdeaa038e777b6712430d898ec85380a081f9783ec2fb45782f8b6818d4951959198e3b552ed0afa91bfafc92dd51e37a5e55ef6422a6ebe0ab05b',
  },
  {
    username: 'Clinic2',
    normalizedUsername: 'clinic2',
    role: 'reception_2',
    displayNameAr: 'تمريض / استقبال فرع التجمع الخامس',
    displayNameEn: '5th Settlement Reception',
    envVar: 'CLINIC2_PASSWORD',
    fallbackScryptHash:
      '190dd53418bca462cbf63911709ce8cd:d50c1cea3e567719c87cd15953b9fe947c1bd28a7300a6695ce54419c5eebe8b7b16e505d1d695ebe034abdb416420ca184428cd5a1f4e501f14c84ade02998c',
  },
];

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length > 0
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const activeSessions = new Map<string, ActiveSession>();

// Lightweight in-memory login throttle against repeated failed attempts
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 12;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientKey(req: Request, username: string): string {
  const fwd = req.headers['x-forwarded-for'];
  const ip =
    (typeof fwd === 'string' ? fwd.split(',')[0]?.trim() : undefined) ||
    req.socket.remoteAddress ||
    'unknown';
  return `${ip}:${username.toLowerCase()}`;
}

function checkRateLimit(key: string): boolean {
  const entry = failedAttempts.get(key);
  if (!entry) return true;
  if (Date.now() > entry.resetAt) {
    failedAttempts.delete(key);
    return true;
  }
  return entry.count < MAX_FAILED_ATTEMPTS;
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    failedAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

const AUTH_STORE_DIR = path.resolve(__dirname, '.data');
const AUTH_STORE_FILE = path.join(AUTH_STORE_DIR, 'staff-auth.json');

function loadPasswordOverrides(): Record<string, string> {
  try {
    if (!fs.existsSync(AUTH_STORE_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(AUTH_STORE_FILE, 'utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
  } catch {
    // Ignore malformed override store
  }
  return {};
}

function savePasswordOverride(normalizedUsername: string, newScryptHash: string): void {
  fs.mkdirSync(AUTH_STORE_DIR, { recursive: true, mode: 0o700 });
  const current = loadPasswordOverrides();
  current[normalizedUsername] = newScryptHash;
  fs.writeFileSync(AUTH_STORE_FILE, JSON.stringify(current, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
}

function hashPasswordScrypt(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptHash(candidate: string, storedComposite: string): boolean {
  const [salt, storedHex] = storedComposite.split(':');
  if (!salt || !storedHex) return false;
  const derived = crypto.scryptSync(candidate, salt, 64);
  const stored = Buffer.from(storedHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function verifyPassword(candidate: string, account: StaffAccountConfig): boolean {
  const overrides = loadPasswordOverrides();
  const runtimeOverrideHash = overrides[account.normalizedUsername];
  if (typeof runtimeOverrideHash === 'string' && runtimeOverrideHash.includes(':')) {
    return verifyScryptHash(candidate, runtimeOverrideHash);
  }

  const envOverride = process.env[account.envVar];
  if (envOverride && envOverride.length > 0) {
    const a = Buffer.from(candidate, 'utf8');
    const b = Buffer.from(envOverride, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  return verifyScryptHash(candidate, account.fallbackScryptHash);
}

function issueSessionToken(session: ActiveSession): string {
  const jti = crypto.randomBytes(24).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${jti}.${session.role}.${session.expiresAt}`)
    .digest('base64url');
  const token = `${jti}.${sig}`;
  activeSessions.set(token, session);
  return token;
}

function readBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getValidSession(token: string | null): ActiveSession | null {
  if (!token) return null;
  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${parts[0]}.${session.role}.${session.expiresAt}`)
    .digest('base64url');
  const sigBuf = Buffer.from(parts[1], 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  return session;
}

// Periodically prune expired sessions and throttle entries
setInterval(() => {
  const now = Date.now();
  for (const [token, session] of activeSessions.entries()) {
    if (now > session.expiresAt) activeSessions.delete(token);
  }
  for (const [key, entry] of failedAttempts.entries()) {
    if (now > entry.resetAt) failedAttempts.delete(key);
  }
}, 10 * 60 * 1000).unref();

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawUsername || !rawPassword) {
      res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور.' });
      return;
    }

    const rateKey = getClientKey(req, rawUsername);
    if (!checkRateLimit(rateKey)) {
      res.status(429).json({
        error: 'تم تجاوز عدد المحاولات المسموح بها مؤقتاً. يرجى المحاولة بعد دقائق.',
      });
      return;
    }

    const normalized = rawUsername.toLowerCase();
    const account = STAFF_ACCOUNTS.find((acc) => acc.normalizedUsername === normalized);

    if (!account || !verifyPassword(rawPassword, account)) {
      recordFailedAttempt(rateKey);
      res.status(401).json({
        error: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
      });
      return;
    }

    failedAttempts.delete(rateKey);
    const session: ActiveSession = {
      username: account.username,
      role: account.role,
      displayNameAr: account.displayNameAr,
      displayNameEn: account.displayNameEn,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    const token = issueSessionToken(session);

    res.json({
      token,
      user: {
        username: session.username,
        role: session.role,
        displayNameAr: session.displayNameAr,
        displayNameEn: session.displayNameEn,
      },
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const token = readBearerToken(req);
    const session = getValidSession(token);
    if (!session) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    res.json({
      user: {
        username: session.username,
        role: session.role,
        displayNameAr: session.displayNameAr,
        displayNameEn: session.displayNameEn,
      },
    });
  });

  app.get('/api/auth/accounts', (req: Request, res: Response) => {
    const session = getValidSession(readBearerToken(req));
    if (!session) {
      res.status(401).json({ error: 'يرجى تسجيل الدخول أولاً.' });
      return;
    }
    if (session.role !== 'admin' && session.role !== 'doctor') {
      res.status(403).json({ error: 'غير مصرح بهذا الإجراء.' });
      return;
    }
    const list = STAFF_ACCOUNTS.filter((acc) =>
      session.role === 'admin' ? true : acc.role !== 'admin'
    ).map((acc) => ({
      username: acc.username,
      role: acc.role,
      displayNameAr: acc.displayNameAr,
      displayNameEn: acc.displayNameEn,
    }));
    res.json({ accounts: list });
  });

  app.post('/api/auth/change-password', (req: Request, res: Response) => {
    const session = getValidSession(readBearerToken(req));
    if (!session) {
      res.status(401).json({ error: 'انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى.' });
      return;
    }
    if (session.role !== 'admin' && session.role !== 'doctor') {
      res.status(403).json({ error: 'تغيير كلمات المرور متاح فقط للإدارة أو الدكتور.' });
      return;
    }

    const targetRaw =
      typeof req.body?.targetUsername === 'string' ? req.body.targetUsername.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!targetRaw || !newPassword) {
      res.status(400).json({ error: 'يرجى تحديد الحساب وإدخال كلمة المرور الجديدة.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'يجب ألا تقل كلمة المرور الجديدة عن 6 أحرف أو أرقام.' });
      return;
    }
    if (newPassword.length > 128) {
      res.status(400).json({ error: 'كلمة المرور طويلة جداً.' });
      return;
    }

    const targetAccount = STAFF_ACCOUNTS.find(
      (acc) => acc.normalizedUsername === targetRaw.toLowerCase()
    );
    if (!targetAccount) {
      res.status(404).json({ error: 'لم يتم العثور على الحساب المطلوب.' });
      return;
    }
    if (session.role === 'doctor' && targetAccount.role === 'admin') {
      res.status(403).json({ error: 'لا يمكن تغيير كلمة مرور حساب الأدمن إلا بواسطة الأدمن.' });
      return;
    }

    const newHash = hashPasswordScrypt(newPassword);
    savePasswordOverride(targetAccount.normalizedUsername, newHash);

    // Revoke existing sessions for the target account so old credentials cannot stay active
    const callerToken = readBearerToken(req);
    for (const [tok, sess] of activeSessions.entries()) {
      if (sess.username === targetAccount.username && tok !== callerToken) {
        activeSessions.delete(tok);
      }
    }

    res.json({ ok: true, targetUsername: targetAccount.username });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = readBearerToken(req);
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Clinic server listening on http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
