const themeKey = '2027-os-theme'

export function initAppearance(button, icon, onLayout, toast) {
  const root = document.documentElement
  const themeColor = document.querySelector('meta[name="theme-color"]')
  function apply(theme) {
    const dark = theme === 'meridian'
    root.dataset.theme = dark ? 'meridian' : 'strata'
    themeColor.content = dark ? '#091016' : '#f4f7fc'
    button.innerHTML = icon(dark ? 'sun' : 'moon', 20)
    button.title = dark ? 'Switch to Strata light mode' : 'Switch to Meridian dark mode'
    button.setAttribute('aria-label', button.title)
    onLayout()
  }
  apply(root.dataset.theme)
  button.onclick = () => {
    apply(root.dataset.theme === 'strata' ? 'meridian' : 'strata')
    try {
      localStorage.setItem(themeKey, root.dataset.theme)
    } catch {
      toast('Appearance changed for this visit. Browser storage is unavailable.')
    }
  }
  window.addEventListener('storage', event => {
    if (event.key === themeKey || event.key === null) apply(event.newValue)
  })
}
