const store = require('../../utils/store');
const dateUtil = require('../../utils/date');
const themesUtil = require('../../utils/themes');
const scheduleUtil = require('../../utils/schedule');
const tasksUtil = require('../../utils/tasks');

Page({
    data: {
        themeStyle: '',
        dark: false,
        text: '',
        fileName: '',
        shiftMinutes: 0,
        mode: '',
        modeText: '',
        flatItems: [],
        groups: [],
        total: 0,
        skipped: 0,
        parsed: false,
        importedCount: 0,
        termStart: '',
        termWeek: 0,
        today: '',
    },

    onLoad() {
        this.refresh();
    },

    onShow() {
        this.refresh();
    },

    refresh() {
        const profile = store.getProfile();
        const theme = themesUtil.resolve(profile.theme);
        const today = dateUtil.todayKey();
        let importedCount = 0;
        store.getTasks().forEach((task) => {
            if (task.source === 'schedule') {
                importedCount += 1;
            }
        });
        themesUtil.applySystemBar(profile.theme);
        this.setData({
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: theme.dark,
            today: today,
            importedCount: importedCount,
            termStart: profile.prefs.termStart || '',
            termWeek: tasksUtil.termWeekOf(profile.prefs, today),
        });
    },

    /* ---------- 输入 ---------- */

    onInput(event) {
        this.setData({ text: event.detail.value });
    },

    onFillSample() {
        this.setData({ text: scheduleUtil.sample(), parsed: false, fileName: '' });
    },

    onClearText() {
        this.setData({
            text: '',
            fileName: '',
            mode: '',
            modeText: '',
            flatItems: [],
            groups: [],
            total: 0,
            skipped: 0,
            parsed: false,
        });
    },

    /** 从微信聊天里选文件：课表导出文件、日历 .ics、网页 .html 都能读 */
    onPickFile() {
        wx.chooseMessageFile({
            count: 1,
            type: 'file',
            success: (res) => {
                const file = (res.tempFiles || [])[0];
                if (!file) {
                    return;
                }
                const name = file.name || '';
                if (/\.(xlsx|xls|xlsm)$/i.test(name)) {
                    wx.showModal({
                        title: 'Excel 得先转一下',
                        content:
                            '小程序里读不了 Excel。在电脑上用 Excel 打开，另存为「CSV（逗号分隔）」，再发到微信里选进来就行。或者直接把表格内容复制粘贴。',
                        showCancel: false,
                        confirmText: '知道了',
                    });
                    return;
                }
                let text = '';
                try {
                    text = wx.getFileSystemManager().readFileSync(file.path, 'utf8');
                } catch (error) {
                    wx.showToast({ title: '这个文件读不了', icon: 'none' });
                    return;
                }
                if (!String(text || '').trim()) {
                    wx.showToast({ title: '文件是空的', icon: 'none' });
                    return;
                }
                this.setData({ text: text, fileName: name, parsed: false });
                this.onParse();
            },
            fail() {
                // 用户取消，不提示
            },
        });
    },

    onShift(event) {
        const delta = Number(event.currentTarget.dataset.delta);
        const next = Math.max(-40, Math.min(40, this.data.shiftMinutes + delta));
        this.setData({ shiftMinutes: next }, () => {
            if (this.data.parsed) {
                this.onParse();
            }
        });
    },

    onResetShift() {
        this.setData({ shiftMinutes: 0 }, () => {
            if (this.data.parsed) {
                this.onParse();
            }
        });
    },

    /* ---------- 识别 ---------- */

    onParse() {
        const text = this.data.text;
        if (!String(text || '').trim()) {
            wx.showToast({ title: '先把课表粘进来', icon: 'none' });
            return;
        }
        const result = scheduleUtil.preview(text, { shiftMinutes: this.data.shiftMinutes });
        const patch = {
            parsed: true,
            mode: result.mode || 'text',
            modeText:
                result.mode === 'ics' ? '日历文件' : result.mode === 'html' ? '网页表格' : '文本',
            flatItems: result.items,
            groups: result.groups,
            total: result.total,
            skipped: result.skipped,
        };
        this.setData(patch);
        if (!result.total) {
            wx.showToast({ title: '一行都没认出来', icon: 'none' });
            return;
        }
        wx.showToast({ title: '认出 ' + result.total + ' 节课', icon: 'none' });
    },

    render(items, skipped) {
        this.setData({
            flatItems: items,
            groups: scheduleUtil.groupByWeekday(items),
            total: items.length,
            skipped: skipped === undefined ? this.data.skipped : skipped,
            parsed: true,
        });
    },

    onRemoveItem(event) {
        const title = event.currentTarget.dataset.title;
        const day = Number(event.currentTarget.dataset.day);
        const start = event.currentTarget.dataset.start;
        const items = this.data.flatItems.filter((item) => {
            return !(item.title === title && item.weekday === day && item.start === start);
        });
        this.render(items);
    },

    /* ---------- 教学周 ---------- */

    onTermStartChange(event) {
        const profile = store.getProfile();
        const prefs = Object.assign({}, profile.prefs, { termStart: event.detail.value });
        store.saveProfile({ prefs: prefs });
        this.refresh();
    },

    onClearTermStart() {
        const profile = store.getProfile();
        const prefs = Object.assign({}, profile.prefs, { termStart: '' });
        store.saveProfile({ prefs: prefs });
        this.refresh();
    },

    /* ---------- 导入 ---------- */

    onImport() {
        const items = this.data.flatItems;
        if (!items.length) {
            wx.showToast({ title: '还没有可以导入的课', icon: 'none' });
            return;
        }
        const existing = this.data.importedCount;
        if (existing > 0) {
            wx.showModal({
                title: '已经导入过 ' + existing + ' 门课',
                content: '点「替换」会先清掉上次导入的课再写进去；点「追加」则保留旧的，只补新的。',
                confirmText: '替换',
                cancelText: '追加',
                success: (res) => {
                    this.doImport(items, res.confirm);
                },
            });
            return;
        }
        this.doImport(items, false);
    },

    doImport(items, replace) {
        if (replace) {
            store.removeBySource('schedule');
        }
        let tasks = scheduleUtil.toTasks(items);
        if (!replace) {
            const keys = {};
            store.getTasks().forEach((task) => {
                const day = (task.weekdays || [])[0];
                keys[task.title + '|' + day + '|' + task.start] = true;
            });
            tasks = tasks.filter((task) => !keys[task.title + '|' + task.weekdays[0] + '|' + task.start]);
        }
        if (!tasks.length) {
            wx.showToast({ title: '这些课都已经有了', icon: 'none' });
            return;
        }
        store.addPresets(tasks, 'schedule');
        wx.showToast({ title: '导入了 ' + tasks.length + ' 节课' });
        this.refresh();
    },

    onClearImported() {
        wx.showModal({
            title: '清掉导入的课表？',
            content: '会把 ' + this.data.importedCount + ' 门从教务导入的课删掉，手动加的事不受影响。',
            confirmText: '清掉',
            confirmColor: '#D9534F',
            success: (res) => {
                if (res.confirm) {
                    store.removeBySource('schedule');
                    wx.showToast({ title: '已清掉' });
                    this.refresh();
                }
            },
        });
    },

    onOpenToday() {
        wx.switchTab({ url: '/pages/index/index' });
    },

    noop() {},
});
