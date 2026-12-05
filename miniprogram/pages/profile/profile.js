const store = require('../../utils/store');
const dateUtil = require('../../utils/date');
const themesUtil = require('../../utils/themes');
const stagesUtil = require('../../utils/stages');
const cdUtil = require('../../utils/countdowns');
const focusUtil = require('../../utils/focus');

Page({
    data: {
        statusBarHeight: 20,
        navBarHeight: 44,
        themeStyle: '',
        dark: false,
        bgImage: '',
        hasStage: false,
        avatarText: '小',
        nickname: '',
        stageName: '',
        stageTag: '',
        themeName: '',
        stats: { days: 0, checks: 0, meals: 0, tasks: 0, streak: 0 },
        menus: [],
        version: '1.0.0',
    },

    onLoad() {
        const app = getApp();
        this.setData({
            statusBarHeight: app.globalData.statusBarHeight,
            navBarHeight: app.globalData.navBarHeight,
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
        bar.setData({ selected: 3, styleVars: themesUtil.styleOf(profile.theme) });
    },

    refresh() {
        const profile = store.getProfile();
        const stage = stagesUtil.getStage(profile.stage);
        const theme = themesUtil.resolve(profile.theme);
        const checkins = store.getCheckins();
        const meals = store.getMeals();
        const goals = store.getGoals();
        const countdowns = store.getCountdowns();
        let longCount = 0;
        goals.forEach((goal) => {
            if (goal.kind === 'long') {
                longCount += 1;
            }
        });
        let countdownCount = 0;
        countdowns.forEach((item) => {
            const ms = cdUtil.targetMs(item);
            if (ms !== null && ms >= Date.now()) {
                countdownCount += 1;
            }
        });
        let importedCount = 0;
        store.getTasks().forEach((task) => {
            if (task.source === 'schedule') {
                importedCount += 1;
            }
        });
        const focusCount = focusUtil.getToday().count;

        const dayMap = {};
        let checks = 0;
        Object.keys(checkins).forEach((key) => {
            const record = checkins[key];
            if (record && record.count > 0) {
                checks += record.count;
                const date = key.split('|')[1];
                if (date) {
                    dayMap[date] = (dayMap[date] || 0) + record.count;
                }
            }
        });
        const days = Object.keys(dayMap).length;

        const today = dateUtil.todayKey();
        let streak = 0;
        let cursor = dayMap[today] ? today : dateUtil.addDays(today, -1);
        let guard = 0;
        while (dayMap[cursor] && guard < 400) {
            streak += 1;
            cursor = dateUtil.addDays(cursor, -1);
            guard += 1;
        }

        const menus = [
            {
                key: 'campus',
                text: '中南大学服务',
                desc: '教务 · 图书馆 · 校园生活',
                path: '/pages/campus/campus',
            },
            {
                key: 'stageplan',
                text: '阶段专属计划',
                desc: stage ? stage.name : '还没选身份',
                path: '/pages/stage-plan/stage-plan',
            },
            {
                key: 'stage',
                text: '身份与阶段设置',
                desc: stage ? stage.name : '未选择',
                path: '/pages/settings/settings',
            },
            {
                key: 'countdown',
                text: '倒计时',
                desc: countdownCount ? countdownCount + ' 个日子在走' : '还没设',
                path: '/pages/countdown/countdown',
            },
            {
                key: 'focus',
                text: '专注计时',
                desc: focusCount ? '今天 ' + focusCount + ' 个番茄' : '还没开始',
                path: '/pages/focus/focus',
            },
            {
                key: 'theme',
                text: '背景主题',
                desc: profile.bgImage ? '自定义照片' : theme.name,
                path: '/pages/theme/theme',
            },
            {
                key: 'goal',
                text: '长期目标与进度',
                desc: longCount ? longCount + ' 个进行中' : '还没设',
                path: '/pages/goal/goal',
            },
            {
                key: 'remind',
                text: '时间提醒',
                desc: profile.remind.enabled ? '开启 · 提前 ' + profile.remind.lead + ' 分钟' : '关闭',
                path: '/pages/settings/settings',
            },
        ];

        if (profile.stage === 'college') {
            menus.splice(1, 0, {
                key: 'import',
                text: '导入教务课表',
                desc: importedCount ? importedCount + ' 节课在里面' : '还没导入',
                path: '/pages/import-schedule/import-schedule',
            });
        }

        this.setData({
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: theme.dark,
            bgImage: profile.bgImage || '',
            hasStage: !!profile.stage,
            avatarText: profile.nickname ? Array.from(profile.nickname)[0] : stage ? stage.initial : '小',
            nickname: profile.nickname || (stage ? stage.name + '的一天' : '还没有名字'),
            stageName: stage ? stage.name : '',
            stageTag: stage ? stage.tag : '',
            themeName: theme.name,
            stats: {
                days: days,
                checks: checks,
                meals: meals.length,
                tasks: store.getTasks().length,
                streak: streak,
            },
            menus: menus,
        });
    },

    onMenuTap(event) {
        const path = event.currentTarget.dataset.path;
        if (!path) {
            return;
        }
        wx.navigateTo({
            url: path,
            fail() {
                wx.showToast({ title: '页面暂未开放', icon: 'none' });
            },
        });
    },

    onGoStage() {
        wx.navigateTo({ url: '/pages/settings/settings' });
    },

    onBackToday() {
        wx.switchTab({ url: '/pages/index/index' });
    },
});
