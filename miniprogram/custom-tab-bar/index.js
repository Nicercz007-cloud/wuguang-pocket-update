Component({
    options: {
        styleIsolation: 'apply-shared',
    },

    data: {
        selected: 0,
        styleVars: '',
        list: [
            { key: 'today', text: '今日', path: '/pages/index/index' },
            { key: 'food', text: '美食', path: '/pages/food/food' },
            { key: 'plan', text: '计划', path: '/pages/plan/plan' },
            { key: 'me', text: '我的', path: '/pages/profile/profile' },
        ],
    },

    methods: {
        onTap(event) {
            const index = Number(event.currentTarget.dataset.index);
            const path = event.currentTarget.dataset.path;
            if (index === this.data.selected) {
                return;
            }
            wx.switchTab({
                url: path,
                fail() {
                    wx.showToast({ title: '页面暂不可用', icon: 'none' });
                },
            });
        },
    },
});
