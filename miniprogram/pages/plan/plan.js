const store = require('../../utils/store');
const dateUtil = require('../../utils/date');
const tasksUtil = require('../../utils/tasks');
const themesUtil = require('../../utils/themes');
const stagesUtil = require('../../utils/stages');
const goalsUtil = require('../../utils/goals');

Page({
    data: {
        statusBarHeight: 20,
        navBarHeight: 44,
        themeStyle: '',
        dark: false,
        bgImage: '',
        hasStage: false,
        stageName: '',
        stageInitial: '',
        stageFocus: '',

        year: 0,
        month: 0,
        monthLabel: '',
        cells: [],
        weekdayHead: ['一', '二', '三', '四', '五', '六', '日'],

        selected: '',
        selectedTitle: '',
        selectedSub: '',
        dayList: [],
        dayDone: 0,
        dayTotal: 0,

        goals: [],
        weekStat: { doneCount: 0, plannedCount: 0, activeDays: 0, pct: 0 },
        monthStat: { doneCount: 0, plannedCount: 0, activeDays: 0, pct: 0 },
    },

    onLoad() {
        const app = getApp();
        const today = dateUtil.todayKey();
        const date = dateUtil.parseKey(today);
        this.setData({
            statusBarHeight: app.globalData.statusBarHeight,
            navBarHeight: app.globalData.navBarHeight,
            year: date.getFullYear(),
            month: date.getMonth() + 1,
            selected: today,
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
        bar.setData({ selected: 2, styleVars: themesUtil.styleOf(profile.theme) });
    },

    refresh() {
        const profile = store.getProfile();
        const stage = stagesUtil.getStage(profile.stage);
        const tasks = store.getTasks();
        const checkins = store.getCheckins();
        const today = dateUtil.todayKey();
        const year = this.data.year;
        const month = this.data.month;
        const selected = this.data.selected || today;

        const grid = dateUtil.monthGrid(year, month);
        const cells = grid.map((cell) => {
            const progress = tasksUtil.dayProgress({
                tasks: tasks,
                checkins: checkins,
                dateKey: cell.key,
                prefs: profile.prefs,
            });
            let bar = 0;
            if (progress.total > 0 && progress.pct > 0) {
                bar = Math.max(22, progress.pct);
            }
            return {
                key: cell.key,
                day: cell.day,
                inMonth: cell.inMonth,
                isToday: cell.key === today,
                isSelected: cell.key === selected,
                hasPlan: progress.total > 0,
                bar: bar,
            };
        });

        const day = tasksUtil.buildDay({
            tasks: tasks,
            checkins: checkins,
            dateKey: selected,
            todayKey: today,
            prefs: profile.prefs,
        });

        const flat = day.items.map((item) => this.toRow(item));

        const weekStart = dateUtil.weekDays(today)[0].key;
        const monthStart = year + '-' + dateUtil.pad2(month) + '-01';
        const monthEnd = year + '-' + dateUtil.pad2(month) + '-' + dateUtil.pad2(dateUtil.monthDays(year, month));

        this.setData({
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: themesUtil.resolve(profile.theme).dark,
            bgImage: profile.bgImage || '',
            hasStage: !!profile.stage,
            stageName: stage ? stage.name : '',
            stageInitial: stage ? stage.initial : '物',
            stageFocus: stagesUtil.planOf(profile.stage).focus,
            monthLabel: year + ' 年 ' + month + ' 月',
            cells: cells,
            selected: selected,
            selectedTitle: selected === today ? '今天' : dateUtil.prettyDate(selected),
            selectedSub: dateUtil.mdLabel(selected) + ' · ' + dateUtil.weekLabel(selected),
            dayList: flat,
            dayDone: day.doneCount,
            dayTotal: day.total,
            goals: store.getGoals()
                .filter((goal) => goal.kind === 'long')
                .map((goal) => goalsUtil.longGoalView(goal, today))
                .slice(0, 2),
            weekStat: tasksUtil.rangeStats({
                tasks: tasks,
                checkins: checkins,
                fromKey: weekStart,
                toKey: today,
                prefs: profile.prefs,
            }),
            monthStat: tasksUtil.rangeStats({
                tasks: tasks,
                checkins: checkins,
                fromKey: monthStart,
                toKey: monthEnd,
                prefs: profile.prefs,
            }),
        });
    },

    toRow(item) {
        return {
            id: item.id,
            title: item.title,
            color: item.color,
            soft: item.soft,
            catName: item.catName,
            timeText: item.loop ? item.loopSpan : item.spanText,
            status: item.status,
            statusText: item.loop ? '今天 ' + item.count + ' 次' : item.statusText,
            done: item.done,
        };
    },

    onPrevMonth() {
        let month = this.data.month - 1;
        let year = this.data.year;
        if (month < 1) {
            month = 12;
            year -= 1;
        }
        this.setData({ year: year, month: month });
        this.refresh();
    },

    onNextMonth() {
        let month = this.data.month + 1;
        let year = this.data.year;
        if (month > 12) {
            month = 1;
            year += 1;
        }
        this.setData({ year: year, month: month });
        this.refresh();
    },

    onPickCell(event) {
        const key = event.currentTarget.dataset.key;
        const date = dateUtil.parseKey(key);
        this.setData({
            selected: key,
            year: date.getFullYear(),
            month: date.getMonth() + 1,
        });
        this.refresh();
    },

    onBackToday() {
        const today = dateUtil.todayKey();
        const date = dateUtil.parseKey(today);
        this.setData({
            selected: today,
            year: date.getFullYear(),
            month: date.getMonth() + 1,
        });
        this.refresh();
    },

    onAddForDay() {
        wx.navigateTo({
            url: '/pages/task-edit/task-edit?date=' + this.data.selected + '&once=1',
        });
    },

    onOpenTask(event) {
        const id = event.currentTarget.dataset.id;
        wx.navigateTo({ url: '/pages/task-edit/task-edit?id=' + id });
    },

    onOpenGoal() {
        wx.navigateTo({ url: '/pages/goal/goal' });
    },

    onOpenToday() {
        wx.switchTab({ url: '/pages/index/index' });
    },

    onOpenStagePlan() {
        wx.navigateTo({ url: '/pages/stage-plan/stage-plan' });
    },
});
