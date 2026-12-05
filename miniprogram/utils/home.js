/**
 * 首页骨架：同一个「今日」，六个阶段给出六种不同的排法。
 * 数据都从当天的事项里算，页面只负责画。
 */

const dateUtil = require('./date');
const tasksUtil = require('./tasks');
const stages = require('./stages');
const cdUtil = require('./countdowns');

const SEGMENTS = [
    { key: 'morning', name: '早上', hint: '起床到中午', from: 0, to: 720 },
    { key: 'after', name: '放学后', hint: '下午这一段', from: 720, to: 1110 },
    { key: 'night', name: '睡前', hint: '晚上收个尾', from: 1110, to: 1440 },
];

function anchorOf(item) {
    if (item.anchorMin === null || item.anchorMin === undefined) {
        return null;
    }
    return item.anchorMin;
}

/** 小学生：星星罐 + 三段式 */
function kidView(items, prefs) {
    const target = Number(prefs.starTarget) || 5;
    const done = items.filter((item) => !item.loop && item.done).length;
    const got = Math.min(target, done);
    const stars = [];
    for (let i = 0; i < target; i += 1) {
        stars.push(i < got);
    }

    const segments = SEGMENTS.map((seg) => {
        const list = items.filter((item) => {
            const at = anchorOf(item);
            if (at === null) {
                return false;
            }
            return at >= seg.from && at < seg.to;
        });
        const doneCount = list.filter((item) => item.done).length;
        return {
            key: seg.key,
            name: seg.name,
            hint: seg.hint,
            items: list,
            total: list.length,
            done: doneCount,
            allDone: list.length > 0 && doneCount >= list.length,
            empty: list.length === 0,
        };
    });

    const anytime = items.filter((item) => anchorOf(item) === null);

    return {
        stars: stars,
        starGot: got,
        starTarget: target,
        starPct: target > 0 ? Math.round((got / target) * 100) : 0,
        segments: segments,
        anytime: anytime,
        cheer: got >= target ? '今天的星星罐满了' : got > 0 ? '再攒 ' + (target - got) + ' 颗就满了' : '今天还没攒到星星',
    };
}

/** 初中生：按学科分栏 + 错题提醒 */
function teenView(items) {
    const map = {};
    items.forEach((item) => {
        if (item.loop) {
            return;
        }
        const bucket = map[item.category] || {
            key: item.category,
            name: item.catName,
            color: item.color,
            soft: item.soft,
            total: 0,
            done: 0,
            left: 0,
        };
        bucket.total += 1;
        if (item.done) {
            bucket.done += 1;
        } else {
            bucket.left += 1;
        }
        map[item.category] = bucket;
    });

    const order = ['study', 'daily', 'food', 'work'];
    const subjects = order
        .filter((key) => map[key] && map[key].total > 0)
        .map((key) => {
            const bucket = map[key];
            bucket.pct = bucket.total > 0 ? Math.round((bucket.done / bucket.total) * 100) : 0;
            return bucket;
        });

    return { subjects: subjects };
}

/** 高中生：考试倒计时当主角 */
function examView(prefs, todayKey, items) {
    let exam = null;
    if (prefs && prefs.examDate) {
        const target = dateUtil.parseKey(prefs.examDate);
        const today = dateUtil.parseKey(todayKey);
        if (!isNaN(target.getTime())) {
            const days = Math.round((target.getTime() - today.getTime()) / 86400000);
            exam = {
                days: days,
                numText: days >= 0 ? String(days) : String(Math.abs(days)),
                unit: days >= 0 ? '天' : '天前',
                dateText: dateUtil.mdLabel(prefs.examDate),
                title: '距离那天',
                overdue: days < 0,
                soon: days >= 0 && days <= 30,
            };
        }
    }
    const real = items.filter((item) => !item.loop);
    const done = real.filter((item) => item.done).length;
    return {
        exam: exam,
        paperDone: done,
        paperTotal: real.length,
        paperLeft: real.length - done,
        paperPct: real.length > 0 ? Math.round((done / real.length) * 100) : 0,
    };
}

/** 大学生：今天几节课 + 七天内到期的日子 */
function campusView(items, countdowns, todayKey) {
    const courseCount = items.filter((item) => item.repeat === 'weekly').length;
    const ddl = [];
    cdUtil.viewAll(countdowns, Date.now()).forEach((item) => {
        if (item.overdue || item.days > 7) {
            return;
        }
        ddl.push({
            id: item.id,
            title: item.title,
            days: item.days,
            daysText: item.days === 0 ? '今天' : item.days + ' 天后',
            color: item.color,
            urgent: item.days <= 2,
        });
    });
    return {
        courseCount: courseCount,
        ddl: ddl.slice(0, 3),
        ddlCount: ddl.length,
    };
}

/** 上班族：今天必须交出去的三件事 */
/** 班次表：三班倒 / 两班倒 / 常白班 */
const SHIFT_PLANS = {
    three: [
        { name: '早班', from: 480, to: 960, next: '中班' },
        { name: '中班', from: 960, to: 1440, next: '夜班' },
        { name: '夜班', from: 0, to: 480, next: '早班' },
    ],
    two: [
        { name: '白班', from: 480, to: 1200, next: '夜班' },
        { name: '夜班', from: 1200, to: 480, next: '白班', cross: true },
    ],
    fixed: [{ name: '常白班', from: 540, to: 1110, next: '常白班' }],
};

function hhmmSafe(minutes) {
    if (minutes >= 1440) {
        return '24:00';
    }
    return dateUtil.hhmmOf(minutes);
}

function daysBetween(fromKey, toKey) {
    const a = dateUtil.parseKey(fromKey);
    const b = dateUtil.parseKey(toKey);
    return Math.round((b.getTime() - a.getTime()) / 86400000);
}

function byAnchor(list) {
    return list.slice().sort((a, b) => {
        const am = anchorOf(a);
        const bm = anchorOf(b);
        if (am === null) {
            return 1;
        }
        if (bm === null) {
            return -1;
        }
        return am - bm;
    });
}

/** 上班族·轮班：今天什么班、班内几件事、还有多少没交接 */
function shiftView(items, prefs, todayKey, nowMin) {
    const pattern = SHIFT_PLANS[prefs.shiftPattern] ? prefs.shiftPattern : 'three';
    const plan = SHIFT_PLANS[pattern];
    let idx = 0;
    if (plan.length > 1 && prefs.shiftAnchor) {
        const gap = daysBetween(prefs.shiftAnchor, todayKey);
        idx = ((gap % plan.length) + plan.length) % plan.length;
    }
    const cur = plan[idx] || plan[0];
    const weekday = dateUtil.weekdayOf(todayKey);
    const restDay = weekday === 0 || weekday === 6;
    const isOff = pattern === 'fixed' && restDay;
    const from = cur.from;
    const to = cur.to;

    const inShift = items.filter((item) => {
        const at = anchorOf(item);
        return at !== null && at >= from && at < to;
    });
    const offShift = items.filter((item) => {
        const at = anchorOf(item);
        return at !== null && (at < from || at >= to);
    });
    const pending = items.filter((item) => {
        const at = anchorOf(item);
        return !item.done && at !== null && at < nowMin && at >= from && at < to;
    });

    return {
        shift: {
            name: isOff ? '今天休息' : cur.name,
            short: isOff ? '休' : cur.name.replace('班', ''),
            isOff: isOff,
            pattern: pattern,
            timeText: isOff ? '不上班，安排点自己的事' : hhmmSafe(from) + ' – ' + hhmmSafe(to) + (cur.cross ? ' 次日' : ''),
            hours: isOff ? 0 : Math.round(((to > from ? to : to + 1440) - from) / 60),
            nextName: cur.next || '',
        },
        inShift: inShift,
        offShiftCount: offShift.length,
        handover: pending.length,
    };
}

/** 上班族·教师：今天几节课、还有多少要批 */
function teachView(items, undone, nowMin) {
    const lessons = byAnchor(items.filter((item) => item.repeat === 'weekly'));
    let nextLesson = null;
    for (let i = 0; i < lessons.length; i += 1) {
        if (anchorOf(lessons[i]) !== null && anchorOf(lessons[i]) >= nowMin) {
            nextLesson = {
                title: lessons[i].title,
                start: dateUtil.hhmmOf(anchorOf(lessons[i])),
                inMin: anchorOf(lessons[i]) - nowMin,
            };
            break;
        }
    }
    // 教师语境下「要批的」= 还没做完的学习类事项，周课表本身不算
    const papers = undone.filter((item) => item.repeat !== 'weekly' && item.category === 'study');
    return {
        lessons: lessons,
        lessonCount: lessons.length,
        nextLesson: nextLesson,
        papers: papers.length,
        papersTop: papers.slice(0, 3),
        todoCount: undone.filter((item) => item.repeat !== 'weekly').length,
    };
}

/** 上班族·销售外勤：今日目标还差几件 */
function salesView(real, undone, prefs) {
    const target = Math.max(1, Number(prefs.dailyTarget) || 3);
    const workItems = real.filter((item) => item.category === 'work');
    const hit = workItems.filter((item) => item.done).length;
    const nextList = byAnchor(undone.filter((item) => item.category === 'work'));
    const next = nextList.length ? nextList[0] : (undone.length ? undone[0] : null);
    return {
        target: target,
        hit: hit,
        left: Math.max(0, target - hit),
        pct: Math.min(100, Math.round((hit / target) * 100)),
        reached: hit >= target,
        next: next,
    };
}

function workView(items, prefs, todayKey, nowMin) {
    const real = items.filter((item) => !item.loop);
    const undone = real.filter((item) => !item.done);
    const sorted = byAnchor(undone);
    const top3 = sorted.slice(0, 3);
    const job = stages.jobOf(prefs);
    const base = {
        job: job,
        jobName: stages.jobInfo(prefs).name,
        top3: top3,
        restCount: undone.length - top3.length,
        deliverDone: real.length - undone.length,
        deliverTotal: real.length,
        allClear: real.length > 0 && undone.length === 0,
    };
    if (job === 'shift') {
        return Object.assign(base, shiftView(items, prefs, todayKey, nowMin));
    }
    if (job === 'teach') {
        return Object.assign(base, teachView(items, undone, nowMin));
    }
    if (job === 'sales') {
        return Object.assign(base, salesView(real, undone, prefs));
    }
    return base;
}

/** 自由安排：一天只推一件事 + 两个锚点 */
function freeView(items, prefs) {
    const real = items.filter((item) => !item.loop);
    const undone = real.filter((item) => !item.done);
    const focus = undone.length ? undone[0] : null;

    const anchors = [];
    if (prefs && prefs.wakeAt) {
        anchors.push({ key: 'wake', label: '起床', time: prefs.wakeAt, done: true });
    }
    if (prefs && prefs.sleepAt) {
        anchors.push({ key: 'sleep', label: '睡觉', time: prefs.sleepAt, done: false });
    }

    return {
        focus: focus,
        focusLeft: undone.length,
        anchors: anchors,
    };
}

/**
 * options: { stageKey, tasks, checkins, prefs, todayKey, nowMin, countdowns }
 */
function buildHome(options) {
    const opts = options || {};
    const stageKey = opts.stageKey;
    const prefs = opts.prefs || {};
    const todayKey = opts.todayKey || dateUtil.todayKey();
    const arch = stages.archetypeOf(stageKey);

    const day = tasksUtil.buildDay({
        tasks: opts.tasks || [],
        checkins: opts.checkins || {},
        dateKey: todayKey,
        todayKey: todayKey,
        prefs: prefs,
    });

    const base = {
        arch: arch,
        total: day.total,
        done: day.doneCount,
        pct: day.pct,
    };

    if (arch === 'kid') {
        return Object.assign(base, { kid: kidView(day.items, prefs) });
    }
    if (arch === 'teen') {
        return Object.assign(base, { teen: teenView(day.items) });
    }
    if (arch === 'exam') {
        return Object.assign(base, { exam: examView(prefs, todayKey, day.items) });
    }
    if (arch === 'campus') {
        return Object.assign(base, { campus: campusView(day.items, opts.countdowns || [], todayKey) });
    }
    if (arch === 'work') {
        const nowMin = opts.nowMin === undefined || opts.nowMin === null ? dateUtil.nowMinutes() : opts.nowMin;
        return Object.assign(base, { work: workView(day.items, prefs, todayKey, nowMin) });
    }
    return Object.assign(base, { free: freeView(day.items, prefs) });
}

module.exports = {
    SEGMENTS: SEGMENTS,
    buildHome: buildHome,
};
