App({
    globalData: {
        appName: '物光口袋',
        statusBarHeight: 20,
        navBarHeight: 44,
    },

    onLaunch() {
        let info = {};
        try {
            info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
        } catch (error) {
            info = {};
        }
        const statusBarHeight = info.statusBarHeight || 20;
        this.globalData.statusBarHeight = statusBarHeight;

        try {
            const menu = wx.getMenuButtonBoundingClientRect();
            if (menu && menu.height) {
                this.globalData.navBarHeight = (menu.top - statusBarHeight) * 2 + menu.height;
            }
        } catch (error) {
            this.globalData.navBarHeight = 44;
        }
    },
});
