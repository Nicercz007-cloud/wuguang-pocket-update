/**
 * 倒计时：算剩余的天/时/分/秒，以及从设定那天到目标的进度。
 * 存的是「日期 + 时刻」，所以同一天内也会自己往前走。
 */

const dateUtil = require('./date');

const PALETTE = ['#F2703F', '#4B7BE0', '#7E63E8', '#2FA87E', '#E8862E', '#D9538A'];

function pad2(value) {
    const num = Number(value);
    return num < 10 ? '0' + num : '' + num;
}

/** 目标时刻（毫秒）。没填时间就按当天 00:00 算 */
function targetMs(item) {
    const key = (item && item.dateKey) || '';
    if (!key) {
        return null;
    }
    const parts = String(item.time || '00:00').split(':');
    const date = dateUtil.parseKey(key);
    if (isNaN(date.getTime())) {
        return null;
    }
    date.setHours(Number(parts[0]) || 0, Number(parts[1]) || 0, 0, 0);
    return date.getTime();
}

/** 起点时刻：优先取用户自己设的起点，否则用创建时间 */
function startMs(item) {
    if (item && item.startKey) {
        const date = dateUtil.parseKey(item.startKey);
        if (!isNaN(date.getTime())) {
            date.setHours(0, 0, 0, 0);
            return date.getTime();
        }
    }
    if (item && item.createdAt) {
        return item.createdAt;
    }
    return null;
}

function pad3(day) {
    const text = String(day);
    if (text.length >= 3) {
        return text;
    }
    return text.length === 2 ? text : '0' + text;
}

/**
 * 单个倒计时的视图。
 * now 传毫秒时间戳，测试时可注入固定值。
 */
function view(item, now) {
    if (!item || !item.dateKey) {
        return null;
    }
    const nowMs = typeof now === 'number' ? now : Date.now();
    const end = targetMs(item);
    if (end === null) {
        return null;
    }

    const diff = end - nowMs;
    const overdue = diff < 0;
    const left = Math.abs(diff);

    const totalSeconds = Math.floor(left / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    // 大数字固定是天，时分秒放在下面一行，一天以内也照样能看出在走
    const bigNum = String(days);
    const bigUnit = '天';

    let daysText = '';
    if (overdue) {
        daysText = '已经过去 ' + Math.max(1, days + (days >= 1 ? 0 : 1)) + ' 天';
        if (days === 0) {
            daysText = '刚刚过去了';
        }
    } else if (days >= 1) {
        daysText = '还有 ' + days + ' 天';
    } else if (totalSeconds <= 0) {
        daysText = '就是现在';
    } else {
        daysText = '就在今天';
    }

    const begin = startMs(item);
    let pct = 0;
    let progressText = '';
    if (begin !== null && end > begin) {
        const span = end - begin;
        const elapsed = Math.max(0, Math.min(span, nowMs - begin));
        pct = Math.round((elapsed / span) * 100);
        progressText = '已经走过 ' + pct + '%';
    }
    if (overdue) {
        pct = 100;
        progressText = '已到期';
    }

    const colors = PALETTE;
    const color = item.color || colors[Math.abs(hashOf(item.id || item.title || '')) % colors.length];

    return {
        id: item.id,
        title: item.title || '没写名字',
        note: item.note || '',
        dateKey: item.dateKey,
        time: item.time || '00:00',
        targetText: dateUtil.mdLabel(item.dateKey) + (item.time ? ' ' + item.time : ''),
        weekText: dateUtil.weekLabel(item.dateKey),
        days: days,
        overdue: overdue,
        targetAt: end,
        bigNum: bigNum,
        bigUnit: bigUnit,
        clockText: pad3(days) + ' 天 ' + pad2(hours) + ':' + pad2(minutes) + ':' + pad2(seconds),
        hourText: pad2(hours),
        minuteText: pad2(minutes),
        secondText: pad2(seconds),
        daysText: daysText,
        pct: pct,
        progressText: progressText,
        color: color,
        soft: hexSoft(color),
        pinned: !!item.pinned,
    };
}

function hashOf(text) {
    let hash = 0;
    const str = String(text);
    for (let i = 0; i < str.length; i += 1) {
        hash = (hash * 31 + str.charCodeAt(i)) % 100000;
    }
    return hash;
}

/** 把 #RRGGBB 转成淡淡的底色 */
function hexSoft(hex) {
    const text = String(hex || '').replace('#', '');
    if (text.length !== 6) {
        return 'rgba(242, 112, 63, 0.12)';
    }
    const r = parseInt(text.slice(0, 2), 16);
    const g = parseInt(text.slice(2, 4), 16);
    const b = parseInt(text.slice(4, 6), 16);
    return 'rgba(' + r + ', ' + g + ', ' + b + ', 0.12)';
}

/**
 * 列表排序：还没到期的排前面（近的在前），已经过去的按刚过去的排前面。
 * pinned 的永远置顶。
 */
function sortViews(list) {
    return list.filter((item) => !!item).sort((a, b) => {
        if (a.pinned !== b.pinned) {
            return a.pinned ? -1 : 1;
        }
        if (a.overdue !== b.overdue) {
            return a.overdue ? 1 : -1;
        }
        if (a.overdue) {
            return b.targetAt - a.targetAt;
        }
        return a.targetAt - b.targetAt;
    });
}

/** 页面 / 首页条用：把 storage 里的原始列表整体转成视图 */
function viewAll(items, now) {
    return sortViews((items || []).map((item) => view(item, now)));
}

/** 今日页顶部只放最近的几个，避免挤 */
function topViews(items, limit, now) {
    const list = viewAll(items, now).filter((item) => !item.overdue);
    return list.slice(0, limit || 3);
}

/** 新建时的默认值：默认一周后 */
function draft(todayKey) {
    return {
        id: '',
        title: '',
        dateKey: dateUtil.addDays(todayKey || dateUtil.todayKey(), 7),
        time: '',
        startKey: todayKey || dateUtil.todayKey(),
        note: '',
    };
}

module.exports = {
    PALETTE: PALETTE,
    pad2: pad2,
    targetMs: targetMs,
    view: view,
    viewAll: viewAll,
    sortViews: sortViews,
    topViews: topViews,
    draft: draft,
    hexSoft: hexSoft,
};
