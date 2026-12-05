/**
 * 周课表网格：把「每周固定、带时间的课」排成一周七列的格子。
 * 今日页给大学及以上的人看的那块课表就是它算出来的。
 */

const dateUtil = require('./date');
const scheduleUtil = require('./schedule');
const tasksUtil = require('./tasks');

function minutesOf(hhmm) {
    const parts = String(hhmm || '').split(':');
    const hour = Number(parts[0]);
    const minute = Number(parts[1]);
    if (isNaN(hour) || isNaN(minute)) {
        return null;
    }
    return hour * 60 + minute;
}

/** 起止时间落在第几节到第几节 */
function periodRange(task) {
    const start = minutesOf(task.start);
    const end = minutesOf(task.end);
    if (start === null || end === null) {
        return null;
    }
    let from = 0;
    let to = 0;
    scheduleUtil.PERIODS.forEach((period) => {
        const ps = minutesOf(period.start);
        if (ps <= start) {
            from = period.idx;
        }
        if (ps < end) {
            to = period.idx;
        }
    });
    if (!from) {
        from = 1;
    }
    if (!to || to < from) {
        to = from;
    }
    return { from: from, to: to };
}

/** 一门课能不能进课表：得是每周固定、有具体时间 */
function isCourse(task) {
    if (!task || task.active === false) {
        return false;
    }
    if (task.repeat !== 'weekly') {
        return false;
    }
    if (!(task.weekdays || []).length) {
        return false;
    }
    return !!periodRange(task);
}

/**
 * options: { tasks, prefs, todayKey, rowHeight }
 * 返回 { cols, rows, rowHeight, height, count, empty, todayIndex }
 */
function buildGrid(options) {
    const opts = options || {};
    const tasks = (opts.tasks || []).filter(isCourse);
    const prefs = opts.prefs || {};
    const todayKey = opts.todayKey || dateUtil.todayKey();
    const rowHeight = opts.rowHeight || 62;

    const week = dateUtil.weekDays(todayKey);

    let minIdx = 12;
    let maxIdx = 1;
    const courses = [];

    tasks.forEach((task) => {
        const range = periodRange(task);
        if (!range) {
            return;
        }
        minIdx = Math.min(minIdx, range.from);
        maxIdx = Math.max(maxIdx, range.to);
        courses.push({ task: task, from: range.from, to: range.to });
    });

    if (!courses.length) {
        return {
            cols: [],
            rows: [],
            rowHeight: rowHeight,
            height: 0,
            count: 0,
            empty: true,
            todayIndex: -1,
        };
    }

    minIdx = Math.max(1, minIdx);
    maxIdx = Math.min(scheduleUtil.PERIODS.length, maxIdx);
    const span = maxIdx - minIdx + 1;

    const rows = [];
    for (let idx = minIdx; idx <= maxIdx; idx += 1) {
        const period = scheduleUtil.PERIODS[idx - 1];
        rows.push({
            idx: idx,
            label: String(idx),
            start: period.start,
            top: (idx - minIdx) * rowHeight,
        });
    }

    let todayIndex = -1;

    const cols = week.map((day, index) => {
        const weekday = dateUtil.weekdayOf(day.key);
        const isToday = day.key === todayKey;
        if (isToday) {
            todayIndex = index;
        }
        const blocks = [];
        courses.forEach((entry) => {
            if ((entry.task.weekdays || []).indexOf(weekday) === -1) {
                return;
            }
            if (!tasksUtil.appliesOn(entry.task, day.key, prefs)) {
                return;
            }
            const cat = entry.task.category || 'study';
            blocks.push({
                id: entry.task.id,
                title: entry.task.title,
                short: shortTitle(entry.task.title),
                place: entry.task.place || '',
                start: entry.task.start,
                end: entry.task.end,
                top: (entry.from - minIdx) * rowHeight + 3,
                height: (entry.to - entry.from + 1) * rowHeight - 6,
                category: cat,
                color: colorOf(cat),
                soft: softOf(cat),
            });
        });
        blocks.sort((a, b) => a.top - b.top);
        return {
            key: day.key,
            name: day.week,
            isToday: isToday,
            isWeekend: weekday === 0 || weekday === 6,
            blocks: blocks,
            hasCourse: blocks.length > 0,
        };
    });

    return {
        cols: cols,
        rows: rows,
        rowHeight: rowHeight,
        height: span * rowHeight,
        count: courses.length,
        empty: false,
        todayIndex: todayIndex,
        span: span,
        minIdx: minIdx,
        maxIdx: maxIdx,
    };
}

/** 格子里放不下全名，掐到 6 个字 */
function shortTitle(title) {
    const text = String(title || '').replace(/\s+/g, '');
    if (text.length <= 6) {
        return text;
    }
    return text.slice(0, 6);
}

const COLORS = {
    study: '#4B7BE0',
    food: '#E8862E',
    work: '#7E63E8',
    daily: '#2FA87E',
};

const SOFTS = {
    study: 'rgba(75, 123, 224, 0.14)',
    food: 'rgba(232, 134, 46, 0.14)',
    work: 'rgba(126, 99, 232, 0.14)',
    daily: 'rgba(47, 168, 126, 0.14)',
};

function colorOf(cat) {
    return COLORS[cat] || COLORS.study;
}

function softOf(cat) {
    return SOFTS[cat] || SOFTS.study;
}

/** 今天有几节课、下一节是什么，给课表卡片的抬头用 */
function todaySummary(grid, nowMin) {
    if (!grid || grid.empty || grid.todayIndex < 0) {
        return { count: 0, text: '这周还没有课' };
    }
    const col = grid.cols[grid.todayIndex];
    const count = col.blocks.length;
    if (!count) {
        return { count: 0, text: '今天没课' };
    }
    const now = nowMin === undefined ? dateUtil.nowMinutes() : nowMin;
    let next = null;
    col.blocks.forEach((block) => {
        const start = minutesOf(block.start);
        if (start !== null && start >= now && !next) {
            next = block;
        }
    });
    if (next) {
        return { count: count, text: '今天 ' + count + ' 节 · 下一节 ' + next.start + ' ' + next.title };
    }
    return { count: count, text: '今天 ' + count + ' 节 · 都上完了' };
}

module.exports = {
    periodRange: periodRange,
    isCourse: isCourse,
    buildGrid: buildGrid,
    todaySummary: todaySummary,
    shortTitle: shortTitle,
};
