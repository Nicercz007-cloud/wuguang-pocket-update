const store = require('../../utils/store');
const dateUtil = require('../../utils/date');
const tasksUtil = require('../../utils/tasks');
const themesUtil = require('../../utils/themes');
const stagesUtil = require('../../utils/stages');
const goalsUtil = require('../../utils/goals');

Page({
    data: {
        themeStyle: '',
        dark: false,
        accentColor: '',
        longGoals: [],
        periodGoals: [],
        empty: true,
        showSheet: false,
        editing: false,
        form: {
            id: '',
            kind: 'long',
            title: '',
            category: 'all',
            deadline: '',
            period: 'week',
            metric: 'checkDays',
            target: 5,
        },
        kinds: [
            { key: 'long', label: '长期目标' },
            { key: 'period', label: '本周 / 本月' },
        ],
        metrics: [
            { key: 'checkDays', label: '打卡天数' },
            { key: 'doneCount', label: '完成次数' },
        ],
        periods: [
            { key: 'week', label: '本周' },
            { key: 'month', label: '本月' },
        ],
        categories: [],
        targetOptions: [3, 5, 7, 10, 15, 20, 30],
        ideas: [],
        today: '',
    },

    onLoad() {
        this.setData({ today: dateUtil.todayKey() });
        this.buildIdeas();
        this.refresh();
    },

    onShow() {
        this.refresh();
    },

    buildIdeas() {
        const today = dateUtil.todayKey();
        this.setData({
            ideas: [
                {
                    title: '读完 12 本书',
                    kind: 'long',
                    category: 'study',
                    deadline: dateUtil.addDays(today, 180),
                },
                {
                    title: '减重 5 公斤',
                    kind: 'long',
                    category: 'daily',
                    deadline: dateUtil.addDays(today, 90),
                },
                {
                    title: '存下第一笔钱',
                    kind: 'long',
                    category: 'work',
                    deadline: dateUtil.addDays(today, 365),
                },
                {
                    title: '这周打卡 5 天',
                    kind: 'period',
                    category: 'all',
                    period: 'week',
                    metric: 'checkDays',
                    target: 5,
                },
            ],
        });
    },

    refresh() {
        const profile = store.getProfile();
        const theme = themesUtil.resolve(profile.theme);
        const tasks = store.getTasks();
        const checkins = store.getCheckins();
        const today = dateUtil.todayKey();
        const weekStart = dateUtil.weekDays(today)[0].key;
        const now = dateUtil.parseKey(today);
        const monthStart = now.getFullYear() + '-' + dateUtil.pad2(now.getMonth() + 1) + '-01';

        const all = store.getGoals();
        const longGoals = [];
        const periodGoals = [];

        all.forEach((goal) => {
            if (goal.kind === 'long') {
                longGoals.push(goalsUtil.longGoalView(goal, today));
            } else {
                const from = goal.period === 'month' ? monthStart : weekStart;
                const stat = tasksUtil.rangeStats({
                    tasks: tasks,
                    checkins: checkins,
                    fromKey: from,
                    toKey: today,
                    prefs: profile.prefs,
                    category: goal.category,
                });
                periodGoals.push(goalsUtil.periodGoalView(goal, stat, theme));
            }
        });

        longGoals.sort((a, b) => {
            if (a.days === null) {
                return 1;
            }
            if (b.days === null) {
                return -1;
            }
            return a.days - b.days;
        });

        themesUtil.applySystemBar(profile.theme);
        this.setData({
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: theme.dark,
            accentColor: theme.accent,
            longGoals: longGoals,
            periodGoals: periodGoals,
            empty: all.length === 0,
            categories: [{ key: 'all', name: '全部' }].concat(
                stagesUtil.CATEGORIES.map((item) => ({ key: item.key, name: item.name }))
            ),
        });
    },

    /* ---------- 新建 / 编辑 ---------- */

    onOpenSheet(event) {
        const kind = (event.currentTarget.dataset.kind) || 'long';
        const today = dateUtil.todayKey();
        this.setData({
            showSheet: true,
            editing: false,
            form: {
                id: '',
                kind: kind,
                title: '',
                category: 'all',
                deadline: dateUtil.addDays(today, 90),
                period: 'week',
                metric: 'checkDays',
                target: 5,
            },
        });
    },

    onEditGoal(event) {
        const id = event.currentTarget.dataset.id;
        const target = this.findGoal(id);
        if (!target) {
            return;
        }
        this.setData({
            showSheet: true,
            editing: true,
            form: {
                id: target.id,
                kind: target.kind === 'long' ? 'long' : 'period',
                title: target.title || '',
                category: target.category || 'all',
                deadline: target.deadline || '',
                period: target.period || 'week',
                metric: target.metric || 'checkDays',
                target: target.target || 5,
            },
        });
    },

    onCloseSheet() {
        this.setData({ showSheet: false });
    },

    onKindTap(event) {
        this.setData({ 'form.kind': event.currentTarget.dataset.key });
    },

    onTitleInput(event) {
        this.setData({ 'form.title': event.detail.value });
    },

    onDeadlineChange(event) {
        this.setData({ 'form.deadline': event.detail.value });
    },

    onPeriodTap(event) {
        this.setData({ 'form.period': event.currentTarget.dataset.key });
    },

    onMetricTap(event) {
        this.setData({ 'form.metric': event.currentTarget.dataset.key });
    },

    onCategoryTap(event) {
        this.setData({ 'form.category': event.currentTarget.dataset.key });
    },

    onTargetTap(event) {
        this.setData({ 'form.target': Number(event.currentTarget.dataset.value) });
    },

    onSaveGoal() {
        const form = this.data.form;
        const title = String(form.title || '').trim();
        if (!title) {
            wx.showToast({ title: '给目标起个名字', icon: 'none' });
            return;
        }
        if (form.kind === 'long') {
            if (!form.deadline) {
                wx.showToast({ title: '定一个截止日期', icon: 'none' });
                return;
            }
            const goal = {
                id: form.id || '',
                kind: 'long',
                title: title,
                category: form.category,
                deadline: form.deadline,
            };
            if (!form.id) {
                goal.milestones = [];
                goal.startDate = dateUtil.todayKey();
            }
            store.upsertGoal(goal);
        } else {
            store.upsertGoal({
                id: form.id || '',
                kind: 'period',
                title: title,
                category: form.category,
                period: form.period,
                metric: form.metric,
                target: form.target,
            });
        }
        this.setData({ showSheet: false });
        wx.showToast({ title: '已保存' });
        this.refresh();
    },

    onRemoveGoal() {
        const id = this.data.form.id;
        if (!id) {
            return;
        }
        wx.showModal({
            title: '删掉这个目标？',
            content: '打卡记录不会被删，只是不再算这个目标。',
            confirmText: '删掉',
            confirmColor: '#D9534F',
            success: (res) => {
                if (res.confirm) {
                    store.removeGoal(id);
                    this.setData({ showSheet: false });
                    this.refresh();
                }
            },
        });
    },

    onUseIdea(event) {
        const index = Number(event.currentTarget.dataset.index);
        const idea = this.data.ideas[index];
        if (!idea) {
            return;
        }
        const goal = {
            id: '',
            kind: idea.kind,
            title: idea.title,
            category: idea.category,
        };
        if (idea.kind === 'long') {
            goal.deadline = idea.deadline;
            goal.milestones = [];
            goal.startDate = dateUtil.todayKey();
        } else {
            goal.period = idea.period;
            goal.metric = idea.metric;
            goal.target = idea.target;
        }
        store.upsertGoal(goal);
        wx.showToast({ title: '加了一个目标' });
        this.refresh();
    },

    /* ---------- 节点 ---------- */

    onAddMilestone(event) {
        const gid = event.currentTarget.dataset.id;
        wx.showModal({
            title: '加一个节点',
            editable: true,
            placeholderText: '比如：看完第一本书',
            confirmText: '加上',
            success: (res) => {
                if (!res.confirm) {
                    return;
                }
                const title = String(res.content || '').trim();
                if (!title) {
                    wx.showToast({ title: '节点要有个名字', icon: 'none' });
                    return;
                }
                const goal = this.findGoal(gid);
                if (!goal) {
                    return;
                }
                const milestones = (goal.milestones || []).slice();
                milestones.push({
                    id: store.uid('ms'),
                    title: title,
                    done: false,
                });
                store.upsertGoal({ id: gid, milestones: milestones });
                this.refresh();
            },
        });
    },

    onToggleMilestone(event) {
        const gid = event.currentTarget.dataset.gid;
        const mid = event.currentTarget.dataset.mid;
        const goal = this.findGoal(gid);
        if (!goal) {
            return;
        }
        const milestones = (goal.milestones || []).map((item) => {
            if (item.id === mid) {
                return Object.assign({}, item, { done: !item.done });
            }
            return item;
        });
        store.upsertGoal({ id: gid, milestones: milestones });
        try {
            wx.vibrateShort({ type: 'light' });
        } catch (error) {
            // 忽略
        }
        this.refresh();
    },

    onRemoveMilestone(event) {
        const gid = event.currentTarget.dataset.gid;
        const mid = event.currentTarget.dataset.mid;
        const goal = this.findGoal(gid);
        if (!goal) {
            return;
        }
        const milestones = (goal.milestones || []).filter((item) => item.id !== mid);
        store.upsertGoal({ id: gid, milestones: milestones });
        this.refresh();
    },

    findGoal(id) {
        let target = null;
        store.getGoals().forEach((item) => {
            if (item.id === id) {
                target = item;
            }
        });
        return target;
    },
});
