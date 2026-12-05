const store = require('../../utils/store');
const dateUtil = require('../../utils/date');
const themesUtil = require('../../utils/themes');
const stagesUtil = require('../../utils/stages');

Page({
    data: {
        themeStyle: '',
        dark: false,
        hasStage: false,
        stageKey: '',
        stageName: '',
        stageInitial: '',
        stageTag: '',
        stageIntro: '',
        metric: '',
        isCollege: false,
        focus: '',
        outline: [],
        templates: [],
        weekGoals: [],
        longGoals: [],
        tips: [],
        openKey: '',
        taskCount: 0,
        goalCount: 0,
        stages: [],
    },

    onLoad() {
        this.setData({ stages: stagesUtil.STAGES });
        this.refresh();
    },

    onShow() {
        this.refresh();
    },

    refresh() {
        const profile = store.getProfile();
        const theme = themesUtil.resolve(profile.theme);
        const stage = stagesUtil.getStage(profile.stage);
        const plan = stagesUtil.planOf(profile.stage);
        const today = dateUtil.todayKey();
        const existingTasks = store.getTasks();
        const existingGoals = store.getGoals();

        // 已有的目标标题，用来标「已加」
        const goalTitles = {};
        existingGoals.forEach((goal) => {
            goalTitles[String(goal.title || '')] = true;
        });

        const templates = plan.templates.map((tpl, index) => {
            const items = tpl.presets.map((preset) => {
                const cat = stagesUtil.getCategory(preset.category);
                return {
                    title: preset.title,
                    timeText: this.timeTextOf(preset),
                    catName: cat.name,
                    color: cat.color,
                    soft: cat.soft,
                };
            });
            return {
                key: tpl.key,
                index: index,
                name: tpl.name,
                desc: tpl.desc,
                when: tpl.when,
                items: items,
                count: items.length,
                open: this.data.openKey === tpl.key,
            };
        });

        const weekGoals = plan.weekGoals.map((goal, index) => ({
            index: index,
            title: goal.title,
            tag: goal.metric === 'checkDays' ? '本周 ' + goal.target + ' 天' : '本周 ' + goal.target + ' 次',
            added: !!goalTitles[goal.title],
            color: stagesUtil.getCategory(goal.category).color,
            soft: stagesUtil.getCategory(goal.category).soft,
            catName: stagesUtil.getCategory(goal.category).name,
        }));

        const longGoals = plan.longGoals.map((goal, index) => ({
            index: index,
            title: goal.title,
            tag: dateUtil.mdLabel(dateUtil.addDays(today, goal.aheadDays)) + ' 截止',
            added: !!goalTitles[goal.title],
            color: stagesUtil.getCategory(goal.category).color,
            soft: stagesUtil.getCategory(goal.category).soft,
            catName: stagesUtil.getCategory(goal.category).name,
            msCount: (goal.milestones || []).length,
        }));

        themesUtil.applySystemBar(profile.theme);
        this.setData({
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: theme.dark,
            hasStage: !!profile.stage,
            stageKey: profile.stage || '',
            stageName: stage ? stage.name : '还没选身份',
            stageInitial: stage ? stage.initial : '物',
            stageTag: stage ? stage.tag : '',
            stageIntro: stage ? stage.intro : '在「今日」页选一个身份，这里会换成那个阶段的专属安排。',
            metric: stage ? stage.metric || '' : '',
            isCollege: profile.stage === 'college',
            focus: plan.focus,
            outline: plan.outline || [],
            templates: templates,
            weekGoals: weekGoals,
            longGoals: longGoals,
            tips: plan.tips || [],
            taskCount: existingTasks.length,
            goalCount: existingGoals.length,
        });
    },

    /** 把预设的时间写成人话 */
    timeTextOf(preset) {
        if (preset.repeat === 'interval') {
            const every = preset.everyMinutes || 120;
            const label = every % 60 === 0 ? every / 60 + ' 小时' : every + ' 分钟';
            return '每 ' + label + '一次 · ' + (preset.windowStart || '08:00') + '–' + (preset.windowEnd || '22:00');
        }
        const repeatText = preset.repeat === 'weekday' ? '周一到周五' : preset.repeat === 'weekend' ? '周末' : '每天';
        if (preset.start && preset.end) {
            return preset.start + '–' + preset.end + ' · ' + repeatText;
        }
        return repeatText;
    },

    /* ---------- 模板 ---------- */

    onToggleTemplate(event) {
        const key = event.currentTarget.dataset.key;
        this.setData({ openKey: this.data.openKey === key ? '' : key });
        this.refresh();
    },

    onApplyTemplate(event) {
        const key = event.currentTarget.dataset.key;
        const mode = event.currentTarget.dataset.mode || 'append';
        const profile = store.getProfile();
        const stage = stagesUtil.getStage(profile.stage);
        if (!stage) {
            wx.showToast({ title: '先去选一个身份', icon: 'none' });
            return;
        }
        const tpl = stagesUtil.templateOf(profile.stage, key);
        if (!tpl) {
            return;
        }

        if (mode === 'replace') {
            wx.showModal({
                title: '清空重排？',
                content:
                    '会先删掉现在按模板加的那些事项（自己手动加的会留下），再用「' +
                    tpl.name +
                    '」的 ' +
                    tpl.presets.length +
                    ' 件事重新排一遍。',
                confirmText: '重排',
                confirmColor: '#D9534F',
                success: (res) => {
                    if (!res.confirm) {
                        return;
                    }
                    store.getTasks().forEach((task) => {
                        if (task.source === 'preset') {
                            store.removeTask(task.id);
                        }
                    });
                    store.addPresets(tpl.presets);
                    wx.showToast({ title: '已按「' + tpl.name + '」重排' });
                    this.refresh();
                },
            });
            return;
        }

        // 追加：同名的跳过，避免重复
        const titles = {};
        store.getTasks().forEach((task) => {
            titles[String(task.title || '')] = true;
        });
        const fresh = tpl.presets.filter((preset) => !titles[String(preset.title || '')]);
        if (!fresh.length) {
            wx.showToast({ title: '这套里的都已经有了', icon: 'none' });
            return;
        }
        store.addPresets(fresh);
        wx.showToast({ title: '加了 ' + fresh.length + ' 件事' });
        this.refresh();
    },

    /* ---------- 目标建议 ---------- */

    onAddWeekGoal(event) {
        const index = Number(event.currentTarget.dataset.index);
        const plan = stagesUtil.planOf(store.getProfile().stage);
        const goal = plan.weekGoals[index];
        if (!goal) {
            return;
        }
        if (this.goalExists(goal.title)) {
            wx.showToast({ title: '这个目标已经有了', icon: 'none' });
            return;
        }
        store.upsertGoal({
            kind: 'period',
            title: goal.title,
            category: goal.category,
            period: 'week',
            metric: goal.metric,
            target: goal.target,
        });
        wx.showToast({ title: '加了一个本周目标' });
        this.refresh();
    },

    onAddLongGoal(event) {
        const index = Number(event.currentTarget.dataset.index);
        const plan = stagesUtil.planOf(store.getProfile().stage);
        const goal = plan.longGoals[index];
        if (!goal) {
            return;
        }
        if (this.goalExists(goal.title)) {
            wx.showToast({ title: '这个目标已经有了', icon: 'none' });
            return;
        }
        const today = dateUtil.todayKey();
        store.upsertGoal({
            kind: 'long',
            title: goal.title,
            category: goal.category,
            deadline: dateUtil.addDays(today, goal.aheadDays),
            startDate: today,
            milestones: (goal.milestones || []).map((title) => ({
                id: store.uid('ms'),
                title: title,
                done: false,
            })),
        });
        wx.showToast({ title: '加了一个长期目标' });
        this.refresh();
    },

    goalExists(title) {
        let hit = false;
        store.getGoals().forEach((goal) => {
            if (String(goal.title || '') === String(title)) {
                hit = true;
            }
        });
        return hit;
    },

    /* ---------- 跳转 ---------- */

    onOpenSettings() {
        wx.navigateTo({ url: '/pages/settings/settings' });
    },

    onOpenGoal() {
        wx.navigateTo({ url: '/pages/goal/goal' });
    },

    onOpenCountdown() {
        wx.navigateTo({ url: '/pages/countdown/countdown' });
    },

    onOpenImport() {
        wx.navigateTo({ url: '/pages/import-schedule/import-schedule' });
    },

    onOpenPlan() {
        wx.switchTab({ url: '/pages/plan/plan' });
    },

    onPickStage(event) {
        const key = event.currentTarget.dataset.key;
        const stage = stagesUtil.getStage(key);
        if (!stage) {
            return;
        }
        const profile = store.getProfile();
        if (profile.stage === key) {
            return;
        }
        store.saveProfile({
            stage: key,
            prefs: Object.assign({}, profile.prefs, stagesUtil.defaultPrefs(key)),
        });
        this.setData({ openKey: '' });
        wx.showToast({ title: '已切到' + stage.name, icon: 'none' });
        this.refresh();
    },
});
