import { body } from 'express-validator';

/**
 * Validation rules for user signup.
 */
export const signupRules = [
  body('name')
    .notEmpty()
    .withMessage('Full name is required')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),

  body('phone')
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^\+?[1-9]\d{9,14}$/)
    .withMessage('Invalid phone number format'),

  body('email')
    .optional({ values: 'falsy' })
    .isEmail()
    .withMessage('Invalid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),

  body('role')
    .optional()
    .isIn(['customer', 'helper'])
    .withMessage('Role must be either customer or helper'),
];

/**
 * Validation rules for login.
 */
export const loginRules = [
  body('emailOrPhone')
    .custom((val, { req }) => {
      const value = val || req.body.email || req.body.phone;
      if (!value) {
        throw new Error('Email or phone number is required');
      }
      req.body.emailOrPhone = value;
      return true;
    }),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];


