// surface: texture set. color: sRGB tint. metal and rough multiply the texture channels.
export const materials = {
  oak: { surface: 'wood', color: '#c08a55', metal: 0, rough: 0.95 },
  walnut: { surface: 'wood', color: '#7d5136', metal: 0, rough: 0.85 },
  iron: { surface: 'forged', color: '#6d6f72', metal: 0.85, rough: 0.9 },
  steel: { surface: 'brushed', color: '#c3c8cb', metal: 1, rough: 0.75 },
  gunmetal: { surface: 'brushed', color: '#6a737b', metal: 0.9, rough: 0.95 },
  brass: { surface: 'brushed', color: '#f2c268', metal: 1, rough: 0.6 },
  copper: { surface: 'brushed', color: '#d98a62', metal: 1, rough: 0.6 },
  gold: { surface: 'plain', color: '#ffd873', metal: 1, rough: 0.45 },
  red: { surface: 'paint', color: '#c23a2b', metal: 0, rough: 0.8 },
  yellow: { surface: 'paint', color: '#e9ae2f', metal: 0, rough: 0.85 },
  cream: { surface: 'paint', color: '#e7e0cc', metal: 0, rough: 0.85 },
  navy: { surface: 'paint', color: '#35506b', metal: 0, rough: 0.8 },
  teal: { surface: 'paint', color: '#3f7f7a', metal: 0, rough: 0.8 },
  charcoal: { surface: 'paint', color: '#3a4044', metal: 0, rough: 0.9 },
  stone: { surface: 'stone', color: '#b7b1a3', metal: 0, rough: 1 },
  sandstone: { surface: 'stone', color: '#d1b78c', metal: 0, rough: 1 },
  slate: { surface: 'stone', color: '#646b72', metal: 0, rough: 0.95 },
  rubber: { surface: 'plain', color: '#2a2c2e', metal: 0, rough: 1 },
  ivory: { surface: 'plain', color: '#efe8d6', metal: 0, rough: 0.7 },
  ink: { surface: 'plain', color: '#1d2224', metal: 0, rough: 0.8 },
  velvet: { surface: 'plain', color: '#7b2331', metal: 0, rough: 1 },
  rope: { surface: 'plain', color: '#c9a878', metal: 0, rough: 1 },
  glowGreen: { color: '#46e08a', metal: 0, rough: 0.5, glow: 2.2 },
  glowRed: { color: '#ff4a36', metal: 0, rough: 0.5, glow: 2.2 },
  glowCyan: { color: '#59dcf5', metal: 0, rough: 0.5, glow: 2.4 },
  glowAmber: { color: '#ffb340', metal: 0, rough: 0.5, glow: 2 }
}
export const linear = (hex) =>
  [1, 3, 5].map((i) => {
    const x = parseInt(hex.slice(i, i + 2), 16) / 255
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
