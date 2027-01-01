import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import nodemailer from 'nodemailer';

type ProjectCategory = 'Promotional' | 'Seasonal' | 'Character Art';
type InquiryStatus = 'new' | 'in-progress' | 'done';

interface StoredInquiry {
  reference: string;
  userId?: string;
  name: string;
  email: string;
  company: string;
  service: string;
  budget: string;
  brief: string;
  status: InquiryStatus;
  submittedAt: string;
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredPoster {
  id: string;
  title: string;
  client: string;
  category: ProjectCategory;
  year: string;
  location: string;
  role: string;
  duration: string;
  accentColor: string;
  image: string;
  imageAlt: string;
  imageFit?: 'cover' | 'contain';
  imageBg?: string;
  summary: string;
  challenge: string;
  approach: string;
  deliverables: string[];
  metrics: { label: string; value: string; context: string }[];
}

interface StudioStore {
  adminPasswordHash: string | null;
  users: StoredUser[];
  inquiries: StoredInquiry[];
  customPosters: StoredPoster[];
  deletedPosterIds: string[];
}

interface AdminSession {
  expiresAt: number;
}

interface UserSession {
  userId: string;
  email: string;
  name: string;
  expiresAt: number;
}

const PORT = 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'studio-store.json');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const UPLOAD_FILENAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/;
const ALLOWED_CATEGORIES: ProjectCategory[] = ['Promotional', 'Seasonal', 'Character Art'];
const ALLOWED_STATUSES: InquiryStatus[] = ['new', 'in-progress', 'done'];

const DEFAULT_NOTIFY_EMAIL = 'nafihcoffe776@gmail.com';
const sessions = new Map<string, AdminSession>();
const userSessions = new Map<string, UserSession>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureDataDirs(): void {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function defaultStore(): StudioStore {
  return {
    adminPasswordHash: null,
    users: [],
    inquiries: [],
    customPosters: [],
    deletedPosterIds: [],
  };
}

function loadStore(): StudioStore {
  ensureDataDirs();
  if (!fs.existsSync(STORE_PATH)) {
    return defaultStore();
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StudioStore>;
    return {
      adminPasswordHash:
        typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      customPosters: Array.isArray(parsed.customPosters) ? parsed.customPosters : [],
      deletedPosterIds: Array.isArray(parsed.deletedPosterIds) ? parsed.deletedPosterIds : [],
    };
  } catch {
    return defaultStore();
  }
}

function saveStore(store: StudioStore): void {
  ensureDataDirs();
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), { mode: 0o600 });
  fs.renameSync(tempPath, STORE_PATH);
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) {
    return false;
  }
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) {
    return false;
  }
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

function verifyPlaintextConstantTime(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function createSessionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function createUserSession(user: StoredUser): string {
  const token = crypto.randomBytes(32).toString('hex');
  userSessions.set(token, {
    userId: user.id,
    email: user.email,
    name: user.name,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

function getValidUserSession(token: string | null): UserSession | null {
  if (!token) {
    return null;
  }
  const session = userSessions.get(token);
  if (!session) {
    return null;
  }
  if (Date.now() > session.expiresAt) {
    userSessions.delete(token);
    return null;
  }
  return session;
}

function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function getNotifyEmail(): string {
  const configured = (process.env.NOTIFY_EMAIL ?? '').trim();
  return EMAIL_PATTERN.test(configured) ? configured : DEFAULT_NOTIFY_EMAIL;
}

async function sendOrderEmailNotification(
  inquiry: StoredInquiry
): Promise<'sent' | 'manual' | 'failed'> {
  const host = (process.env.SMTP_HOST ?? '').trim();
  const user = (process.env.SMTP_USER ?? '').trim();
  const pass = (process.env.SMTP_PASS ?? '').trim();
  const portRaw = Number.parseInt((process.env.SMTP_PORT ?? '587').trim(), 10);
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 587;

  if (!host || !user || !pass) {
    return 'manual';
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const toAddress = getNotifyEmail();
    const safeSubject = stripHeaderBreaks(
      `New Dark Pro Poster Order ${inquiry.reference} — ${inquiry.service}`
    );
    const bodyLines = [
      `New poster order received on Dark Pro!`,
      ``,
      `Reference: ${inquiry.reference}`,
      `Date: ${inquiry.submittedAt}`,
      `Customer Name: ${inquiry.name}`,
      `Customer Email: ${inquiry.email}`,
      inquiry.company ? `Brand / Handle: ${inquiry.company}` : '',
      `Poster Type: ${inquiry.service}`,
      `Budget Range: ${inquiry.budget}`,
      ``,
      `Poster Idea & Text:`,
      inquiry.brief,
      ``,
      `Reply directly to this email to message the customer.`,
    ].filter(Boolean);

    await transporter.sendMail({
      from: user,
      to: toAddress,
      replyTo: stripHeaderBreaks(inquiry.email),
      subject: safeSubject,
      text: bodyLines.join('\n'),
    });

    return 'sent';
  } catch (error: unknown) {
    console.error('Order email delivery failed:', error instanceof Error ? error.message : 'SMTP error');
    return 'failed';
  }
}

function isTokenValid(token: string | null): boolean {
  if (!token) {
    return false;
  }
  const session = sessions.get(token);
  if (!session) {
    return false;
  }
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return false;
  }
  return entry.count >= 10;
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return;
  }
  entry.count += 1;
}

function clearAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function detectImageExtension(buffer: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLen);
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  next();
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '7mb' }));

// Serve validated uploaded poster images strictly from data/uploads
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const filename = sanitizeText(req.params.filename, 64);
  if (!UPLOAD_FILENAME_PATTERN.test(filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(403).end();
    return;
  }
  if (!fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

// Public endpoint returning admin-added/removed poster overrides
app.get('/api/posters', (_req: Request, res: Response) => {
  const store = loadStore();
  res.json({
    customPosters: store.customPosters,
    deletedPosterIds: store.deletedPosterIds,
  });
});

// Customer auth: create account
app.post('/api/auth/signup', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (isRateLimited(ip)) {
    res.status(429).json({ error: 'Too many attempts. Please try again in a few minutes.' });
    return;
  }

  const name = sanitizeText(req.body?.name, 80);
  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

  if (name.length < 2) {
    res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
    return;
  }
  if (!EMAIL_PATTERN.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be 6 to 128 characters.' });
    return;
  }

  const store = loadStore();
  if (store.users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    return;
  }

  const user: StoredUser = {
    id: crypto.randomUUID(),
    name,
    email,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  store.users.push(user);
  saveStore(store);

  const token = createUserSession(user);
  res.status(201).json({
    token,
    user: { id: user.id, name: user.name, email: user.email },
  });
});

// Customer auth: log in
app.post('/api/auth/login', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (isRateLimited(ip)) {
    res.status(429).json({ error: 'Too many failed attempts. Try again in a few minutes.' });
    return;
  }

  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

  if (!EMAIL_PATTERN.test(email) || !password) {
    res.status(400).json({ error: 'Please enter your email and password.' });
    return;
  }

  const store = loadStore();
  const user = store.users.find((u) => u.email === email);
  if (!user || !verifyPasswordHash(password, user.passwordHash)) {
    recordFailedAttempt(ip);
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  clearAttempts(ip);
  const token = createUserSession(user);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email },
  });
});

// Customer auth: log out
app.post('/api/auth/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    userSessions.delete(token);
  }
  res.json({ ok: true });
});

// Customer auth: current session
app.get('/api/auth/me', (req: Request, res: Response) => {
  const session = getValidUserSession(extractBearerToken(req));
  if (!session) {
    res.json({ user: null });
    return;
  }
  res.json({
    user: { id: session.userId, name: session.name, email: session.email },
  });
});

// Customer: fetch ONLY their own orders
app.get('/api/my-orders', (req: Request, res: Response) => {
  const session = getValidUserSession(extractBearerToken(req));
  if (!session) {
    res.status(401).json({ error: 'Please sign in to view your orders.' });
    return;
  }
  const store = loadStore();
  const orders = store.inquiries.filter((item) => item.userId === session.userId);
  res.json({ orders });
});

// Public / signed-in poster commission submission endpoint
app.post('/api/inquiries', async (req: Request, res: Response) => {
  const session = getValidUserSession(extractBearerToken(req));
  const name = sanitizeText(req.body?.name, 100) || session?.name || '';
  const email = sanitizeText(req.body?.email, 160) || session?.email || '';
  const company = sanitizeText(req.body?.company, 120);
  const service = sanitizeText(req.body?.service, 100);
  const budget = sanitizeText(req.body?.budget, 60);
  const brief = sanitizeText(req.body?.brief, 1500);

  if (name.length < 2) {
    res.status(400).json({ error: 'Please enter your name.' });
    return;
  }
  if (!EMAIL_PATTERN.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!service) {
    res.status(400).json({ error: 'Please select a poster service.' });
    return;
  }
  if (!budget) {
    res.status(400).json({ error: 'Please select an estimated budget range.' });
    return;
  }
  if (brief.length < 10) {
    res.status(400).json({ error: 'Please share a short poster idea (at least 10 characters).' });
    return;
  }

  const store = loadStore();
  const sequence = store.inquiries.length + 1;
  const reference = `DP-${new Date().getFullYear()}-${String(sequence).padStart(3, '0')}`;
  const inquiry: StoredInquiry = {
    reference,
    ...(session ? { userId: session.userId } : {}),
    name,
    email,
    company,
    service,
    budget,
    brief,
    status: 'new',
    submittedAt: new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
  };

  store.inquiries.unshift(inquiry);
  saveStore(store);

  const emailNotification = await sendOrderEmailNotification(inquiry);

  res.status(201).json({
    inquiry,
    emailNotification,
    notifyEmail: getNotifyEmail(),
  });
});

// Admin auth status
app.get('/api/admin/status', (req: Request, res: Response) => {
  const envPass = getEnvAdminPassword();
  const store = loadStore();
  const mode = envPass ? 'env' : store.adminPasswordHash ? 'claimed' : 'setup';
  const authenticated = isTokenValid(extractBearerToken(req));
  res.json({ mode, authenticated });
});

// One-time first-run admin password setup when ADMIN_PASSWORD env var is unset
app.post('/api/admin/setup', (req: Request, res: Response) => {
  if (getEnvAdminPassword()) {
    res.status(409).json({ error: 'Admin password is managed by server configuration.' });
    return;
  }

  const store = loadStore();
  if (store.adminPasswordHash) {
    res.status(409).json({ error: 'Admin password has already been claimed. Please sign in.' });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Choose a password between 6 and 128 characters.' });
    return;
  }

  store.adminPasswordHash = hashPassword(password);
  saveStore(store);

  const token = createSessionToken();
  res.status(201).json({ token, mode: 'claimed' });
});

// Admin login
app.post('/api/admin/login', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (isRateLimited(ip)) {
    res.status(429).json({ error: 'Too many failed attempts. Try again in a few minutes.' });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const expectedEmail = (process.env.ADMIN_EMAIL ?? 'nafihcoffe776@gmail.com')
    .trim()
    .toLowerCase();

  if (!password) {
    res.status(400).json({ error: 'Please enter the admin password.' });
    return;
  }
  if (email && email !== expectedEmail) {
    recordFailedAttempt(ip);
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }

  const envPass = getEnvAdminPassword();
  const store = loadStore();
  let ok = false;

  if (envPass) {
    ok = verifyPlaintextConstantTime(password, envPass);
  } else if (store.adminPasswordHash) {
    ok = verifyPasswordHash(password, store.adminPasswordHash);
  } else {
    res.status(409).json({ error: 'No admin password is set yet. Complete setup first.' });
    return;
  }

  if (!ok) {
    recordFailedAttempt(ip);
    res.status(401).json({ error: 'Incorrect password.' });
    return;
  }

  clearAttempts(ip);
  const token = createSessionToken();
  res.json({ token });
});

// Admin logout
app.post('/api/admin/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    sessions.delete(token);
  }
  res.json({ ok: true });
});

// Admin: update stored password hash (disabled when ADMIN_PASSWORD env var overrides)
app.post('/api/admin/change-password', requireAdmin, (req: Request, res: Response) => {
  if (getEnvAdminPassword()) {
    res.status(409).json({
      error: 'Admin password is set via ADMIN_PASSWORD in Secrets. Update it there.',
    });
    return;
  }

  const currentPassword =
    typeof req.body?.currentPassword === 'string' ? req.body.currentPassword.trim() : '';
  const newPassword =
    typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';

  if (!currentPassword) {
    res.status(400).json({ error: 'Enter your current password.' });
    return;
  }
  if (newPassword.length < 6 || newPassword.length > 128) {
    res.status(400).json({ error: 'New password must be 6 to 128 characters.' });
    return;
  }

  const store = loadStore();
  if (!store.adminPasswordHash || !verifyPasswordHash(currentPassword, store.adminPasswordHash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  store.adminPasswordHash = hashPassword(newPassword);
  saveStore(store);
  res.json({ ok: true });
});

// Admin: list inquiries
app.get('/api/admin/inquiries', requireAdmin, (_req: Request, res: Response) => {
  const store = loadStore();
  res.json({ inquiries: store.inquiries });
});

// Admin: update inquiry status
app.patch('/api/admin/inquiries/:reference', requireAdmin, (req: Request, res: Response) => {
  const reference = sanitizeText(req.params.reference, 32);
  const status = sanitizeText(req.body?.status, 20) as InquiryStatus;
  if (!ALLOWED_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid inquiry status.' });
    return;
  }

  const store = loadStore();
  const target = store.inquiries.find((item) => item.reference === reference);
  if (!target) {
    res.status(404).json({ error: 'Inquiry not found.' });
    return;
  }

  target.status = status;
  saveStore(store);
  res.json({ inquiry: target });
});

// Admin: delete inquiry
app.delete('/api/admin/inquiries/:reference', requireAdmin, (req: Request, res: Response) => {
  const reference = sanitizeText(req.params.reference, 32);
  const store = loadStore();
  const next = store.inquiries.filter((item) => item.reference !== reference);
  if (next.length === store.inquiries.length) {
    res.status(404).json({ error: 'Inquiry not found.' });
    return;
  }
  store.inquiries = next;
  saveStore(store);
  res.json({ ok: true });
});

// Admin: add new poster (by safe URL or validated image file upload)
app.post('/api/admin/posters', requireAdmin, (req: Request, res: Response) => {
  const title = sanitizeText(req.body?.title, 100);
  const category = sanitizeText(req.body?.category, 30) as ProjectCategory;
  const year = sanitizeText(req.body?.year, 10) || String(new Date().getFullYear());
  const location = sanitizeText(req.body?.location, 60) || 'Kerala, IN';
  const summary = sanitizeText(req.body?.summary, 400);
  const rawAccent = sanitizeText(req.body?.accentColor, 10);
  const accentColor = HEX_COLOR_PATTERN.test(rawAccent) ? rawAccent : '#4ADE80';
  const imageFit = req.body?.imageFit === 'contain' ? 'contain' : 'cover';
  const rawBg = sanitizeText(req.body?.imageBg, 10);
  const imageBg = HEX_COLOR_PATTERN.test(rawBg) ? rawBg : undefined;

  if (title.length < 2) {
    res.status(400).json({ error: 'Please enter a poster title.' });
    return;
  }
  if (!ALLOWED_CATEGORIES.includes(category)) {
    res.status(400).json({ error: 'Please select a valid category.' });
    return;
  }

  let resolvedImageUrl = '';

  const uploadedData = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
  if (uploadedData) {
    const cleanBase64 = uploadedData.includes(',')
      ? uploadedData.slice(uploadedData.indexOf(',') + 1)
      : uploadedData;
    let buffer: Buffer;
    try {
      buffer = Buffer.from(cleanBase64, 'base64');
    } catch {
      res.status(400).json({ error: 'Invalid image file data.' });
      return;
    }
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Image file must be under 5 MB.' });
      return;
    }
    const ext = detectImageExtension(buffer);
    if (!ext) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
      return;
    }
    ensureDataDirs();
    const filename = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    resolvedImageUrl = `/uploads/${filename}`;
  } else {
    const imageUrl = sanitizeText(req.body?.imageUrl, 500);
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({
        error: 'Upload an image file or provide a valid https://, http://, or /assets/ image URL.',
      });
      return;
    }
    resolvedImageUrl = imageUrl;
  }

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const id = `${slug || 'poster'}-${crypto.randomBytes(3).toString('hex')}`;

  const poster: StoredPoster = {
    id,
    title,
    client: 'Dark Pro Studio Drop',
    category,
    year,
    location,
    role: 'Poster Design',
    duration: '1 day',
    accentColor,
    image: resolvedImageUrl,
    imageAlt: `${title} poster designed by Dark Pro.`,
    imageFit,
    ...(imageBg ? { imageBg } : {}),
    summary: summary || `${title} — original Dark Pro poster drop added via Admin.`,
    challenge: 'Crafted to stand out with crisp contrast and clean hierarchy on mobile and print.',
    approach: 'Balanced moody lighting, focused framing, and high-legibility typography.',
    deliverables: ['High-Resolution Poster Master', 'Social & Story Exports'],
    metrics: [
      { label: 'Category', value: category, context: 'Collection section' },
      { label: 'Year', value: year, context: 'Release year' },
      { label: 'Studio', value: 'Dark Pro', context: location },
    ],
  };

  const store = loadStore();
  store.customPosters.unshift(poster);
  saveStore(store);

  res.status(201).json({ poster });
});

// Admin: delete custom poster or hide built-in poster
app.delete('/api/admin/posters/:id', requireAdmin, (req: Request, res: Response) => {
  const id = sanitizeText(req.params.id, 100);
  if (!id) {
    res.status(400).json({ error: 'Invalid poster id.' });
    return;
  }

  const store = loadStore();
  const customIndex = store.customPosters.findIndex((item) => item.id === id);

  if (customIndex !== -1) {
    const [removed] = store.customPosters.splice(customIndex, 1);
    if (removed && removed.image.startsWith('/uploads/')) {
      const filename = removed.image.slice('/uploads/'.length);
      if (UPLOAD_FILENAME_PATTERN.test(filename)) {
        const filePath = path.resolve(UPLOADS_DIR, filename);
        if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    }
  } else if (!store.deletedPosterIds.includes(id)) {
    store.deletedPosterIds.push(id);
  }

  saveStore(store);
  res.json({ ok: true, deletedPosterIds: store.deletedPosterIds });
});

// Admin: restore all hidden built-in posters
app.post('/api/admin/posters/restore-defaults', requireAdmin, (_req: Request, res: Response) => {
  const store = loadStore();
  store.deletedPosterIds = [];
  saveStore(store);
  res.json({ ok: true });
});

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/|\/uploads\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dark Pro server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
