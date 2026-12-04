import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import type { VercelRequest } from '@vercel/node';
import { getCollection } from './db';

const JWT_SECRET =
  process.env.JWT_SECRET ||
  process.env.SECRET_KEY ||
  'rekha-dev-secret-change-in-vercel-production-env';

export interface TokenPayload {
  sub: string;
  type: 'access' | 'refresh';
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(plain: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(plain, hashed);
}

export function signAccessToken(userId: string): string {
  return jwt.sign({ sub: userId, type: 'access' } satisfies TokenPayload, JWT_SECRET, {
    expiresIn: '30m',
  });
}

export function signRefreshToken(userId: string): string {
  return jwt.sign({ sub: userId, type: 'refresh' } satisfies TokenPayload, JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}

export function serializeUser(user: Record<string, unknown>) {
  return {
    id: String(user._id),
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    institution_id: user.institution_id ? String(user.institution_id) : null,
    avatar_url: user.avatar_url || null,
    is_active: user.is_active ?? true,
    created_at: user.created_at instanceof Date ? user.created_at.toISOString() : user.created_at,
    updated_at: user.updated_at instanceof Date ? user.updated_at.toISOString() : user.updated_at,
  };
}

export async function getAuthUser(req: VercelRequest) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice(7).trim();
  try {
    const payload = verifyToken(token);
    if (payload.type !== 'access') return null;
    const users = await getCollection('users');
    const user = await users.findOne({ _id: new ObjectId(payload.sub), is_active: true });
    return user;
  } catch {
    return null;
  }
}

export function isTeacherRole(role: unknown): boolean {
  return role === 'teacher' || role === 'tutor' || role === 'admin';
}

