import bcrypt from 'bcrypt';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { supabase } from '../config/database';
import logger from '../utils/logger';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d'; // Token expires in 7 days
const SALT_ROUNDS = 10;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000; // 15 minutes in milliseconds

export interface AuthResult {
  success: boolean;
  message?: string;
  error?: string;
  data?: {
    token?: string;
    user: {
      id: string;
      name: string;
      email: string;
      username: string;
      role: string;
    };
    client?: {
      id: string;
      name: string;
      email: string;
      username: string;
    };
  };
  // Legacy fields for backward compatibility
  token?: string;
  client?: {
    id: string;
    name: string;
    email: string;
    username: string;
  };
}

export interface JWTPayload {
  clientId: string;
  username: string;
  iat?: number;
  exp?: number;
}

/**
 * Hash a password using SHA-256 (to match existing database)
 */
export async function hashPassword(password: string): Promise<string> {
  return crypto.createHash('sha256').update(password).digest('hex');
}

/**
 * Verify a password against a SHA-256 hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
  return passwordHash === hash;
}

/**
 * Generate JWT token for authenticated client
 */
export function generateToken(clientId: string, username: string): string {
  const payload: JWTPayload = {
    clientId,
    username,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify and decode JWT token
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    return decoded;
  } catch (error) {
    logger.error('Error verifying token:', error);
    return null;
  }
}

/**
 * Check if account is locked
 */
async function isAccountLocked(clientId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('clients')
    .select('locked_until')
    .eq('id', clientId)
    .single();

  if (error || !data) {
    return false;
  }

  if (data.locked_until) {
    const lockTime = new Date(data.locked_until).getTime();
    if (Date.now() < lockTime) {
      return true;
    } else {
      // Lock expired, reset it
      await supabase
        .from('clients')
        .update({ locked_until: null, login_attempts: 0 })
        .eq('id', clientId);
      return false;
    }
  }

  return false;
}

/**
 * Increment failed login attempts
 */
async function incrementFailedAttempts(clientId: string): Promise<void> {
  const { data, error } = await supabase
    .from('clients')
    .select('login_attempts')
    .eq('id', clientId)
    .single();

  if (error || !data) {
    logger.error('Error fetching login attempts:', error);
    return;
  }

  const attempts = (data.login_attempts || 0) + 1;
  const updateData: any = { login_attempts: attempts };

  // Lock account if max attempts reached
  if (attempts >= MAX_LOGIN_ATTEMPTS) {
    const lockUntil = new Date(Date.now() + LOCK_TIME);
    updateData.locked_until = lockUntil.toISOString();
    logger.warn(`Account locked until ${lockUntil} due to failed login attempts`);
  }

  await supabase.from('clients').update(updateData).eq('id', clientId);
}

/**
 * Reset login attempts on successful login
 */
async function resetLoginAttempts(clientId: string): Promise<void> {
  await supabase
    .from('clients')
    .update({
      login_attempts: 0,
      locked_until: null,
      last_login: new Date().toISOString(),
    })
    .eq('id', clientId);
}

/**
 * Authenticate client with username and password
 */
export async function authenticateClient(
  username: string,
  password: string
): Promise<AuthResult> {
  try {
    logger.info(`Authentication attempt for username: ${username}`);

    // Fetch client by username
    const { data: client, error } = await supabase
      .from('clients')
      .select('id, name, email, username, password_hash, status')
      .eq('username', username.toLowerCase())
      .single();

    if (error || !client) {
      logger.warn(`Authentication failed: User not found - ${username}`);
      return {
        success: false,
        message: 'Usuario o contraseña incorrectos',
      };
    }

    // Check if account is active
    if (client.status !== 'active') {
      logger.warn(`Authentication failed: Inactive account - ${username}`);
      return {
        success: false,
        message: 'Tu cuenta está inactiva. Contacta con soporte.',
      };
    }

    // Check if account is locked
    const locked = await isAccountLocked(client.id);
    if (locked) {
      logger.warn(`Authentication failed: Account locked - ${username}`);
      return {
        success: false,
        message: 'Tu cuenta está temporalmente bloqueada. Intenta más tarde.',
      };
    }

    // Check if password hash exists
    if (!client.password_hash) {
      logger.error(`Authentication failed: No password set - ${username}`);
      return {
        success: false,
        message: 'Tu cuenta no tiene contraseña configurada. Contacta con soporte.',
      };
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, client.password_hash);

    if (!isValidPassword) {
      logger.warn(`Authentication failed: Invalid password - ${username}`);
      await incrementFailedAttempts(client.id);
      return {
        success: false,
        message: 'Usuario o contraseña incorrectos',
      };
    }

    // Authentication successful!
    await resetLoginAttempts(client.id);

    const token = generateToken(client.id, client.username);

    logger.info(`Authentication successful for user: ${username}`);

    return {
      success: true,
      message: 'Autenticación exitosa',
      data: {
        token,
        user: {
          id: client.id,
          name: client.name,
          email: client.email,
          username: client.username,
          role: 'client',
        },
        client: {
          id: client.id,
          name: client.name,
          email: client.email,
          username: client.username,
        },
      },
      // Legacy fields for backward compatibility
      token,
      client: {
        id: client.id,
        name: client.name,
        email: client.email,
        username: client.username,
      },
    };
  } catch (error) {
    logger.error('Error in authenticateClient:', error);
    return {
      success: false,
      message: 'Error del servidor. Intenta de nuevo más tarde.',
    };
  }
}

/**
 * Create a new client with username and password
 */
export async function createClientWithAuth(data: {
  name: string;
  email: string;
  username: string;
  password: string;
  phone?: string;
  client_identifier?: string;
  notes?: string;
}): Promise<AuthResult> {
  try {
    logger.info(`Creating new client with username: ${data.username}`);

    // Check if username already exists
    const { data: existingUser } = await supabase
      .from('clients')
      .select('id')
      .eq('username', data.username.toLowerCase())
      .single();

    if (existingUser) {
      return {
        success: false,
        message: 'El nombre de usuario ya existe',
      };
    }

    // Hash password
    const password_hash = await hashPassword(data.password);

    // Create client
    const { data: newClient, error } = await supabase
      .from('clients')
      .insert({
        name: data.name,
        email: data.email,
        username: data.username.toLowerCase(),
        password_hash,
        phone: data.phone,
        client_identifier: data.client_identifier || `client_${Date.now()}`,
        notes: data.notes,
        status: 'active',
      })
      .select('id, name, email, username')
      .single();

    if (error || !newClient) {
      logger.error('Error creating client:', error);
      return {
        success: false,
        message: 'Error al crear el usuario',
      };
    }

    const token = generateToken(newClient.id, newClient.username);

    logger.info(`Client created successfully: ${data.username}`);

    return {
      success: true,
      message: 'Usuario creado exitosamente',
      data: {
        token,
        user: {
          id: newClient.id,
          name: newClient.name,
          email: newClient.email,
          username: newClient.username,
          role: 'client',
        },
      },
      // Legacy fields for backward compatibility
      token,
      client: newClient,
    };
  } catch (error) {
    logger.error('Error in createClientWithAuth:', error);
    return {
      success: false,
      message: 'Error del servidor. Intenta de nuevo más tarde.',
    };
  }
}

/**
 * Update client password
 */
export async function updateClientPassword(
  clientId: string,
  oldPassword: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  try {
    // Fetch current password hash
    const { data: client, error } = await supabase
      .from('clients')
      .select('password_hash')
      .eq('id', clientId)
      .single();

    if (error || !client) {
      return {
        success: false,
        message: 'Usuario no encontrado',
      };
    }

    // Verify old password
    if (client.password_hash) {
      const isValid = await verifyPassword(oldPassword, client.password_hash);
      if (!isValid) {
        return {
          success: false,
          message: 'Contraseña actual incorrecta',
        };
      }
    }

    // Hash new password
    const password_hash = await hashPassword(newPassword);

    // Update password
    const { error: updateError } = await supabase
      .from('clients')
      .update({ password_hash })
      .eq('id', clientId);

    if (updateError) {
      logger.error('Error updating password:', updateError);
      return {
        success: false,
        message: 'Error al actualizar contraseña',
      };
    }

    logger.info(`Password updated for client: ${clientId}`);

    return {
      success: true,
      message: 'Contraseña actualizada exitosamente',
    };
  } catch (error) {
    logger.error('Error in updateClientPassword:', error);
    return {
      success: false,
      message: 'Error del servidor',
    };
  }
}
