const store = require('../../utils/store');
const themesUtil = require('../../utils/themes');
const focusUtil = require('../../utils/focus');

const PRESETS = [15, 25, 45];

Page({
    data: {
        themeStyle: '',
        dark: false,
        accentColor: '',
        presets: PRESETS,
        minutes: 25,
        phase: 'idle',
        left: 25 * 60,
        clock: '25:00',
        pct: 0,
        running: false,
        todayCount: 0,
        todayMinutes: 0,
        totalMinutes: 0,
        tip: '选一段时间，把手机放远点',
    },

    timer: null,

    onLoad() {
        this.refresh();
    },

    onShow() {
        this.refresh();
    },

    onHide() {
        this.stopTimer();
    },

    onUnload() {
        this.stopTimer();
    },

    refresh() {
        const profile = store.getProfile();
        const theme = themesUtil.resolve(profile.theme);
        const today = focusUtil.getToday();
        themesUtil.applySystemBar(profile.theme);
        this.setData({
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: theme.dark,
            accentColor: theme.accent,
            todayCount: today.count,
            todayMinutes: today.minutes,
            totalMinutes: today.total,
        });
    },

    startTimer() {
        this.stopTimer();
        this.timer = setInterval(() => {
            const left = this.data.left - 1;
            if (left <= 0) {
                this.finish();
                return;
            }
            this.setData({
                left: left,
                clock: focusUtil.clockText(left),
                pct: Math.round(((this.data.minutes * 60 - left) / (this.data.minutes * 60)) * 100),
            });
        }, 1000);
    },

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    },

    onPickMinutes(event) {
        if (this.data.phase !== 'idle') {
            return;
        }
        const minutes = Number(event.currentTarget.dataset.value);
        this.setData({
            minutes: minutes,
            left: minutes * 60,
            clock: focusUtil.clockText(minutes * 60),
            pct: 0,
            tip: '选一段时间，把手机放远点',
        });
    },

    onToggle() {
        if (this.data.phase === 'done') {
            this.resetAll();
            return;
        }
        if (this.data.running) {
            this.stopTimer();
            this.setData({ running: false, phase: 'paused', tip: '暂停了，随时接着来' });
            return;
        }
        this.setData({ running: true, phase: 'running', tip: '正在专注，别切出去' });
        this.startTimer();
    },

    onGiveUp() {
        wx.showModal({
            title: '这次不算了？',
            content: '中途放弃不会记进今天的番茄数。',
            confirmText: '放弃',
            confirmColor: '#D9534F',
            success: (res) => {
                if (res.confirm) {
                    this.resetAll();
                }
            },
        });
    },

    finish() {
        this.stopTimer();
        const minutes = this.data.minutes;
        const next = focusUtil.addSession(minutes);
        try {
            wx.vibrateLong();
        } catch (error) {
            // 忽略
        }
        this.setData({
            phase: 'done',
            running: false,
            left: 0,
            clock: '00:00',
            pct: 100,
            todayCount: next.count,
            todayMinutes: next.minutes,
            totalMinutes: next.total,
            tip: '完成一个番茄，起来走两步',
        });
        wx.showToast({ title: '完成一个 ' + minutes + ' 分钟', icon: 'none' });
    },

    resetAll() {
        this.stopTimer();
        const minutes = this.data.minutes;
        this.setData({
            phase: 'idle',
            running: false,
            left: minutes * 60,
            clock: focusUtil.clockText(minutes * 60),
            pct: 0,
            tip: '选一段时间，把手机放远点',
        });
    },

    onResetToday() {
        wx.showModal({
            title: '清掉今天的专注记录？',
            content: '番茄数和专注分钟都会归零。',
            confirmText: '清掉',
            confirmColor: '#D9534F',
            success: (res) => {
                if (res.confirm) {
                    focusUtil.clear();
                    this.refresh();
                }
            },
        });
    },
});
