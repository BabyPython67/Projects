// Zentrale Versions- und Speicher-Konstanten für TAUPUNKT
export const GAME_ID = 'taupunkt-gemini';
export const GAME_TITLE = 'TAUPUNKT';
export const GAME_VERSION = '0.3.0';
export const SAVE_SCHEMA_VERSION = 2;

export const STORAGE_KEYS = {
  save: `${GAME_ID}:save`,
  audioChoices: `${GAME_ID}:audio-choices`,
  settings: `${GAME_ID}:settings`,
  pwaDismissed: `${GAME_ID}:pwa-tip-dismissed`,
};
