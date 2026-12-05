/**
 * 时间轴计算：把「事项模板 + 打卡记录」算成一天里从几点到几点的时间轴。
 *
 * 关键约定：
 * - 时间轴按小时排布，有事的格子放卡片，连续的空档合并成一行「空着 N 小时」，可以就地加事；
 * - 循环类事项（每 N 小时）不单独成区，它在时间轴上就是一个块，位置停在「下次该做的那一刻」，
 *   做完之后这个块自动往后跳一格 —— 时间段重置表现为「块在动」，页面结构不变；
 * - 已完成 / 已错过 都留在原来的时间位置上，只降低视觉权重，不再折叠隐藏。
 */

const dateUtil = require('./date');
const stages = require('./stages');

const SLOTS = [
    { key: 'dawn', name: '清晨', range: '05:00 - 09:00' },
    { key: 'morning', name: '上午', range: '09:00 - 11:30' },
    { key: 'noon', name: '中午', range: '11:30 - 14:00' },
    { key: 'afternoon', name: '下午', range: '14:00 - 17:30' },
    { key: 'evening', name: '傍晚', range: '17:30 - 19:30' },
    { key: 'night', name: '晚间', range: '19:30 - 23:00' },
    { key: 'late', name: '深夜', range: '23:00 - 05:00' },
];

const DAY_START = 6;
const DAY_END = 23;

function isLoop(task) {
    return task.repeat === 'interval';
}

/** 现在算第几教学周：优先按开学日期自动算，没设就用设置里手填的 */
function termWeekOf(prefs, dateKey) {
    const p = prefs || {};
    if (p.termStart) {
        const start = dateUtil.parseKey(p.termStart);
        const day = dateUtil.parseKey(dateKey || dateUtil.todayKey());
        if (!isNaN(start.getTime()) && !isNaN(day.getTime())) {
            const diff = Math.floor((day.getTime() - start.getTime()) / 86400000);
            return diff >= 0 ? Math.floor(diff / 7) + 1 : 0;
        }
    }
    return Number(p.termWeek) || 0;
}

/** 课程有周次限制时，只在对应教学周出现 */
function weeksApply(task, dateKey, prefs) {
    const weeks = task.weeks;
    if (!weeks || weeks.length < 2) {
        return true;
    }
    const week = termWeekOf(prefs, dateKey);
    if (!week) {
        // 没设开学日期也没填教学周，就别乱过滤，宁可先都显示
        return true;
    }
    if (week < weeks[0] || week > weeks[1]) {
        return false;
    }
    if (task.weekParity === 'odd' && week % 2 === 0) {
        return false;
    }
    if (task.weekParity === 'even' && week % 2 === 1) {
        return false;
    }
    return true;
}

function appliesOn(task, dateKey, prefs) {
    if (!task || task.active === false) {
        return false;
    }
    const weekday = dateUtil.weekdayOf(dateKey);
    const repeat = task.repeat || 'daily';

    if (prefs && prefs.workdayOnly && task.category === 'work' && (weekday === 0 || weekday === 6)) {
        return false;
    }
    if (repeat === 'once') {
        return task.date === dateKey;
    }
    if (repeat === 'weekday') {
        return weekday >= 1 && weekday <= 5 && weeksApply(task, dateKey, prefs);
    }
    if (repeat === 'weekly') {
        const days = task.weekdays || [];
        return days.indexOf(weekday) > -1 && weeksApply(task, dateKey, prefs);
    }
    return weeksApply(task, dateKey, prefs);
}

function spanText(task) {
    const start = dateUtil.minutesOf(task.start);
    const end = dateUtil.minutesOf(task.end);
    if (start !== null && end !== null) {
        return task.start + ' – ' + task.end;
    }
    if (start !== null) {
        return task.start;
    }
    return '随时';
}

function everyText(minutes) {
    if (minutes % 60 === 0) {
        return (minutes / 60) + ' 小时';
    }
    return minutes + ' 分钟';
}

function repeatText(task) {
    const repeat = task.repeat || 'daily';
    if (repeat === 'daily') {
        return '每天';
    }
    if (repeat === 'weekday') {
        return '工作日';
    }
    if (repeat === 'once') {
        return '仅此一次';
    }
    if (repeat === 'interval') {
        return '每 ' + everyText(task.everyMinutes || 60);
    }
    if (repeat === 'weekly') {
        const days = task.weekdays || [];
        const names = days
            .slice()
            .sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b))
            .map((day) => dateUtil.WEEK_SHORT[day])
            .join('');
        return '每周 ' + names;
    }
    return '每天';
}

/** 循环事项：算它下一次该做的那一刻，以及现在的状态 */
function loopState(task, record, nowMin, isToday) {
    const every = task.everyMinutes || 60;
    const windowStart = dateUtil.minutesOf(task.windowStart);
    const windowEnd = dateUtil.minutesOf(task.windowEnd);
    const start = windowStart === null ? 480 : windowStart;
    const end = windowEnd === null ? 1320 : windowEnd;
    const count = record ? record.count || 0 : 0;
    const last = record && record.last ? record.last : 0;

    const points = [];
    for (let t = start; t <= end; t += every) {
        points.push(t);
    }

    let nextMin = null;
    if (isToday && last) {
        const lastDate = new Date(last);
        nextMin = lastDate.getHours() * 60 + lastDate.getMinutes() + every;
        while (nextMin < start) {
            nextMin += every;
        }
    } else if (isToday) {
        nextMin = points[count] === undefined ? null : points[count];
    } else {
        nextMin = start;
    }

    let status = 'loop';
    let statusText = '';
    let progress = 0;

    if (!isToday) {
        status = 'past';
        statusText = count > 0 ? '记了 ' + count + ' 次' : '没有记录';
    } else if (nextMin === null || nextMin > end) {
        status = 'closed';
        statusText = '今天到点了，明天继续';
        progress = 100;
    } else if (nowMin >= nextMin) {
        status = 'due';
        statusText = '现在可以来一次';
        progress = 100;
    } else {
        status = 'wait';
        statusText = '下次 ' + dateUtil.hhmmOf(nextMin);
        progress = Math.round(((nowMin - start) / Math.max(1, nextMin - start)) * 100);
        progress = Math.max(0, Math.min(100, progress));
        if (nowMin < start) {
            progress = 0;
        }
    }

    return {
        count: count,
        status: status,
        statusText: statusText,
        progress: progress,
        nextMin: nextMin,
        windowStart: start,
        windowEnd: end,
        everyText: everyText(every),
    };
}

/** 把一条任务算成时间轴上的一段 */
function makeItem(task, record, dateKey, nowMin, isToday, isPast) {
    const category = stages.getCategory(task.category);
    const count = record ? record.count || 0 : 0;
    const startMin = dateUtil.minutesOf(task.start);
    const endMin = dateUtil.minutesOf(task.end);

    const item = {
        id: task.id,
        title: task.title,
        note: task.note || '',
        category: category.key,
        catName: category.name,
        color: category.color,
        soft: category.soft,
        repeat: task.repeat || 'daily',
        repeatText: repeatText(task),
        startMin: startMin,
        endMin: endMin,
        spanText: spanText(task),
        place: task.place || '',
        // 这件事实在持续多久（小时）。时间轴按小时分格，长事项只在起点出现，
        // 标出跨了几小时，用户才知道它一直占着后面的时间
        spanHours: startMin !== null && endMin !== null && endMin > startMin
            ? Math.round(((endMin - startMin) / 60) * 10) / 10
            : 0,
        count: count,
        loop: isLoop(task),
        status: 'todo',
        statusText: '待打卡',
        done: false,
        progress: 0,
        anchorMin: startMin,
        canCheck: true,
        canBump: false,
    };

    if (item.loop) {
        const state = loopState(task, record, nowMin, isToday);
        item.count = state.count;
        item.status = state.status;
        item.statusText = state.statusText;
        item.progress = state.progress;
        let anchor = state.nextMin === null ? state.windowEnd : state.nextMin;
        if (isToday && state.status === 'due' && nowMin > anchor) {
            // 已经到点还没做，就把它挪到「现在」这一格，看起来才是此刻该做的事
            anchor = nowMin;
        }
        item.anchorMin = anchor;
        item.loopSpan = dateUtil.hhmmOf(state.windowStart) + ' – ' + dateUtil.hhmmOf(state.windowEnd);
        item.everyText = state.everyText;
        item.canCheck = false;
        item.canBump = isToday && state.status !== 'past' && state.status !== 'closed';
        item.done = false;
        return item;
    }

    if (count > 0) {
        item.done = true;
        item.status = 'done';
        item.statusText = '已完成';
    } else if (!isToday) {
        if (isPast) {
            item.status = 'missed';
            item.statusText = '没打卡';
        } else {
            item.status = 'todo';
            item.statusText = '待打卡';
        }
    } else {
        const deadline = endMin !== null ? endMin : startMin !== null ? startMin + 30 : null;
        if (deadline !== null && nowMin > deadline) {
            item.status = 'missed';
            item.statusText = '已错过 · 可补';
        } else if (startMin !== null && nowMin >= startMin && (endMin === null || nowMin <= endMin)) {
            item.status = 'doing';
            item.statusText = '正在进行';
        } else {
            item.status = 'todo';
            item.statusText = '待打卡';
        }
    }
    return item;
}

/**
 * 时间轴：一天从早到晚，小时为格。
 * options: { tasks, checkins, dateKey, todayKey, nowMin, prefs, filter }
 * filter: 'all' | 'todo' | 'done'
 */
/**
 * 把同一小时里的事项按时间重叠分组成「并行泳道」。
 * 同一簇里互相压着的事项并排放，不重叠的各占一整行。
 */
function layoutGroups(items) {
    const list = (items || []).slice();
    const startOf = (item) => (item.startMin === null || item.startMin === undefined
        ? item.anchorMin
        : item.startMin);
    const endOf = (item) => {
        const start = startOf(item);
        const raw = item.endMin === null || item.endMin === undefined ? start + 30 : item.endMin;
        return Math.max(raw, start + 5);
    };

    // 开始早的在前；同时开始则先放时间长的那件（大块压在左边）
    list.sort((a, b) => {
        const as = startOf(a);
        const bs = startOf(b);
        if (as !== bs) {
            return as - bs;
        }
        return endOf(b) - endOf(a);
    });

    const clusters = [];
    let current = null;
    list.forEach((item) => {
        const start = startOf(item);
        // 没有具体时刻的（「随时」那一类）不参与并行，各占一行
        if (start === null || start === undefined) {
            clusters.push({ spans: [{ item: item, start: 0, end: 0 }], end: -1 });
            current = null;
            return;
        }
        const end = endOf(item);
        if (current && start < current.end) {
            current.spans.push({ item: item, start: start, end: end });
            if (end > current.end) {
                current.end = end;
            }
        } else {
            current = { spans: [{ item: item, start: start, end: end }], end: end };
            clusters.push(current);
        }
    });

    return clusters.map((cluster, index) => {
        // 贪心分道：能塞进已有的道就塞，塞不进就新开一条
        const laneEnds = [];
        cluster.spans.forEach((span) => {
            let lane = 0;
            while (lane < laneEnds.length && laneEnds[lane] > span.start) {
                lane += 1;
            }
            laneEnds[lane] = span.end;
            span.lane = lane;
        });
        const lanes = Math.max(1, laneEnds.length);

        cluster.spans.forEach((span) => {
            span.item.lane = span.lane;
            span.item.laneCount = lanes;
            span.item.parallel = lanes > 1;
        });

        const ordered = cluster.spans
            .slice()
            .sort((a, b) => (a.lane - b.lane) || (a.start - b.start))
            .map((span) => span.item);

        return {
            key: (ordered[0] && ordered[0].id) || 'g' + index,
            lanes: lanes,
            parallel: lanes > 1,
            items: ordered,
        };
    });
}

function buildTimeline(options) {
    const tasks = options.tasks || [];
    const checkins = options.checkins || {};
    const dateKey = options.dateKey || dateUtil.todayKey();
    const todayKey = options.todayKey || dateUtil.todayKey();
    const nowMin = options.nowMin === undefined ? dateUtil.nowMinutes() : options.nowMin;
    const prefs = options.prefs || {};
    const filter = options.filter || 'all';

    const isToday = dateKey === todayKey;
    const isPast = dateKey < todayKey;
    const isFuture = dateKey > todayKey;

    const all = [];
    tasks.forEach((task) => {
        if (!appliesOn(task, dateKey, prefs)) {
            return;
        }
        const record = checkins[task.id + '|' + dateKey] || null;
        all.push(makeItem(task, record, dateKey, nowMin, isToday, isPast));
    });

    let total = 0;
    let doneCount = 0;
    let loopCount = 0;
    let loopDone = 0;
    const catMap = {};

    all.forEach((item) => {
        const cat = catMap[item.category] || {
            key: item.category,
            name: item.catName,
            color: item.color,
            done: 0,
            total: 0,
        };
        if (item.loop) {
            loopCount += 1;
            loopDone += item.count;
        } else {
            total += 1;
            cat.total += 1;
            if (item.done) {
                doneCount += 1;
                cat.done += 1;
            }
        }
        catMap[item.category] = cat;
    });

    let list = all;
    if (filter === 'todo') {
        list = all.filter((item) => !item.done && item.status !== 'closed');
    } else if (filter === 'done') {
        list = all.filter((item) => item.done);
    }

    const hourMap = {};
    const anytime = [];
    list.forEach((item) => {
        if (item.anchorMin === null || item.anchorMin === undefined) {
            anytime.push(item);
            return;
        }
        let hour = Math.floor(item.anchorMin / 60);
        if (hour < 0) {
            hour = 0;
        }
        if (hour > 23) {
            hour = 23;
        }
        if (!hourMap[hour]) {
            hourMap[hour] = [];
        }
        hourMap[hour].push(item);
    });

    // 跨小时的长事项：在它占着的后续每一格里留一条「还在继续」的带子
    const spanMap = {};
    list.forEach((item) => {
        const start = item.startMin === null || item.startMin === undefined
            ? item.anchorMin
            : item.startMin;
        const end = item.endMin;
        if (start === null || start === undefined || end === null || end === undefined || end <= start) {
            return;
        }
        const fromHour = Math.floor(start / 60) + 1;
        const toHour = Math.min(24, Math.ceil(end / 60));
        for (let h = fromHour; h < toHour; h += 1) {
            if (h * 60 >= end) {
                break;
            }
            if (!spanMap[h]) {
                spanMap[h] = [];
            }
            spanMap[h].push({
                key: item.id,
                item: item,
                isFirst: h === fromHour,
                isLast: h + 1 >= toHour || (h + 1) * 60 >= end,
                untilText: dateUtil.hhmmOf(end),
            });
        }
    });

    const hoursWithItems = Object.keys(hourMap).map((key) => Number(key));
    Object.keys(spanMap).forEach((key) => {
        if (hoursWithItems.indexOf(Number(key)) === -1) {
            hoursWithItems.push(Number(key));
        }
    });
    let startHour = DAY_START;
    let endHour = DAY_END;
    if (hoursWithItems.length) {
        const minHour = Math.min.apply(null, hoursWithItems);
        const maxHour = Math.max.apply(null, hoursWithItems);
        startHour = Math.min(DAY_START, minHour);
        endHour = Math.max(DAY_END, Math.min(24, maxHour + 1));
    }

    const rows = [];
    const nowHour = Math.floor(nowMin / 60);

    if (anytime.length) {
        rows.push({
            kind: 'anytime',
            label: '随时',
            items: anytime,
            groups: layoutGroups(anytime),
            isNow: false,
        });
    }

    let cursor = startHour;
    let guard = 0;
    while (cursor < endHour && guard < 30) {
        guard += 1;
        const hourItems = hourMap[cursor] || [];
        const hourSpans = spanMap[cursor] || [];
        if (hourItems.length || hourSpans.length) {
            hourItems.sort((a, b) => a.anchorMin - b.anchorMin);
            rows.push({
                kind: 'hour',
                hour: cursor,
                label: dateUtil.pad2(cursor) + ':00',
                items: hourItems,
                groups: layoutGroups(hourItems),
                spans: hourSpans,
                // 这一格只有延续、没有新开始的事
                spanOnly: hourSpans.length > 0 && hourItems.length === 0,
                isNow: isToday && cursor === nowHour,
                isPast: isToday ? cursor < nowHour : isPast,
            });
            cursor += 1;
        } else {
            let next = cursor;
            while (next < endHour
                && (!hourMap[next] || !hourMap[next].length)
                && (!spanMap[next] || !spanMap[next].length)) {
                next += 1;
            }
            rows.push({
                kind: 'gap',
                from: cursor,
                to: next,
                hours: next - cursor,
                groups: [],
                spans: [],
                label: dateUtil.pad2(cursor) + ':00 – ' + dateUtil.pad2(next) + ':00',
                isNow: isToday && nowHour >= cursor && nowHour < next,
            });
            cursor = next;
        }
    }

    const pending = all.filter(
        (item) => !item.done && item.status !== 'closed' && item.status !== 'past'
    ).length;

    const cats = ['study', 'food', 'work', 'daily']
        .filter((key) => catMap[key] && catMap[key].total > 0)
        .map((key) => catMap[key]);

    return {
        dateKey: dateKey,
        isToday: isToday,
        isPast: isPast,
        isFuture: isFuture,
        rows: rows,
        total: total,
        doneCount: doneCount,
        pct: total > 0 ? Math.round((doneCount / total) * 100) : 0,
        loopCount: loopCount,
        loopDone: loopDone,
        pending: pending,
        cats: cats,
        nowLabel: dateUtil.hhmmOf(nowMin),
        empty: all.length === 0,
        allDone: total > 0 && doneCount >= total,
    };
}

/** 扁平的一天列表，给计划页用 */
function buildDay(options) {
    const timeline = buildTimeline(Object.assign({}, options, { filter: 'all' }));
    const flat = [];
    timeline.rows.forEach((row) => {
        if (row.kind === 'gap') {
            return;
        }
        row.items.forEach((item) => {
            flat.push(item);
        });
    });
    return {
        dateKey: timeline.dateKey,
        isToday: timeline.isToday,
        isPast: timeline.isPast,
        isFuture: timeline.isFuture,
        items: flat,
        total: timeline.total,
        doneCount: timeline.doneCount,
        pct: timeline.pct,
        empty: timeline.empty,
    };
}

function dayProgress(options) {
    const tasks = options.tasks || [];
    const checkins = options.checkins || {};
    const dateKey = options.dateKey;
    const prefs = options.prefs || {};
    let total = 0;
    let done = 0;
    tasks.forEach((task) => {
        if (isLoop(task) || !appliesOn(task, dateKey, prefs)) {
            return;
        }
        total += 1;
        const record = checkins[task.id + '|' + dateKey];
        if (record && record.count > 0) {
            done += 1;
        }
    });
    return {
        total: total,
        done: done,
        pct: total > 0 ? Math.round((done / total) * 100) : 0,
    };
}

function upcoming(options) {
    const tasks = options.tasks || [];
    const checkins = options.checkins || {};
    const dateKey = options.dateKey || dateUtil.todayKey();
    const nowMin = options.nowMin === undefined ? dateUtil.nowMinutes() : options.nowMin;
    const lead = options.lead === undefined ? 5 : options.lead;
    const prefs = options.prefs || {};
    const list = [];

    tasks.forEach((task) => {
        if (isLoop(task) || !appliesOn(task, dateKey, prefs)) {
            return;
        }
        const record = checkins[task.id + '|' + dateKey];
        if (record && record.count > 0) {
            return;
        }
        const startMin = dateUtil.minutesOf(task.start);
        if (startMin === null) {
            return;
        }
        const gap = startMin - nowMin;
        if (gap >= 0 && gap <= lead) {
            list.push({
                id: task.id,
                title: task.title,
                at: task.start,
                gap: gap,
                text: gap === 0 ? '就是现在' : gap + ' 分钟后',
            });
        }
    });
    return list;
}

function rangeStats(options) {
    const tasks = options.tasks || [];
    const checkins = options.checkins || {};
    const fromKey = options.fromKey;
    const toKey = options.toKey;
    const prefs = options.prefs || {};
    const category = options.category || 'all';

    const catCount = {};
    let doneCount = 0;
    let plannedCount = 0;
    let activeDays = 0;

    let cursor = fromKey;
    let guard = 0;
    while (cursor <= toKey && guard < 400) {
        guard += 1;
        const progress = dayProgress({ tasks, checkins, dateKey: cursor, prefs: prefs });
        plannedCount += progress.total;
        doneCount += progress.done;
        if (progress.done > 0) {
            activeDays += 1;
        }
        tasks.forEach((task) => {
            if (isLoop(task) || !appliesOn(task, cursor, prefs)) {
                return;
            }
            if (category !== 'all' && task.category !== category) {
                return;
            }
            const record = checkins[task.id + '|' + cursor];
            if (record && record.count > 0) {
                catCount[task.category] = (catCount[task.category] || 0) + 1;
            }
        });
        cursor = dateUtil.addDays(cursor, 1);
    }

    const categoryDone = category === 'all'
        ? Object.keys(catCount).reduce((sum, key) => sum + catCount[key], 0)
        : catCount[category] || 0;

    return {
        plannedCount: plannedCount,
        doneCount: doneCount,
        activeDays: activeDays,
        categoryDone: categoryDone,
        pct: plannedCount > 0 ? Math.round((doneCount / plannedCount) * 100) : 0,
    };
}

function weekBar(options) {
    const anchor = options.anchorKey || dateUtil.todayKey();
    const days = dateUtil.weekDays(anchor);
    const today = dateUtil.todayKey();
    return days.map((day) => {
        const progress = dayProgress({
            tasks: options.tasks,
            checkins: options.checkins,
            dateKey: day.key,
            prefs: options.prefs,
        });
        return {
            key: day.key,
            day: day.day,
            week: day.week,
            isToday: day.key === today,
            pct: progress.pct,
            hasPlan: progress.total > 0,
        };
    });
}

module.exports = {
    layoutGroups: layoutGroups,
    SLOTS: SLOTS,
    DAY_START: DAY_START,
    DAY_END: DAY_END,
    isLoop: isLoop,
    appliesOn: appliesOn,
    termWeekOf: termWeekOf,
    weeksApply: weeksApply,
    repeatText: repeatText,
    everyText: everyText,
    loopState: loopState,
    makeItem: makeItem,
    buildTimeline: buildTimeline,
    buildDay: buildDay,
    dayProgress: dayProgress,
    upcoming: upcoming,
    rangeStats: rangeStats,
    weekBar: weekBar,
};
