import type { BuiltinThemeSeed } from './theme.provider';

export const MOTION_EDITIONS = [
  {
    id: 'paper-harbor', header: 'harbor', accent: '#166c72', day: '#edf6f1', night: '#11262e',
    i18n: {
      'zh-CN': { name: '纸上风港', description: '在剪纸海湾里换一篇文章，帆船驶向下一个停靠点。' },
      'zh-TW': { name: '紙上風港', description: '在剪紙海灣裡換一篇文章，帆船駛向下一個停靠點。' },
      en: { name: 'Paper Harbor', description: 'Sail between posts in a layered paper seascape.' },
    },
  },
  {
    id: 'film-arc', header: 'arc', accent: '#b74427', day: '#f3efe7', night: '#22201f',
    i18n: {
      'zh-CN': { name: '日光底片', description: '横向拖动弧形相册，让文章封面在中央定格。' },
      'zh-TW': { name: '日光底片', description: '橫向拖動弧形相簿，讓文章封面在中央定格。' },
      en: { name: 'Film Arc', description: 'Drag the curved contact sheet to bring a cover into focus.' },
    },
  },
  {
    id: 'vinyl-room', header: 'vinyl', accent: '#934019', day: '#f3edda', night: '#24251d',
    i18n: {
      'zh-CN': { name: '黑胶唱片', description: '从曲目表选文章，唱针随篇目移动，唱片静音旋转。' },
      'zh-TW': { name: '黑膠唱片', description: '從曲目表選文章，唱針隨篇目移動，唱片靜音旋轉。' },
      en: { name: 'Vinyl Room', description: 'Choose a post from the track list to move the tonearm on a silent turntable.' },
    },
  },
  {
    id: 'star-atlas', header: 'orbit', accent: '#46449f', day: '#eeeffb', night: '#10142b',
    i18n: {
      'zh-CN': { name: '星图书房', description: '点选星图里的星星，在文章之间连出一条阅读路线。' },
      'zh-TW': { name: '星圖書房', description: '點選星圖裡的星星，在文章之間連出一條閱讀路線。' },
      en: { name: 'Star Atlas', description: 'Select stars on a celestial chart to trace a route through the posts.' },
    },
  },
  {
    id: 'pixel-transit', header: 'metro', accent: '#593694', day: '#f7f0fc', night: '#221932',
    i18n: {
      'zh-CN': { name: '像素列车', description: '每篇文章都是一站，列车穿过像素黄昏，停在选中的站台。' },
      'zh-TW': { name: '像素列車', description: '每篇文章都是一站，列車穿過像素黃昏，停在選中的月台。' },
      en: { name: 'Pixel Transit', description: 'Move a train through a pixel-art sunset, one post per stop.' },
    },
  },
  {
    id: 'airmail', header: 'letters', accent: '#af3434', day: '#f6f2e8', night: '#242324',
    i18n: {
      'zh-CN': { name: '航空信笺', description: '翻阅按日期排列的信件，纸飞机飞过邮戳，信封随之展开。' },
      'zh-TW': { name: '航空信箋', description: '翻閱按日期排列的信件，紙飛機飛過郵戳，信封隨之展開。' },
      en: { name: 'Air Mail', description: 'Browse dated letters as an envelope opens and a paper plane flies past the postmark.' },
    },
  },
] as const;

export function motionThemes(shared: unknown[]): BuiltinThemeSeed[] {
  return MOTION_EDITIONS.map(({ id, header, accent, day, night, i18n }) => ({
    themeId: id, ...i18n['zh-CN'], author: 'Mereith', version: '2.0.0', builtin: true, active: false,
    manifest: {
      category: 'motion', tags: ['motion', header, 'i18n'], supportsDark: true,
      layout: { shell: 'motion', header }, i18n,
      previewColor: accent, previewBg: day, previewCard: '#ffffff',
      configSchema: [...shared, {
        key: 'motion', label: '首页动效', labelTw: '首頁動效', labelEn: 'Homepage animation',
        type: 'boolean', default: true,
      }],
    },
    config: {
      centeredLayout: false, codeTheme: 'default', fontFamily: '', accentColor: accent,
      articleSize: 18, articleLeading: 1.6, motion: true,
    },
    customCss: `html:not(.dark) body { background: ${day}; }
html.dark body { background: ${night}; }`,
    customHead: '', customScript: '',
  }));
}
