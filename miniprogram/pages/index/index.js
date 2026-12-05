const store = require('../../utils/store');
const dateUtil = require('../../utils/date');
const tasksUtil = require('../../utils/tasks');
const themesUtil = require('../../utils/themes');
const stagesUtil = require('../../utils/stages');
const goalsUtil = require('../../utils/goals');
const cdUtil = require('../../utils/countdowns');
const timetableUtil = require('../../utils/timetable');
const homeUtil = require('../../utils/home');
const focusUtil = require('../../utils/focus');

const app = getApp();

function barText(pct, total, allDone) {
    if (total === 0) {
        return '今天还没有安排';
    }
    if (allDone) {
        return '今天全部完成，收工';
    }
    if (pct >= 80) {
        return '就剩最后几件';
    }
    if (pct >= 50) {
        return '过半了，节奏不错';
    }
    if (pct > 0) {
        return '已经开了个头，别停';
    }
    return '从最近的一件事开始';
}

Page({
    data: {
        statusBarHeight: 20,
        navBarHeight: 44,
        themeStyle: '',
        dark: false,
        bgImage: '',
        hasStage: false,
        stages: [],

        dateKey: '',
        isToday: true,
        dateTitle: '',
        dateSub: '',
        stageGreet: '',
        stageName: '',
        stageInitial: '物',
        stageFocus: '',
        avatarText: '物',
        countdowns: [],
        isCollege: false,
        grid: null,
        gridSummary: null,
        gridFold: false,
        popId: '',
        swap: false,

        arch: 'teen',
        skinStyle: '',
        home: {},
        showBoard: true,
        showHero: true,
        showTimeline: true,
        focusCount: 0,

        week: [],
        view: {
            rows: [],
            total: 0,
            doneCount: 0,
            pct: 0,
            loopCount: 0,
            loopDone: 0,
            pending: 0,
            cats: [],
            empty: true,
        },
        heroText: '',
        filters: [
            { key: 'all', label: '全部' },
            { key: 'todo', label: '待办' },
            { key: 'done', label: '已完成' },
        ],
        filter: 'all',
        longGoal: null,
        reminder: null,
        nowRowIndex: -1,
    },

    timer: null,
    dismissed: {},

    onLoad() {
        const profile = store.getProfile();
        store.pruneCheckins(dateUtil.todayKey());
        this.setData({
            statusBarHeight: app.globalData.statusBarHeight,
            navBarHeight: app.globalData.navBarHeight,
            stages: stagesUtil.STAGES,
            hasStage: !!profile.stage,
        });
        this.refresh(dateUtil.todayKey());
    },

    onShow() {
        this.syncBar();
        this.refresh(this.data.dateKey || dateUtil.todayKey());
        this.startTicker();
    },

    onHide() {
        this.stopTicker();
    },

    onUnload() {
        this.stopTicker();
        if (this.popTimer) {
            clearTimeout(this.popTimer);
            this.popTimer = null;
        }
        if (this.swapTimer) {
            clearTimeout(this.swapTimer);
            this.swapTimer = null;
        }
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
        bar.setData({ selected: 0, styleVars: themesUtil.styleOf(profile.theme) });
    },

    startTicker() {
        this.stopTicker();
        this.timer = setInterval(() => {
            if (this.data.hasStage && this.data.isToday) {
                this.refresh(this.data.dateKey);
            }
        }, 45000);
    },

    stopTicker() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    },

    /** 切日期 / 换筛选时，内容轻轻重排一次 */
    flashSwap() {
        if (this.swapTimer) {
            clearTimeout(this.swapTimer);
        }
        this.setData({ swap: true });
        this.swapTimer = setTimeout(() => {
            this.setData({ swap: false });
            this.swapTimer = null;
        }, 420);
    },

    /** 打卡后让对应那一行轻轻顿一下，给点手感 */
    flashPop(id) {
        if (this.popTimer) {
            clearTimeout(this.popTimer);
        }
        this.setData({ popId: id });
        this.popTimer = setTimeout(() => {
            this.setData({ popId: '' });
            this.popTimer = null;
        }, 340);
    },

    refresh(dateKey) {
        const profile = store.getProfile();
        const theme = themesUtil.resolve(profile.theme);
        const patch = {
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: theme.dark,
            bgImage: profile.bgImage || '',
            hasStage: !!profile.stage,
        };

        if (!profile.stage) {
            this.setData(patch);
            return;
        }

        const stage = stagesUtil.getStage(profile.stage);
        const today = dateUtil.todayKey();
        const tasks = store.getTasks();
        const checkins = store.getCheckins();
        const nowMin = dateUtil.nowMinutes();

        const view = tasksUtil.buildTimeline({
            tasks: tasks,
            checkins: checkins,
            dateKey: dateKey,
            todayKey: today,
            nowMin: nowMin,
            prefs: profile.prefs,
            filter: this.data.filter,
        });

        let nowRowIndex = -1;
        view.rows.forEach((row, index) => {
            if (row.isNow) {
                nowRowIndex = index;
            }
        });

        const week = tasksUtil.weekBar({
            tasks: tasks,
            checkins: checkins,
            anchorKey: dateKey,
            prefs: profile.prefs,
        });

        patch.dateKey = dateKey;
        patch.isToday = dateKey === today;
        patch.dateTitle = dateKey === today ? '今天' : dateUtil.prettyDate(dateKey);
        patch.dateSub = dateUtil.mdLabel(dateKey) + ' · ' + dateUtil.weekLabel(dateKey);
        patch.stageGreet = stage ? stage.greet : '';
        patch.stageName = stage ? stage.name : '';
        patch.stageInitial = stage ? stage.initial : '物';
        patch.stageFocus = stagesUtil.planOf(profile.stage).focus;
        patch.countdowns = cdUtil.topViews(store.getCountdowns(), 4);

        // 大学及以上、以及教师：今日页直接放一张周课表
        const archNow = stagesUtil.archetypeOf(profile.stage);
        const needGrid = profile.stage === 'college'
            || (archNow === 'work' && stagesUtil.jobOf(profile.prefs) === 'teach');
        patch.isCollege = needGrid;
        patch.gridEmptyText = profile.stage === 'college'
            ? '还没有课表，从教务导进来就有了'
            : '还没排固定的课，去专属计划里加几节';
        if (needGrid) {
            const grid = timetableUtil.buildGrid({
                tasks: tasks,
                prefs: profile.prefs,
                todayKey: today,
                rowHeight: 66,
            });
            patch.grid = grid;
            patch.gridSummary = timetableUtil.todaySummary(grid, nowMin);
        }

        // 每个阶段一套首页骨架
        const arch = archNow;
        patch.arch = arch;
        patch.skinStyle = stagesUtil.skinStyleOf(profile.stage);
        patch.home = homeUtil.buildHome({
            stageKey: profile.stage,
            tasks: tasks,
            checkins: checkins,
            prefs: profile.prefs,
            todayKey: today,
            nowMin: nowMin,
            countdowns: store.getCountdowns(),
        });
        patch.showBoard = arch !== 'kid' && arch !== 'exam';
        patch.showHero = arch === 'teen' || arch === 'campus' || arch === 'work';
        patch.showTimeline = arch !== 'kid';
        patch.focusCount = focusUtil.getToday().count;
        patch.avatarText = profile.nickname
            ? Array.from(profile.nickname)[0]
            : stage
                ? stage.initial
                : '物';
        patch.week = week;
        patch.view = view;
        patch.nowRowIndex = nowRowIndex;
        patch.heroText = barText(view.pct, view.total, view.allDone);
        patch.longGoal = goalsUtil.nearestLongGoal(store.getGoals(), today);
        patch.reminder = this.buildReminder(profile, tasks, checkins, today);

        this.setData(patch);
    },

    buildReminder(profile, tasks, checkins, today) {
        if (!profile.remind || !profile.remind.enabled) {
            return null;
        }
        const nowMin = dateUtil.nowMinutes();
        const quietFrom = dateUtil.minutesOf(profile.remind.quietFrom);
        const quietTo = dateUtil.minutesOf(profile.remind.quietTo);
        if (quietFrom !== null && quietTo !== null) {
            const inQuiet = quietFrom > quietTo
                ? nowMin >= quietFrom || nowMin <= quietTo
                : nowMin >= quietFrom && nowMin <= quietTo;
            if (inQuiet) {
                return null;
            }
        }
        const list = tasksUtil.upcoming({
            tasks: tasks,
            checkins: checkins,
            dateKey: today,
            nowMin: nowMin,
            lead: profile.remind.lead || 5,
            prefs: profile.prefs,
        });
        for (let i = 0; i < list.length; i += 1) {
            if (!this.dismissed[list[i].id]) {
                return list[i];
            }
        }
        return null;
    },

    onDismissReminder() {
        const reminder = this.data.reminder;
        if (reminder) {
            this.dismissed[reminder.id] = true;
        }
        this.setData({ reminder: null });
    },

    onPickStage(event) {
        const key = event.currentTarget.dataset.key;
        const stage = stagesUtil.getStage(key);
        if (!stage) {
            return;
        }
        store.saveProfile({
            stage: key,
            prefs: stagesUtil.defaultPrefs(key),
        });
        if (!store.getTasks().length) {
            store.addPresets(stage.presets);
        }
        wx.showToast({ title: '已为你准备好', icon: 'none' });
        this.refresh(dateUtil.todayKey());
        this.syncBar();
    },

    onPickDate(event) {
        const key = event.currentTarget.dataset.key;
        if (!key || key === this.data.dateKey) {
            return;
        }
        this.flashSwap();
        this.refresh(key);
    },

    onBackToday() {
        this.flashSwap();
        this.refresh(dateUtil.todayKey());
    },

    onFilterTap(event) {
        const key = event.currentTarget.dataset.key;
        if (key === this.data.filter) {
            return;
        }
        this.flashSwap();
        this.setData({ filter: key }, () => {
            this.refresh(this.data.dateKey);
        });
    },

    onToggleTask(event) {
        const id = event.currentTarget.dataset.id;
        const result = store.toggleCheckin(id, this.data.dateKey);
        try {
            wx.vibrateShort({ type: 'light' });
        } catch (error) {
            // 忽略
        }
        if (result.checked) {
            this.flashPop(id);
            const view = this.data.view;
            if (view.total > 0 && view.doneCount + 1 >= view.total) {
                wx.showToast({ title: '今天全部完成', icon: 'none' });
            }
        }
        this.refresh(this.data.dateKey);
    },

    onBumpLoop(event) {
        const id = event.currentTarget.dataset.id;
        store.bumpCheckin(id, this.data.dateKey);
        try {
            wx.vibrateShort({ type: 'light' });
        } catch (error) {
            // 忽略
        }
        this.flashPop(id);
        this.refresh(this.data.dateKey);
    },

    onUndoLoop(event) {
        const id = event.currentTarget.dataset.id;
        store.undoCheckin(id, this.data.dateKey);
        this.refresh(this.data.dateKey);
    },

    onOpenTask(event) {
        const id = event.currentTarget.dataset.id;
        wx.navigateTo({ url: '/pages/task-edit/task-edit?id=' + id });
    },

    onLongPressTask(event) {
        const id = event.currentTarget.dataset.id;
        const loop = event.currentTarget.dataset.loop === true || event.currentTarget.dataset.loop === 'true';
        const items = loop ? ['编辑', '撤销一次', '删除'] : ['编辑', '删除'];
        wx.showActionSheet({
            itemList: items,
            success: (res) => {
                if (loop) {
                    if (res.tapIndex === 0) {
                        wx.navigateTo({ url: '/pages/task-edit/task-edit?id=' + id });
                    } else if (res.tapIndex === 1) {
                        store.undoCheckin(id, this.data.dateKey);
                        this.refresh(this.data.dateKey);
                    } else if (res.tapIndex === 2) {
                        this.confirmRemove(id);
                    }
                } else if (res.tapIndex === 0) {
                    wx.navigateTo({ url: '/pages/task-edit/task-edit?id=' + id });
                } else if (res.tapIndex === 1) {
                    this.confirmRemove(id);
                }
            },
            fail() {},
        });
    },

    confirmRemove(id) {
        wx.showModal({
            title: '删掉这件小事？',
            content: '它以前的打卡记录也会一起消失。',
            confirmText: '删掉',
            confirmColor: '#D9534F',
            success: (res) => {
                if (res.confirm) {
                    store.removeTask(id);
                    wx.showToast({ title: '已删除' });
                    this.refresh(this.data.dateKey);
                }
            },
        });
    },

    onAddAt(event) {
        const hour = event.currentTarget.dataset.hour;
        wx.navigateTo({
            url: '/pages/task-edit/task-edit?date=' + this.data.dateKey + '&hour=' + hour,
        });
    },

    onCreate() {
        wx.navigateTo({
            url: '/pages/task-edit/task-edit?date=' + this.data.dateKey,
        });
    },

    onJumpNow() {
        const index = this.data.nowRowIndex;
        if (index < 0) {
            wx.showToast({ title: '现在不在今天的范围内', icon: 'none' });
            return;
        }
        wx.pageScrollTo({
            selector: '#tl-row-' + index,
            duration: 280,
            offsetTop: -120,
        });
    },

    onOpenSettings() {
        wx.navigateTo({ url: '/pages/settings/settings' });
    },

    onOpenGoal() {
        wx.navigateTo({ url: '/pages/goal/goal' });
    },

    onOpenCountdown() {
        wx.navigateTo({ url: '/pages/countdown/countdown' });
    },

    onOpenStagePlan() {
        wx.navigateTo({ url: '/pages/stage-plan/stage-plan' });
    },

    onToggleGrid() {
        this.setData({ gridFold: !this.data.gridFold });
    },

    onOpenCourse(event) {
        const id = event.currentTarget.dataset.id;
        if (!id) {
            return;
        }
        wx.navigateTo({ url: '/pages/task-edit/task-edit?id=' + id });
    },

    onOpenImport() {
        wx.navigateTo({ url: '/pages/import-schedule/import-schedule' });
    },

    onOpenFocus() {
        wx.navigateTo({ url: '/pages/focus/focus' });
    },

    onOpenCampus() {
        wx.navigateTo({ url: '/pages/campus/campus' });
    },

    /** 小学生那套：一条一条勾 */
    onKidItem(event) {
        const id = event.currentTarget.dataset.id;
        const loop = event.currentTarget.dataset.loop === true || event.currentTarget.dataset.loop === 'true';
        if (loop) {
            store.bumpCheckin(id, this.data.dateKey);
        } else {
            store.toggleCheckin(id, this.data.dateKey);
        }
        try {
            wx.vibrateShort({ type: 'light' });
        } catch (error) {
            // 忽略
        }
        this.flashPop(id);
        this.refresh(this.data.dateKey);
    },

    onPullRefresh() {
        this.refresh(this.data.dateKey);
        wx.stopPullDownRefresh();
    },

    noop() {},
});
