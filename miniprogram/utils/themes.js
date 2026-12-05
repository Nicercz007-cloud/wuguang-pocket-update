/**
 * 背景主题：内置 6 套，浅色 5 套 + 深色 1 套，也支持用户自己选一张相册照片。
 */

const LIGHT_BASE = {
    card: 'rgba(255, 255, 255, 0.86)',
    cardStrong: '#FFFFFF',
    ink: '#2C2825',
    ink2: '#6C635E',
    ink3: '#A79E9A',
    line: 'rgba(44, 40, 37, 0.08)',
    shadow: '0 10rpx 30rpx rgba(120, 84, 62, 0.08)',
    tabBg: 'rgba(255, 255, 255, 0.94)',
    track: 'rgba(44, 40, 37, 0.08)',
    dark: false,
};

const DARK_BASE = {
    card: 'rgba(255, 255, 255, 0.09)',
    cardStrong: '#242836',
    ink: '#F3F0EB',
    ink2: 'rgba(243, 240, 235, 0.72)',
    ink3: 'rgba(243, 240, 235, 0.44)',
    line: 'rgba(255, 255, 255, 0.10)',
    shadow: '0 10rpx 34rpx rgba(0, 0, 0, 0.38)',
    tabBg: 'rgba(28, 31, 42, 0.96)',
    track: 'rgba(255, 255, 255, 0.10)',
    dark: true,
};

const THEMES = [
    {
        key: 'cream',
        name: '晨雾奶白',
        desc: '温柔到不刺眼',
        bg1: '#FFF8F2',
        bg2: '#FFE4D2',
        accent: '#F2703F',
        accentSoft: 'rgba(242, 112, 63, 0.13)',
        dark: false,
    },
    {
        key: 'mint',
        name: '薄荷苏打',
        desc: '清爽，像刚洗完脸',
        bg1: '#F1FBF6',
        bg2: '#D6F0E4',
        accent: '#22936F',
        accentSoft: 'rgba(34, 147, 111, 0.13)',
        dark: false,
    },
    {
        key: 'sky',
        name: '晴空盐系',
        desc: '安静，专注的时候用',
        bg1: '#F3F8FF',
        bg2: '#D9E7FF',
        accent: '#3568D4',
        accentSoft: 'rgba(53, 104, 212, 0.13)',
        dark: false,
    },
    {
        key: 'sakura',
        name: '樱花汽水',
        desc: '一点点甜',
        bg1: '#FFF6F9',
        bg2: '#FFDBE8',
        accent: '#D9538A',
        accentSoft: 'rgba(217, 83, 138, 0.13)',
        dark: false,
    },
    {
        key: 'sand',
        name: '燕麦拿铁',
        desc: '纸感，适合写字',
        bg1: '#FBF6EE',
        bg2: '#EDDFC8',
        accent: '#A9762F',
        accentSoft: 'rgba(169, 118, 47, 0.14)',
        dark: false,
    },
    {
        key: 'night',
        name: '深夜书房',
        desc: '夜里不刺眼',
        bg1: '#15161D',
        bg2: '#2A3044',
        accent: '#97A4FF',
        accentSoft: 'rgba(151, 164, 255, 0.16)',
        dark: true,
    },
];

function getTheme(key) {
    for (let i = 0; i < THEMES.length; i += 1) {
        if (THEMES[i].key === key) {
            return THEMES[i];
        }
    }
    return THEMES[0];
}

function resolve(key) {
    const theme = getTheme(key);
    const base = theme.dark ? DARK_BASE : LIGHT_BASE;
    return {
        key: theme.key,
        name: theme.name,
        bg1: theme.bg1,
        bg2: theme.bg2,
        accent: theme.accent,
        accentSoft: theme.accentSoft,
        dark: theme.dark,
        card: base.card,
        cardStrong: base.cardStrong,
        ink: base.ink,
        ink2: base.ink2,
        ink3: base.ink3,
        line: base.line,
        shadow: base.shadow,
        tabBg: base.tabBg,
        track: base.track,
    };
}

function styleOf(key) {
    const t = resolve(key);
    return [
        '--bg1:' + t.bg1,
        '--bg2:' + t.bg2,
        '--accent:' + t.accent,
        '--accent-soft:' + t.accentSoft,
        '--card:' + t.card,
        '--card-strong:' + t.cardStrong,
        '--ink:' + t.ink,
        '--ink2:' + t.ink2,
        '--ink3:' + t.ink3,
        '--line:' + t.line,
        '--shadow:' + t.shadow,
        '--tab-bg:' + t.tabBg,
        '--track:' + t.track,
    ].join(';') + ';';
}

/** 状态栏文字颜色跟随背景深浅 */
function applySystemBar(key) {
    const t = resolve(key);
    try {
        wx.setNavigationBarColor({
            frontColor: t.dark ? '#ffffff' : '#000000',
            backgroundColor: t.bg1,
            animation: { duration: 200, timingFunc: 'easeIn' },
        });
    } catch (error) {
        // 部分环境不支持，忽略即可
    }
}

module.exports = {
    THEMES: THEMES,
    getTheme: getTheme,
    resolve: resolve,
    styleOf: styleOf,
    applySystemBar: applySystemBar,
};
