// Central runtime configuration. Values come from Vite env vars, with safe
// local-development defaults so `npm run dev` works out of the box.
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'
).replace(/\/$/, '');

// Static files (heatmaps, uploads, reports) are served from the API origin,
// outside the /api prefix.
export const SERVER_BASE_URL = API_BASE_URL.replace(/\/api$/, '');

export const APP_NAME = import.meta.env.VITE_APP_NAME || 'CaneGuard AI';
export const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || '';
export const MAX_UPLOAD_MB = 10;
export const MAX_BATCH_FILES = 10;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ACCEPTED_EXTENSIONS = '.jpg,.jpeg,.png,.webp';

// Only languages with real translated strings are listed. Untranslated keys
// fall back to English inside translate(), so offering empty languages here
// would be misleading.
export const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिंदी' },
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Gujarat',
  'Haryana',
  'Karnataka',
  'Madhya Pradesh',
  'Maharashtra',
  'Punjab',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const CROP_VARIETIES = [
  'Co 86032 (Nira)',
  'Co 0238 (Karan 4)',
  'CoM 0265 (Phule 265)',
  'CoLk 94184 (Birendra)',
  'Co 15001',
  'Co 17016',
  'Other / not sure',
];

export const GROWTH_STAGES = [
  'Germination (0–45 days)',
  'Tillering (45–120 days)',
  'Grand Growth (120–240 days)',
  'Maturity (240+ days)',
];
