const store = require('../../utils/store');
const themesUtil = require('../../utils/themes');

Page({
    data: {
        themeStyle: '',
        dark: false,
        themes: [],
        currentKey: 'cream',
        bgImage: '',
    },

    onLoad() {
        this.refresh();
    },

    refresh() {
        const profile = store.getProfile();
        const theme = themesUtil.resolve(profile.theme);
        themesUtil.applySystemBar(profile.theme);
        this.setData({
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: theme.dark,
            currentKey: profile.theme,
            bgImage: profile.bgImage || '',
            themes: themesUtil.THEMES.map((item) => ({
                key: item.key,
                name: item.name,
                desc: item.desc,
                bg1: item.bg1,
                bg2: item.bg2,
                accent: item.accent,
                on: item.key === profile.theme,
            })),
        });
    },

    onPickTheme(event) {
        const key = event.currentTarget.dataset.key;
        store.saveProfile({ theme: key });
        this.refresh();
    },

    onPickPhoto() {
        wx.chooseMedia({
            count: 1,
            mediaType: ['image'],
            sizeType: ['compressed'],
            success: (res) => {
                if (!res.tempFiles || !res.tempFiles.length) {
                    return;
                }
                const tempPath = res.tempFiles[0].tempFilePath;
                let saved = tempPath;
                try {
                    saved = wx.getFileSystemManager().saveFileSync(tempPath);
                } catch (error) {
                    saved = tempPath;
                }
                const profile = store.getProfile();
                if (profile.bgImage && profile.bgImage !== saved) {
                    try {
                        wx.getFileSystemManager().unlink({ filePath: profile.bgImage, success() {}, fail() {} });
                    } catch (error) {
                        // 忽略
                    }
                }
                store.saveProfile({ bgImage: saved });
                this.refresh();
                wx.showToast({ title: '背景换好了' });
            },
            fail() {
                // 用户取消
            },
        });
    },

    onClearPhoto() {
        const profile = store.getProfile();
        if (profile.bgImage) {
            try {
                wx.getFileSystemManager().unlink({ filePath: profile.bgImage, success() {}, fail() {} });
            } catch (error) {
                // 忽略
            }
        }
        store.saveProfile({ bgImage: '' });
        this.refresh();
    },
});
