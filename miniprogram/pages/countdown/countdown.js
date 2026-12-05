const store = require('../../utils/store');
const dateUtil = require('../../utils/date');
const themesUtil = require('../../utils/themes');
const cdUtil = require('../../utils/countdowns');

Page({
    data: {
        themeStyle: '',
        dark: false,
        items: [],
        empty: true,
        showSheet: false,
        editing: false,
        form: {
            id: '',
            title: '',
            dateKey: '',
            time: '',
            startKey: '',
        },
        colors: cdUtil.PALETTE,
        hint: '',
        ideas: [],
    },

    timer: null,

    onLoad() {
        this.setData({
            ideas: [
                { title: '生日', ahead: 30 },
                { title: '考试', ahead: 14 },
                { title: '发工资', ahead: 7 },
                { title: '年假', ahead: 60 },
            ],
        });
        this.refresh(true);
    },

    onShow() {
        this.refresh(false);
        this.startTicker();
    },

    onHide() {
        this.stopTicker();
    },

    onUnload() {
        this.stopTicker();
    },

    startTicker() {
        this.stopTicker();
        this.timer = setInterval(() => {
            this.tick();
        }, 1000);
    },

    stopTicker() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    },

    /** 每秒只更新数字，不重建整个列表，避免闪烁 */
    tick() {
        const list = this.data.items;
        if (!list.length) {
            return;
        }
        const now = Date.now();
        const raw = store.getCountdowns();
        const views = cdUtil.viewAll(raw, now);
        this.setData({ items: views });
    },

    refresh(resetForm) {
        const profile = store.getProfile();
        const theme = themesUtil.resolve(profile.theme);
        const views = cdUtil.viewAll(store.getCountdowns(), Date.now());

        const patch = {
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: theme.dark,
            items: views,
            empty: views.length === 0,
        };

        if (resetForm) {
            patch.form = cdUtil.draft(dateUtil.todayKey());
            patch.hint = this.hintOf(views.length);
        }
        themesUtil.applySystemBar(profile.theme);
        this.setData(patch);
    },

    hintOf(count) {
        if (count === 0) {
            return '生日、考试、还房贷、见一个人——离那天还有多久，放在这儿就会自己走。';
        }
        if (count === 1) {
            return '再添一个也不挤，到期的会自己沉到下面去。';
        }
        return '点卡片可以改，长按可以删。';
    },

    /* ---------- 新建 / 编辑 ---------- */

    onOpenNew() {
        this.setData({
            showSheet: true,
            editing: false,
            form: cdUtil.draft(dateUtil.todayKey()),
        });
    },

    onUseIdea(event) {
        const index = Number(event.currentTarget.dataset.index);
        const idea = this.data.ideas[index];
        if (!idea) {
            return;
        }
        const today = dateUtil.todayKey();
        this.setData({
            showSheet: true,
            editing: false,
            form: {
                id: '',
                title: idea.title,
                dateKey: dateUtil.addDays(today, idea.ahead),
                time: '',
                startKey: today,
            },
        });
    },

    onEditItem(event) {
        const id = event.currentTarget.dataset.id;
        let target = null;
        store.getCountdowns().forEach((item) => {
            if (item.id === id) {
                target = item;
            }
        });
        if (!target) {
            return;
        }
        this.setData({
            showSheet: true,
            editing: true,
            form: {
                id: target.id,
                title: target.title || '',
                dateKey: target.dateKey || '',
                time: target.time || '',
                startKey: target.startKey || '',
            },
        });
    },

    onCloseSheet() {
        this.setData({ showSheet: false });
    },

    onTitleInput(event) {
        this.setData({ 'form.title': event.detail.value });
    },

    onDateChange(event) {
        this.setData({ 'form.dateKey': event.detail.value });
    },

    onTimeChange(event) {
        this.setData({ 'form.time': event.detail.value });
    },

    onClearTime() {
        this.setData({ 'form.time': '' });
    },

    onStartChange(event) {
        this.setData({ 'form.startKey': event.detail.value });
    },

    onSave() {
        const form = this.data.form;
        const title = String(form.title || '').trim();
        if (!title) {
            wx.showToast({ title: '给这个日子起个名', icon: 'none' });
            return;
        }
        if (!form.dateKey) {
            wx.showToast({ title: '选一个日期', icon: 'none' });
            return;
        }
        store.upsertCountdown({
            id: form.id || '',
            title: title,
            dateKey: form.dateKey,
            time: form.time || '',
            startKey: form.startKey || dateUtil.todayKey(),
        });
        this.setData({ showSheet: false });
        wx.showToast({ title: form.id ? '改好了' : '记下了' });
        this.refresh(false);
    },

    onRemove() {
        const id = this.data.form.id;
        if (!id) {
            return;
        }
        wx.showModal({
            title: '删掉这个倒计时？',
            content: '删了就不显示在今日页了。',
            confirmText: '删掉',
            confirmColor: '#D9534F',
            success: (res) => {
                if (res.confirm) {
                    store.removeCountdown(id);
                    this.setData({ showSheet: false });
                    this.refresh(false);
                }
            },
        });
    },

    onLongPress(event) {
        const id = event.currentTarget.dataset.id;
        wx.showActionSheet({
            itemList: ['改一下', '删掉'],
            success: (res) => {
                if (res.tapIndex === 0) {
                    this.onEditItem({ currentTarget: { dataset: { id: id } } });
                } else if (res.tapIndex === 1) {
                    wx.showModal({
                        title: '删掉这个倒计时？',
                        confirmText: '删掉',
                        confirmColor: '#D9534F',
                        success: (modal) => {
                            if (modal.confirm) {
                                store.removeCountdown(id);
                                this.refresh(false);
                            }
                        },
                    });
                }
            },
            fail() {},
        });
    },

    onToastHint() {
        wx.showToast({ title: this.data.hint, icon: 'none', duration: 2400 });
    },
});
