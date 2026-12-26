/**
 * Client-side form validation helpers for Phase 1 UI forms.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s\-()]{8,15}$/;

export function validateEmail(email) {
  const value = (email || '').trim();
  if (!value) return 'Email address is required.';
  if (!EMAIL_REGEX.test(value)) return 'Enter a valid email address.';
  return '';
}

export function validatePassword(password, { minLength = 8 } = {}) {
  const value = password || '';
  if (!value) return 'Password is required.';
  if (value.length < minLength) return `Password must be at least ${minLength} characters.`;
  return '';
}

export function validateRequired(value, label = 'This field') {
  if (!value || !String(value).trim()) return `${label} is required.`;
  return '';
}

export function validatePhone(phone) {
  const value = (phone || '').trim();
  if (!value) return 'Phone number is required.';
  if (!PHONE_REGEX.test(value)) return 'Enter a valid phone number.';
  return '';
}

export function validateImageFile(file, { maxSizeMB = 8 } = {}) {
  if (!file) return 'Please choose an image file.';
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (!allowed.includes(file.type)) {
    return 'Unsupported format. Please upload JPG, PNG, or WebP.';
  }
  if (file.size > maxSizeMB * 1024 * 1024) {
    return `File is too large. Maximum size is ${maxSizeMB} MB.`;
  }
  return '';
}
