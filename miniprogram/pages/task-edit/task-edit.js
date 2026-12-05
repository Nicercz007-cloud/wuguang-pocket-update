const store = require('../../utils/store');
const dateUtil = require('../../utils/date');
const themesUtil = require('../../utils/themes');
const stagesUtil = require('../../utils/stages');

Page({
    data: {
        mode: 'create',
        id: '',
        themeStyle: '',
        dark: false,
        categories: [],
        category: 'study',
        title: '',
        note: '',
        repeat: 'daily',
        hasTime: true,
        start: '08:00',
        end: '08:30',
        weekdays: [],
        date: '',
        everyMinutes: 120,
        windowStart: '08:00',
        windowEnd: '22:00',
        repeatOptions: [
            { key: 'daily', label: '每天' },
            { key: 'weekday', label: '工作日' },
            { key: 'weekly', label: '每周几' },
            { key: 'once', label: '仅一次' },
            { key: 'interval', label: '每隔一段' },
        ],
        weekdayOptions: [
            { value: 1, label: '一', on: false },
            { value: 2, label: '二', on: false },
            { value: 3, label: '三', on: false },
            { value: 4, label: '四', on: false },
            { value: 5, label: '五', on: false },
            { value: 6, label: '六', on: false },
            { value: 0, label: '日', on: false },
        ],
        intervalOptions: [
            { value: 60, label: '1 小时' },
            { value: 120, label: '2 小时' },
            { value: 180, label: '3 小时' },
            { value: 240, label: '4 小时' },
        ],
        saving: false,
    },

    onLoad(query) {
        const profile = store.getProfile();
        const stage = stagesUtil.getStage(profile.stage);
        const today = dateUtil.todayKey();
        const patch = {
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: themesUtil.resolve(profile.theme).dark,
            categories: stagesUtil.CATEGORIES,
            date: query.date || today,
            category: query.category || (stage && stage.key === 'work' ? 'work' : 'study'),
        };

        if (query.once === '1') {
            patch.repeat = 'once';
        }

        if (query.hour !== undefined && query.hour !== '') {
            const hour = Number(query.hour);
            if (!isNaN(hour) && hour >= 0 && hour <= 23) {
                patch.hasTime = true;
                patch.start = dateUtil.pad2(hour) + ':00';
                patch.end = dateUtil.pad2(Math.min(23, hour + 1)) + ':00';
            }
        }

        if (query.id) {
            const task = store.getTask(query.id);
            if (task) {
                patch.mode = 'edit';
                patch.id = task.id;
                patch.title = task.title || '';
                patch.note = task.note || '';
                patch.category = task.category || 'study';
                patch.repeat = task.repeat || 'daily';
                patch.start = task.start || '';
                patch.end = task.end || '';
                patch.hasTime = !!(task.start || task.end);
                patch.weekdays = task.weekdays || [];
                patch.date = task.date || today;
                patch.everyMinutes = task.everyMinutes || 120;
                patch.windowStart = task.windowStart || '08:00';
                patch.windowEnd = task.windowEnd || '22:00';
            }
        }

        themesUtil.applySystemBar(profile.theme);
        wx.setNavigationBarTitle({ title: patch.mode === 'edit' ? '编辑这件小事' : '添加一件小事' });
        this.setData(patch);
        this.syncWeekdays();
    },

    syncWeekdays() {
        const selected = this.data.weekdays || [];
        this.setData({
            weekdayOptions: this.data.weekdayOptions.map((item) => ({
                value: item.value,
                label: item.label,
                on: selected.indexOf(item.value) > -1,
            })),
        });
    },

    onCategoryTap(event) {
        this.setData({ category: event.currentTarget.dataset.key });
    },

    onRepeatTap(event) {
        const key = event.currentTarget.dataset.key;
        const patch = { repeat: key };
        if (key === 'interval') {
            patch.hasTime = false;
        }
        this.setData(patch);
    },

    onWeekdayTap(event) {
        const value = Number(event.currentTarget.dataset.value);
        const list = this.data.weekdays.slice();
        const index = list.indexOf(value);
        if (index > -1) {
            list.splice(index, 1);
        } else {
            list.push(value);
        }
        this.setData({ weekdays: list });
        this.syncWeekdays();
    },

    onStartChange(event) {
        this.setData({ start: event.detail.value });
    },

    onEndChange(event) {
        this.setData({ end: event.detail.value });
    },

    onDateChange(event) {
        this.setData({ date: event.detail.value });
    },

    onWindowStartChange(event) {
        this.setData({ windowStart: event.detail.value });
    },

    onWindowEndChange(event) {
        this.setData({ windowEnd: event.detail.value });
    },

    onTitleInput(event) {
        this.setData({ title: event.detail.value });
    },

    onNoteInput(event) {
        this.setData({ note: event.detail.value });
    },

    onToggleTime() {
        this.setData({ hasTime: !this.data.hasTime });
    },

    onIntervalTap(event) {
        this.setData({ everyMinutes: Number(event.currentTarget.dataset.value) });
    },

    onSave() {
        const data = this.data;
        const title = String(data.title || '').trim();
        if (!title) {
            wx.showToast({ title: '先写个名字吧', icon: 'none' });
            return;
        }
        if (data.repeat === 'weekly' && !data.weekdays.length) {
            wx.showToast({ title: '选一个重复的日子', icon: 'none' });
            return;
        }
        if (data.repeat === 'once' && !data.date) {
            wx.showToast({ title: '选一个日期', icon: 'none' });
            return;
        }

        const task = {
            id: data.mode === 'edit' ? data.id : '',
            title: title,
            note: data.note || '',
            category: data.category,
            repeat: data.repeat,
            start: data.hasTime ? data.start : '',
            end: data.hasTime ? data.end : '',
            weekdays: data.repeat === 'weekly' ? data.weekdays : [],
            date: data.repeat === 'once' ? data.date : '',
            everyMinutes: data.everyMinutes,
            windowStart: data.windowStart,
            windowEnd: data.windowEnd,
            active: true,
        };
        if (data.mode === 'edit') {
            task.id = data.id;
        }

        this.setData({ saving: true });
        store.upsertTask(task);
        wx.showToast({ title: data.mode === 'edit' ? '已更新' : '已添加' });
        setTimeout(() => {
            wx.navigateBack();
        }, 420);
    },

    onDelete() {
        const id = this.data.id;
        if (!id) {
            return;
        }
        wx.showModal({
            title: '删掉这件小事？',
            content: '删掉后，它以前的打卡记录也会一起消失。',
            confirmText: '删掉',
            confirmColor: '#D9534F',
            success: (res) => {
                if (res.confirm) {
                    store.removeTask(id);
                    wx.showToast({ title: '已删除' });
                    setTimeout(() => {
                        wx.navigateBack();
                    }, 380);
                }
            },
        });
    },
});
