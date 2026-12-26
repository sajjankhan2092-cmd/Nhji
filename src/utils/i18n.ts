import { useState, useEffect, useCallback } from 'react';
import { AppLanguage } from '../types';

const LANG_KEY = 'bb_app_language';

const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  EN: {
    appTitle: 'BAGH BAKRI',
    subtitle: 'Puli-Jodam Arena',
    onlineLobby: '1v1 Online Lobby',
    offlineMode: 'Pass & Play 1v1',
    playVsAi: 'Play vs AI Computer',
    createRoom: 'Create Friend Room',
    joinRoom: 'Join Friend Room',
    howToPlay: 'Rules & Guide',
    campaign: 'Campaign',
    puzzles: 'Daily Puzzles',
    tournament: 'Tournament',
    tutorial: 'Tutorial',
    dailyStreak: '7-Day Streak',
    rivals: 'Rivals',
    signIn: 'Sign In',
    cloudSynced: 'Cloud Synced',
    syncing: 'Syncing',
    offline: 'Offline',
    startMatch: 'Start Match',
    back: 'Back',
    difficulty: 'Difficulty',
    side: 'Choose Side',
    turnTimer: 'Turn Timer',
    boardVariant: 'Board Variant',
    shareWhatsApp: 'Invite on WhatsApp',
    copyLink: 'Copy Invite Link',
    copied: 'Copied!',
    threatRadar: 'Threat Radar',
    matchReplay: 'Match Replay',
    privacyPolicy: 'Privacy Policy & Terms',
    deleteAccount: 'Delete Account & Data',
  },
  HINGLISH: {
    appTitle: 'BAGH BAKRI',
    subtitle: 'Puli-Jodam Arena',
    onlineLobby: '1v1 Online Lobby',
    offlineMode: 'Offline 1v1 (Pass & Play)',
    playVsAi: 'Computer ke Saath Khelo',
    createRoom: 'Friend Room Banao',
    joinRoom: 'Room Join Karo',
    howToPlay: 'Niyam aur Guide',
    campaign: 'Safar (Boss)',
    puzzles: 'Daily Puzzles',
    tournament: 'Tournament',
    tutorial: 'Sikho',
    dailyStreak: '7-Din Bonus',
    rivals: 'Rivals',
    signIn: 'Sign In',
    cloudSynced: 'Cloud Synced',
    syncing: 'Sync ho raha',
    offline: 'Offline',
    startMatch: 'Match Shuru Karo',
    back: 'Peeche',
    difficulty: 'Level Chuno',
    side: 'Team Chuno',
    turnTimer: 'Chaal Timer',
    boardVariant: 'Board Mode',
    shareWhatsApp: 'WhatsApp Invite Bhejo',
    copyLink: 'Invite Link Copy Karo',
    copied: 'Copy Ho Gaya!',
    threatRadar: 'Threat Radar',
    matchReplay: 'Match Replay',
    privacyPolicy: 'Privacy Policy & Niyam',
    deleteAccount: 'Account & Data Delete Karo',
  },
  HI: {
    appTitle: 'बाघ बकरी',
    subtitle: 'पारंपरिक रणनीति खेल',
    onlineLobby: '1v1 ऑनलाइन लॉबी',
    offlineMode: 'ऑफ़लाइन 1v1 खेलें',
    playVsAi: 'कंप्यूटर के साथ खेलें',
    createRoom: 'प्राइवेट रूम बनाएं',
    joinRoom: 'रूम में जुड़ें',
    howToPlay: 'खेल के नियम',
    campaign: 'अभियान (बॉस)',
    puzzles: 'दैनिक पहेलियाँ',
    tournament: 'टूर्नामेंट',
    tutorial: 'सीखें',
    dailyStreak: '7-दिन इनाम',
    rivals: 'प्रतिद्वंद्वी',
    signIn: 'साइन इन',
    cloudSynced: 'क्लाउड सेव',
    syncing: 'सिंक हो रहा',
    offline: 'ऑफ़लाइन',
    startMatch: 'मैच शुरू करें',
    back: 'वापस',
    difficulty: 'कठिनाई स्तर',
    side: 'पक्ष चुनें',
    turnTimer: 'चाल टाइमर',
    boardVariant: 'बोर्ड प्रकार',
    shareWhatsApp: 'व्हाट्सएप आमंत्रण',
    copyLink: 'लिंक कॉपी करें',
    copied: 'कॉपी हो गया!',
    threatRadar: 'खतरा रडार',
    matchReplay: 'मैच रीप्ले',
    privacyPolicy: 'गोपनीयता नीति और शर्तें',
    deleteAccount: 'खाता और डेटा हटाएं',
  },
  NE: {
    appTitle: 'बाघ चाल',
    subtitle: 'नेपाली रणनीतिक खेल',
    onlineLobby: '1v1 अनलाइन लबी',
    offlineMode: 'अफलाइन 1v1 खेल्नुहोस्',
    playVsAi: 'कम्प्युटरसँग खेल्नुहोस्',
    createRoom: 'कोठा सिर्जना गर्नुहोस्',
    joinRoom: 'कोठामा सामेल हुनुहोस्',
    howToPlay: 'खेलका नियमहरू',
    campaign: 'अभियान (बॉस)',
    puzzles: 'दैनिक पजल',
    tournament: 'प्रतियोगिता',
    tutorial: 'सिक्नुहोस्',
    dailyStreak: '७-दिन बोनस',
    rivals: 'प्रतिद्वन्द्वी',
    signIn: 'साइन इन',
    cloudSynced: 'क्लाउड सुरक्षित',
    syncing: 'सिंक हुँदैछ',
    offline: 'अफलाइन',
    startMatch: 'खेल सुरु गर्नुहोस्',
    back: 'पछाडि',
    difficulty: 'कठिनाई स्तर',
    side: 'पक्ष छान्नुहोस्',
    turnTimer: 'पालो टाइमर',
    boardVariant: 'बोर्ड प्रकार',
    shareWhatsApp: 'व्हाट्सएप निमन्त्रणा',
    copyLink: 'लिङ्क कपी गर्नुहोस्',
    copied: 'कपी भयो!',
    threatRadar: 'खतरा रडार',
    matchReplay: 'खेल रिप्ले',
    privacyPolicy: 'गोपनीयता नीति र सर्तहरू',
    deleteAccount: 'खाता र डेटा मेटाउनुहोस्',
  },
};

export function getSavedLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'EN' || saved === 'HI' || saved === 'HINGLISH' || saved === 'NE') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'HINGLISH';
}

export function setAppLanguage(lang: AppLanguage) {
  try {
    localStorage.setItem(LANG_KEY, lang);
    window.dispatchEvent(new CustomEvent('bb_language_changed', { detail: lang }));
  } catch {
    // ignore
  }
}

export function translate(lang: AppLanguage, key: string): string {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.EN[key] || key;
}

export function useLanguage() {
  const [language, setLanguageState] = useState<AppLanguage>(() => getSavedLanguage());

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<AppLanguage>;
      if (custom.detail) {
        setLanguageState(custom.detail);
      } else {
        setLanguageState(getSavedLanguage());
      }
    };
    window.addEventListener('bb_language_changed', handler);
    return () => window.removeEventListener('bb_language_changed', handler);
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    setAppLanguage(lang);
  }, []);

  const t = useCallback((key: string) => translate(language, key), [language]);

  return { language, setLanguage, t };
}
