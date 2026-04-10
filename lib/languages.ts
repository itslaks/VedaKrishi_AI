// Language type definitions — shared between client and server components

export type LanguageCode =
  | 'en' | 'hi' | 'ta' | 'te' | 'kn' | 'ml'
  | 'bn' | 'mr' | 'gu' | 'pa' | 'or' | 'as'
  | 'de' | 'fr' | 'es'

export interface SupportedLanguage {
  code: LanguageCode
  name: string
  nativeName: string
  flag: string
  group: 'indian' | 'international'
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  // Indian Languages
  { code: 'en', name: 'English',   nativeName: 'English',    flag: '🌐', group: 'indian' },
  { code: 'hi', name: 'Hindi',     nativeName: 'हिन्दी',      flag: '🇮🇳', group: 'indian' },
  { code: 'ta', name: 'Tamil',     nativeName: 'தமிழ்',       flag: '🇮🇳', group: 'indian' },
  { code: 'te', name: 'Telugu',    nativeName: 'తెలుగు',      flag: '🇮🇳', group: 'indian' },
  { code: 'kn', name: 'Kannada',   nativeName: 'ಕನ್ನಡ',       flag: '🇮🇳', group: 'indian' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം',      flag: '🇮🇳', group: 'indian' },
  { code: 'bn', name: 'Bengali',   nativeName: 'বাংলা',        flag: '🇮🇳', group: 'indian' },
  { code: 'mr', name: 'Marathi',   nativeName: 'मराठी',        flag: '🇮🇳', group: 'indian' },
  { code: 'gu', name: 'Gujarati',  nativeName: 'ગુજરાતી',      flag: '🇮🇳', group: 'indian' },
  { code: 'pa', name: 'Punjabi',   nativeName: 'ਪੰਜਾਬੀ',       flag: '🇮🇳', group: 'indian' },
  { code: 'or', name: 'Odia',      nativeName: 'ଓଡ଼ିଆ',        flag: '🇮🇳', group: 'indian' },
  { code: 'as', name: 'Assamese',  nativeName: 'অসমীয়া',       flag: '🇮🇳', group: 'indian' },
  // International Languages
  { code: 'de', name: 'German',    nativeName: 'Deutsch',     flag: '🇩🇪', group: 'international' },
  { code: 'fr', name: 'French',    nativeName: 'Français',    flag: '🇫🇷', group: 'international' },
  { code: 'es', name: 'Spanish',   nativeName: 'Español',     flag: '🇪🇸', group: 'international' },
]
