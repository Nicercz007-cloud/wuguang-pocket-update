/**
 * 目标视图计算：长期目标（倒计时 + 里程碑）与周期目标（本周 / 本月）。
 */

const dateUtil = require('./date');
const stages = require('./stages');

function daysBetween(fromKey, toKey) {
    const from = dateUtil.parseKey(fromKey);
    const to = dateUtil.parseKey(toKey);
    return Math.round((to.getTime() - from.getTime()) / 86400000);
}

/** 长期目标：还剩多少天、里程碑走到哪 */
function longGoalView(goal, todayKey) {
    const today = todayKey || dateUtil.todayKey();
    const deadline = goal.deadline || '';
    const category = goal.category && goal.category !== 'all' ? stages.getCategory(goal.category) : null;

    const days = deadline ? daysBetween(today, deadline) : null;
    let daysText = '没有截止日期';
    let overdue = false;
    if (days !== null) {
        if (days > 0) {
            daysText = '还有 ' + days + ' 天';
        } else if (days === 0) {
            daysText = '就是今天';
        } else {
            daysText = '已经过了 ' + Math.abs(days) + ' 天';
            overdue = true;
        }
    }

    const milestones = (goal.milestones || []).map((item) => ({
        id: item.id,
        title: item.title,
        done: !!item.done,
        at: item.at || '',
    }));
    const msTotal = milestones.length;
    const msDone = milestones.filter((item) => item.done).length;
    const hasMs = msTotal > 0;

    let pct = 0;
    let pctLabel = '';
    if (hasMs) {
        pct = Math.round((msDone / msTotal) * 100);
        pctLabel = msDone + '/' + msTotal + ' 个节点';
    } else if (deadline) {
        const startKey = goal.startDate || (goal.createdAt ? dateUtil.keyOf(new Date(goal.createdAt)) : today);
        const totalDays = Math.max(1, daysBetween(startKey, deadline));
        const elapsed = Math.max(0, Math.min(totalDays, daysBetween(startKey, today)));
        pct = Math.round((elapsed / totalDays) * 100);
        pctLabel = '时间过去 ' + pct + '%';
    }

    return {
        id: goal.id,
        kind: 'long',
        title: goal.title,
        note: goal.note || '',
        category: goal.category || 'all',
        catName: category ? category.name : '长期',
        color: category ? category.color : '#7E63E8',
        soft: category ? category.soft : 'rgba(126, 99, 232, 0.12)',
        deadline: deadline,
        deadlineText: deadline ? dateUtil.mdLabel(deadline) : '',
        days: days,
        daysText: daysText,
        overdue: overdue,
        milestones: milestones,
        msTotal: msTotal,
        msDone: msDone,
        hasMs: hasMs,
        pct: pct,
        pctLabel: pctLabel,
        done: hasMs ? msDone >= msTotal && msTotal > 0 : false,
    };
}

/** 周期目标：本周 / 本月做到多少 */
function periodGoalView(goal, stats, theme) {
    const value = goal.metric === 'doneCount' ? stats.categoryDone : stats.activeDays;
    const target = goal.target || 1;
    const pct = Math.min(100, Math.round((value / target) * 100));
    const category = goal.category && goal.category !== 'all' ? stages.getCategory(goal.category) : null;

    return {
        id: goal.id,
        kind: goal.period === 'month' ? 'month' : 'week',
        title: goal.title,
        period: goal.period === 'month' ? 'month' : 'week',
        periodLabel: goal.period === 'month' ? '本月' : '本周',
        metric: goal.metric || 'checkDays',
        category: goal.category || 'all',
        catName: category ? category.name : '全部',
        color: category ? category.color : theme ? theme.accent : '#F2703F',
        target: target,
        value: value,
        unitText: goal.metric === 'doneCount' ? '次' : '天',
        pct: pct,
        done: value >= target,
    };
}

/** 今日页顶部的倒计时：优先取最近一个还没到期的长期目标 */
function nearestLongGoal(goals, todayKey) {
    const today = todayKey || dateUtil.todayKey();
    const list = (goals || []).filter((goal) => goal.kind === 'long');
    if (!list.length) {
        return null;
    }
    const views = list.map((goal) => longGoalView(goal, today));
    const future = views
        .filter((item) => item.days !== null && item.days >= 0)
        .sort((a, b) => a.days - b.days);
    if (future.length) {
        return future[0];
    }
    return views.sort((a, b) => (b.days || 0) - (a.days || 0))[0];
}

module.exports = {
    daysBetween: daysBetween,
    longGoalView: longGoalView,
    periodGoalView: periodGoalView,
    nearestLongGoal: nearestLongGoal,
};
