// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Auth Controller
// LAST EDITED : 14/08/2026
import { Request, Response } from 'express';
import * as authService from '../services/authService';

/***************************VALIDATE EMAIL**********************************/
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/***************************VALIDATE PHONE**********************************/
function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  const normalized =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
        ? digits.slice(1)
        : digits;
  return /^[6-9]\d{9}$/.test(normalized);
}

/***************************NORMALIZE PHONE**********************************/
function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

/***************************GET CLIENT IP**********************************/
function clientIp(req: Request): string | null {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? null;
}

/***************************REGISTER**********************************/
export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { fullName, email, password } = req.body as {
      fullName?: string;
      email?: string;
      password?: string;
    };

    if (!fullName?.trim() || !email?.trim() || !password) {
      res.status(400).json({
        success: false,
        message: 'Full name, email, and password are required',
      });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ success: false, message: 'Invalid email format' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
      return;
    }

    const data = await authService.registerUser(
      fullName.trim(),
      email.trim().toLowerCase(),
      password,
      clientIp(req)
    );

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Registration failed';
    const status = message.includes('already') ? 409 : 500;
    res.status(status).json({ success: false, message });
  }
}

/***************************LOGIN**********************************/
export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { phone, password } = req.body as {
      phone?: string;
      password?: string;
    };

    if (!phone?.trim() || !password) {
      res.status(400).json({
        success: false,
        message: 'Phone number and password are required',
      });
      return;
    }

    if (!isValidPhone(phone)) {
      res.status(400).json({
        success: false,
        message: 'Enter a valid 10-digit phone number',
      });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
      return;
    }

    const data = await authService.loginUser(
      normalizePhone(phone),
      password,
      clientIp(req)
    );

    res.json({
      success: true,
      message: 'Login successful',
      data,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Login failed';
    const status = message.includes('Invalid') ? 401 : 500;
    res.status(status).json({ success: false, message });
  }
}

/***************************ME**********************************/
export async function me(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const user = await authService.getUserById(req.user.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.json({ success: true, data: { user } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load profile';
    res.status(500).json({ success: false, message });
  }
}
