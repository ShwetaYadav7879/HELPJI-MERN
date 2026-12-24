import User from '../models/User.js';
import { generateAuthTokens, verifyRefreshToken } from './tokenService.js';
import ApiError from '../utils/ApiError.js';

function normalizePhone(phone) {
  if (!phone) return '';
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return `+${digits}`;
}

/**
 * Create a new user account.
 * @param {Object} data - { name, phone, email, password, role }
 * @returns {Object} { user, accessToken, refreshToken }
 */
export async function signup(data) {
  const { name, phone, email, password, role, location } = data;
  const normalizedPhone = normalizePhone(phone);

  // Check if user already exists with phone
  const existingUser = await User.findOne({
    phone: { $in: [normalizedPhone, phone, phone?.replace(/^\+/, '')] },
  });
  if (existingUser) {
    throw new ApiError(409, 'An account with this phone number already exists.');
  }

  // Check if email is already taken (if provided)
  if (email) {
    const emailExists = await User.findOne({ email: email.trim().toLowerCase() });
    if (emailExists) {
      throw new ApiError(409, 'An account with this email address already exists.');
    }
  }

  const user = await User.create({
    name,
    phone: normalizedPhone,
    ...(email && { email: email.trim().toLowerCase() }),
    password,
    role: role || 'customer',
    locality: location || '',
    authProvider: 'local',
    isPhoneVerified: false,
    isEmailVerified: false,
  });

  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save({ validateBeforeSave: false });

  return {
    user: user.toJSON(),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

/**
 * Authenticate user with email/phone and password.
 * @param {string} emailOrPhone
 * @param {string} password
 * @returns {Object} { user, accessToken, refreshToken }
 */
export async function login(emailOrPhone, password) {
  if (!emailOrPhone || !password) {
    throw new ApiError(400, 'Email/phone and password are required.');
  }

  // Find user by email or phone
  const isEmail = emailOrPhone.includes('@');
  const query = isEmail
    ? { email: emailOrPhone.toLowerCase().trim() }
    : {
        phone: {
          $in: [
            normalizePhone(emailOrPhone),
            String(emailOrPhone).trim(),
            String(emailOrPhone).replace(/^\+/, '').trim(),
          ],
        },
      };

  const user = await User.findOne(query).select('+password +refreshToken');
  if (!user) {
    throw new ApiError(401, 'Invalid credentials. Please check your email/phone and password.');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'Account has been deactivated. Please contact support.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials. Please check your email/phone and password.');
  }

  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  return {
    user: user.toJSON(),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

/**
 * Refresh access token using refresh token.
 * @param {string} refreshToken
 * @returns {Object} { accessToken, refreshToken }
 */
export async function refreshAuthToken(refreshToken) {
  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token is required.');
  }

  const decoded = verifyRefreshToken(refreshToken);

  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user) {
    throw new ApiError(401, 'User belonging to this token no longer exists.');
  }

  // Compare stored refresh token with provided one
  if (user.refreshToken !== refreshToken) {
    throw new ApiError(401, 'Refresh token is invalid or has been revoked.');
  }

  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save({ validateBeforeSave: false });

  return tokens;
}

/**
 * Logout user by clearing refresh token.
 * @param {string} userId
 */
export async function logout(userId) {
  await User.findByIdAndUpdate(
    userId,
    { $unset: { refreshToken: '' } },
    { new: true }
  );
}

/**
 * Handle Firebase Google Sign-In / Sign-Up
 * Verifies ID token, looks up or creates user account, returns HelpJi JWT session
 * @param {string} idToken - Firebase Google Auth ID Token
 * @param {string} role - 'customer' or 'helper'
 * @returns {Object} { user, accessToken, refreshToken }
 */
export async function firebaseGoogleLogin(idToken, role = 'customer') {
  if (!idToken) {
    throw new ApiError(400, 'Firebase ID token is required');
  }

  let decoded;
  try {
    const { verifyFirebaseToken } = await import('./firebaseAdmin.js');
    decoded = await verifyFirebaseToken(idToken);
  } catch (err) {
    logger.error('Firebase token verification error', { error: err.message });
    throw new ApiError(401, `Invalid Firebase token: ${err.message}`);
  }

  const { uid, email, name, picture } = decoded;

  // Search by firebaseUid or matching email
  let user = await User.findOne({
    $or: [
      { firebaseUid: uid },
      ...(email ? [{ email }] : []),
    ],
  });

  if (!user) {
    const assignedRole = ['customer', 'helper'].includes(role) ? role : 'customer';
    user = new User({
      name: name || (email ? email.split('@')[0] : 'HelpJi User'),
      email: email || undefined,
      googleEmail: email || undefined,
      firebaseUid: uid,
      authProvider: 'google',
      avatar: picture || '',
      role: assignedRole,
      isEmailVerified: Boolean(email),
      isActive: true,
    });
    await user.save();
  } else {
    let modified = false;
    if (!user.firebaseUid) {
      user.firebaseUid = uid;
      modified = true;
    }
    if (picture && !user.avatar) {
      user.avatar = picture;
      modified = true;
    }
    if (email && !user.googleEmail) {
      user.googleEmail = email;
      modified = true;
    }
    if (modified) {
      await user.save({ validateBeforeSave: false });
    }
  }

  if (!user.isActive) {
    throw new ApiError(401, 'Account has been deactivated. Please contact support.');
  }

  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  return {
    user: user.toJSON(),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}


