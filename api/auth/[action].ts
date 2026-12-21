import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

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

interface SessionPayload {
  u: string;
  exp: number;
  cv: string;
}

// Pre-computed salted scrypt hashes used when the corresponding env override is unset.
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

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 16 * 1024;
const IS_SERVERLESS = Boolean(process.env.VERCEL);

// Serverless instances do not share memory, so deployed sessions are stateless signed
// tokens and require a stable SESSION_SECRET. A single local dev process may use a random one.
const localDevSecret = crypto.randomBytes(32).toString('hex');
function getSessionSecret(): string | null {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) return configured;
  return IS_SERVERLESS ? null : localDevSecret;
}

// Best-effort throttle; per instance when serverless.
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 12;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientKey(request: Request, username: string): string {
  const fwd = request.headers.get('x-forwarded-for');
  const ip = fwd?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  return `${ip}:${username.toLowerCase()}`;
}

function isRateLimited(key: string): boolean {
  const entry = failedAttempts.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    failedAttempts.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILED_ATTEMPTS;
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

const AUTH_STORE_FILE = path.join(process.cwd(), '.data', 'staff-auth.json');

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
  fs.mkdirSync(path.dirname(AUTH_STORE_FILE), { recursive: true, mode: 0o700 });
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

function safeEqualStrings(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hb = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

type Credential = { kind: 'scrypt' | 'plain'; value: string };

function getCredential(account: StaffAccountConfig): Credential {
  const runtimeOverride = loadPasswordOverrides()[account.normalizedUsername];
  if (typeof runtimeOverride === 'string' && runtimeOverride.includes(':')) {
    return { kind: 'scrypt', value: runtimeOverride };
  }
  const envOverride = process.env[account.envVar];
  if (envOverride && envOverride.length > 0) {
    return { kind: 'plain', value: envOverride };
  }
  return { kind: 'scrypt', value: account.fallbackScryptHash };
}

function verifyPassword(candidate: string, credential: Credential): boolean {
  return credential.kind === 'plain'
    ? safeEqualStrings(candidate, credential.value)
    : verifyScryptHash(candidate, credential.value);
}

// Binds a token to the credential that issued it, so changing a password revokes old sessions.
function credentialVersion(secret: string, account: StaffAccountConfig): string {
  const credential = getCredential(account);
  return crypto
    .createHmac('sha256', secret)
    .update(`cv:${account.normalizedUsername}:${credential.kind}:${credential.value}`)
    .digest('base64url')
    .slice(0, 22);
}

function sign(secret: string, data: string): string {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

function issueSessionToken(secret: string, account: StaffAccountConfig): string {
  const payload: SessionPayload = {
    u: account.normalizedUsername,
    exp: Date.now() + SESSION_TTL_MS,
    cv: credentialVersion(secret, account),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${encoded}.${sign(secret, encoded)}`;
}

function getSessionAccount(request: Request, secret: string): StaffAccountConfig | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const [encoded, signature, extra] = token.split('.');
  if (!encoded || !signature || extra !== undefined) return null;
  if (!safeEqualStrings(signature, sign(secret, encoded))) return null;

  let payload: SessionPayload;
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (typeof payload?.u !== 'string' || typeof payload.exp !== 'number') return null;
  if (Date.now() > payload.exp) return null;

  const account = STAFF_ACCOUNTS.find((acc) => acc.normalizedUsername === payload.u);
  if (!account) return null;
  if (typeof payload.cv !== 'string' || !safeEqualStrings(payload.cv, credentialVersion(secret, account))) {
    return null;
  }
  return account;
}

function publicUser(account: StaffAccountConfig) {
  return {
    username: account.username,
    role: account.role,
    displayNameAr: account.displayNameAr,
    displayNameEn: account.displayNameEn,
  };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > MAX_BODY_BYTES) return null;
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return null;
  try {
    const parsed = JSON.parse(text || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function handleLogin(request: Request, secret: string): Promise<Response> {
  const body = await readJsonBody(request);
  const rawUsername = typeof body?.username === 'string' ? body.username.trim() : '';
  const rawPassword = typeof body?.password === 'string' ? body.password : '';

  if (!rawUsername || !rawPassword || rawPassword.length > 128) {
    return json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور.' }, 400);
  }

  const rateKey = getClientKey(request, rawUsername);
  if (isRateLimited(rateKey)) {
    return json({ error: 'تم تجاوز عدد المحاولات المسموح بها مؤقتاً. يرجى المحاولة بعد دقائق.' }, 429);
  }

  const account = STAFF_ACCOUNTS.find((acc) => acc.normalizedUsername === rawUsername.toLowerCase());
  if (!account || !verifyPassword(rawPassword, getCredential(account))) {
    recordFailedAttempt(rateKey);
    return json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' }, 401);
  }

  failedAttempts.delete(rateKey);
  return json({ token: issueSessionToken(secret, account), user: publicUser(account) });
}

function handleMe(request: Request, secret: string): Response {
  const account = getSessionAccount(request, secret);
  if (!account) return json({ error: 'Unauthorized' }, 401);
  return json({ user: publicUser(account) });
}

function handleAccounts(request: Request, secret: string): Response {
  const session = getSessionAccount(request, secret);
  if (!session) return json({ error: 'يرجى تسجيل الدخول أولاً.' }, 401);
  if (session.role !== 'admin' && session.role !== 'doctor') {
    return json({ error: 'غير مصرح بهذا الإجراء.' }, 403);
  }
  const accounts = STAFF_ACCOUNTS.filter((acc) => session.role === 'admin' || acc.role !== 'admin').map(
    publicUser
  );
  return json({ accounts });
}

async function handleChangePassword(request: Request, secret: string): Promise<Response> {
  const session = getSessionAccount(request, secret);
  if (!session) return json({ error: 'انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى.' }, 401);
  if (session.role !== 'admin' && session.role !== 'doctor') {
    return json({ error: 'تغيير كلمات المرور متاح فقط للإدارة أو الدكتور.' }, 403);
  }

  const body = await readJsonBody(request);
  const targetRaw = typeof body?.targetUsername === 'string' ? body.targetUsername.trim() : '';
  const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

  if (!targetRaw || !newPassword) {
    return json({ error: 'يرجى تحديد الحساب وإدخال كلمة المرور الجديدة.' }, 400);
  }
  if (newPassword.length < 6) {
    return json({ error: 'يجب ألا تقل كلمة المرور الجديدة عن 6 أحرف أو أرقام.' }, 400);
  }
  if (newPassword.length > 128) {
    return json({ error: 'كلمة المرور طويلة جداً.' }, 400);
  }

  const target = STAFF_ACCOUNTS.find((acc) => acc.normalizedUsername === targetRaw.toLowerCase());
  if (!target) return json({ error: 'لم يتم العثور على الحساب المطلوب.' }, 404);
  if (session.role === 'doctor' && target.role === 'admin') {
    return json({ error: 'لا يمكن تغيير كلمة مرور حساب الأدمن إلا بواسطة الأدمن.' }, 403);
  }

  // Serverless deployments have no persistent writable disk.
  if (IS_SERVERLESS) {
    return json(
      {
        error: `تغيير كلمة المرور من داخل التطبيق غير متاح على النسخة المنشورة. يرجى تحديث المتغير ${target.envVar} من إعدادات المشروع.`,
      },
      501
    );
  }

  savePasswordOverride(target.normalizedUsername, hashPasswordScrypt(newPassword));
  return json({ ok: true, targetUsername: target.username });
}

export async function handleAuthRequest(request: Request): Promise<Response> {
  const secret = getSessionSecret();
  if (!secret) {
    console.error('SESSION_SECRET is not configured; staff authentication is disabled.');
    return json({ error: 'خدمة تسجيل الدخول غير مهيأة على الخادم (SESSION_SECRET مفقود).' }, 503);
  }

  const action = new URL(request.url).pathname.split('/').filter(Boolean).pop();
  const method = request.method.toUpperCase();

  if (method === 'POST' && action === 'login') return handleLogin(request, secret);
  if (method === 'GET' && action === 'me') return handleMe(request, secret);
  if (method === 'GET' && action === 'accounts') return handleAccounts(request, secret);
  if (method === 'POST' && action === 'change-password') return handleChangePassword(request, secret);
  if (method === 'POST' && action === 'logout') return json({ ok: true });

  return json({ error: 'Not found' }, 404);
}

export const GET = handleAuthRequest;
export const POST = handleAuthRequest;
