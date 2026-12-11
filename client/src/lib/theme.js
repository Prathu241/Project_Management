const THEME_KEY = 'ph_theme_mode_v2';

export const getTheme = () => localStorage.getItem(THEME_KEY) || 'dark';
export function applyTheme(t = getTheme()) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem(THEME_KEY, t);
}
