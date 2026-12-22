// Public showcase order only. Never change activation or the order of installed themes.
const featured = [
  'vanblog-v2',
  'pixel-transit',
  'vinyl-room',
  'photo-journal',
  'paper-harbor',
  'star-atlas',
  'film-arc',
  'airmail',
];

export function showcaseOrder(themes, getId) {
  const rank = new Map(featured.map((id, index) => [id, index]));
  const position = theme => rank.get(getId(theme)) ?? featured.length;
  return [...themes].sort((a, b) => position(a) - position(b));
}
