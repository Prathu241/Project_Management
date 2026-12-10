export const getTheme = () => localStorage.getItem('ph_theme') || 'dark';
export function applyTheme(t = getTheme()) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem('ph_theme', t);
}
