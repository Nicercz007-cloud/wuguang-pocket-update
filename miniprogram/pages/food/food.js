const store = require('../../utils/store');
const dateUtil = require('../../utils/date');
const themesUtil = require('../../utils/themes');

const SLOTS = [
    { key: 'breakfast', label: '早餐', initial: '早' },
    { key: 'lunch', label: '午餐', initial: '午' },
    { key: 'dinner', label: '晚餐', initial: '晚' },
    { key: 'snack', label: '加餐', initial: '加' },
];

function slotOfNow() {
    const now = dateUtil.nowMinutes();
    if (now < 600) {
        return 'breakfast';
    }
    if (now < 840) {
        return 'lunch';
    }
    if (now < 1020) {
        return 'snack';
    }
    if (now < 1260) {
        return 'dinner';
    }
    return 'snack';
}

function slotLabel(key) {
    for (let i = 0; i < SLOTS.length; i += 1) {
        if (SLOTS[i].key === key) {
            return SLOTS[i].label;
        }
    }
    return '一餐';
}

Page({
    data: {
        statusBarHeight: 20,
        navBarHeight: 44,
        themeStyle: '',
        dark: false,
        bgImage: '',
        hasStage: false,
        slots: SLOTS,
        groups: [],
        total: 0,
        weekCount: 0,
        todayCount: 0,
        showSheet: false,
        form: {
            image: '',
            title: '',
            slot: 'lunch',
            rating: 3,
            note: '',
        },
        ratingDots: [1, 2, 3, 4, 5],
    },

    onLoad() {
        const app = getApp();
        this.setData({
            statusBarHeight: app.globalData.statusBarHeight,
            navBarHeight: app.globalData.navBarHeight,
            form: Object.assign({}, this.data.form, { slot: slotOfNow() }),
        });
    },

    onShow() {
        this.syncBar();
        this.refresh();
    },

    syncBar() {
        if (typeof this.getTabBar !== 'function') {
            return;
        }
        const bar = this.getTabBar();
        if (!bar) {
            return;
        }
        const profile = store.getProfile();
        bar.setData({ selected: 1, styleVars: themesUtil.styleOf(profile.theme) });
    },

    refresh() {
        const profile = store.getProfile();
        const meals = store.getMeals();
        const today = dateUtil.todayKey();
        const map = {};
        meals.forEach((meal) => {
            const key = meal.dateKey || today;
            if (!map[key]) {
                map[key] = [];
            }
            map[key].push(meal);
        });
        const groups = Object.keys(map)
            .sort()
            .reverse()
            .map((key) => ({
                key: key,
                label: dateUtil.prettyDate(key),
                sub: dateUtil.weekLabel(key),
                items: map[key].map((meal) => ({
                    id: meal.id,
                    title: meal.title,
                    note: meal.note,
                    image: meal.image,
                    rating: meal.rating || 0,
                    stars: [1, 2, 3, 4, 5].map((value) => ({ value: value, on: value <= (meal.rating || 0) })),
                    slotLabel: slotLabel(meal.slot),
                    timeText: dateUtil.hhmmOf(new Date(meal.createdAt).getHours() * 60 + new Date(meal.createdAt).getMinutes()),
                })),
            }));

        const weekStart = dateUtil.weekDays(today)[0].key;
        let weekCount = 0;
        let todayCount = 0;
        meals.forEach((meal) => {
            const key = meal.dateKey || today;
            if (key >= weekStart) {
                weekCount += 1;
            }
            if (key === today) {
                todayCount += 1;
            }
        });

        this.setData({
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: themesUtil.resolve(profile.theme).dark,
            bgImage: profile.bgImage || '',
            hasStage: !!profile.stage,
            groups: groups,
            total: meals.length,
            weekCount: weekCount,
            todayCount: todayCount,
        });
    },

    onOpenSheet(event) {
        const slot = event.currentTarget.dataset.slot || slotOfNow();
        this.setData({
            showSheet: true,
            form: {
                image: '',
                title: '',
                slot: slot,
                rating: 3,
                note: '',
            },
        });
    },

    onCloseSheet() {
        this.setData({ showSheet: false });
    },

    onPickImage() {
        wx.chooseMedia({
            count: 1,
            mediaType: ['image'],
            sizeType: ['compressed'],
            success: (res) => {
                if (res.tempFiles && res.tempFiles.length) {
                    this.setData({ 'form.image': res.tempFiles[0].tempFilePath });
                }
            },
            fail() {
                // 用户取消，忽略
            },
        });
    },

    onClearImage() {
        this.setData({ 'form.image': '' });
    },

    onTitleInput(event) {
        this.setData({ 'form.title': event.detail.value });
    },

    onNoteInput(event) {
        this.setData({ 'form.note': event.detail.value });
    },

    onSlotTap(event) {
        this.setData({ 'form.slot': event.currentTarget.dataset.key });
    },

    onRatingTap(event) {
        this.setData({ 'form.rating': Number(event.currentTarget.dataset.value) });
    },

    onSaveMeal() {
        const form = this.data.form;
        const title = String(form.title || '').trim();
        if (!title) {
            wx.showToast({ title: '这顿吃了什么？', icon: 'none' });
            return;
        }
        const now = new Date();
        store.addMeal({
            dateKey: dateUtil.todayKey(),
            slot: form.slot,
            title: title,
            rating: form.rating,
            note: form.note,
            image: form.image,
            createdAt: now.getTime(),
        });
        this.setData({ showSheet: false });
        wx.showToast({ title: '记下了' });
        this.refresh();
    },

    onRemoveMeal(event) {
        const id = event.currentTarget.dataset.id;
        wx.showModal({
            title: '删掉这条记录？',
            content: '照片也会一起删掉。',
            confirmText: '删掉',
            confirmColor: '#D9534F',
            success: (res) => {
                if (res.confirm) {
                    store.removeMeal(id);
                    this.refresh();
                }
            },
        });
    },

    onPreview(event) {
        const src = event.currentTarget.dataset.src;
        if (!src) {
            return;
        }
        wx.previewImage({ urls: [src], current: src });
    },

    onGoToday() {
        wx.switchTab({ url: '/pages/index/index' });
    },

    noop() {},
});
