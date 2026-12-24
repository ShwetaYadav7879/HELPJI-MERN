import * as authService from '../services/authService.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';

/**
 * POST /api/auth/signup
 * Create a new user account.
 */
const signup = asyncHandler(async (req, res) => {
  const result = await authService.signup(req.body);

  // Set refresh token in HTTP-only cookie
  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: req.secure,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return new ApiResponse(201, {
    user: result.user,
    accessToken: result.accessToken,
  }, 'Account created successfully').send(res);
});

/**
 * POST /api/auth/login
 * Authenticate user and return tokens.
 */
const login = asyncHandler(async (req, res) => {
  const emailOrPhone = req.body.emailOrPhone || req.body.email || req.body.phone;
  const { password } = req.body;
  const result = await authService.login(emailOrPhone, password);

  // Set refresh token in HTTP-only cookie
  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: req.secure,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return new ApiResponse(200, {
    user: result.user,
    accessToken: result.accessToken,
    tokens: {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  }, 'Login successful').send(res);
});

/**
 * POST /api/auth/refresh-token
 * Get new access token using refresh token.
 */
const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  const tokens = await authService.refreshAuthToken(token);

  // Update the HTTP-only cookie with new refresh token
  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: req.secure,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return new ApiResponse(200, {
    accessToken: tokens.accessToken,
  }, 'Token refreshed successfully').send(res);
});

/**
 * POST /api/auth/logout
 * Invalidate refresh token.
 */
const logout = asyncHandler(async (req, res) => {
  // req.user is set by auth middleware
  if (req.user?._id) {
    await authService.logout(req.user._id);
  }

  // Clear refresh token cookie
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: req.secure,
    sameSite: 'strict',
  });

  return new ApiResponse(200, null, 'Logged out successfully').send(res);
});

/**
 * POST /api/auth/firebase-google
 * Authenticate with Firebase Google ID token.
 */
const firebaseGoogle = asyncHandler(async (req, res) => {
  const { idToken, role } = req.body;
  const result = await authService.firebaseGoogleLogin(idToken, role);

  // Set refresh token in HTTP-only cookie
  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: req.secure,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return new ApiResponse(200, {
    user: result.user,
    accessToken: result.accessToken,
  }, 'Google sign-in successful').send(res);
});

export {
  signup,
  login,
  firebaseGoogle,
  refreshToken,
  logout,
};


