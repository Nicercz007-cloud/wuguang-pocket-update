const WEEK_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const WEEK_SHORT = ['日', '一', '二', '三', '四', '五', '六'];

function pad2(value) {
    const num = Number(value);
    return num < 10 ? '0' + num : '' + num;
}

function keyOf(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
}

function parseKey(key) {
    const parts = String(key || '').split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function todayKey() {
    return keyOf(new Date());
}

function addDays(key, amount) {
    const date = parseKey(key);
    date.setDate(date.getDate() + amount);
    return keyOf(date);
}

function weekdayOf(key) {
    return parseKey(key).getDay();
}

function mdLabel(key) {
    const date = parseKey(key);
    return (date.getMonth() + 1) + '月' + date.getDate() + '日';
}

function weekLabel(key) {
    return WEEK_CN[weekdayOf(key)];
}

function minutesOf(hhmm) {
    if (!hhmm) {
        return null;
    }
    const parts = String(hhmm).split(':');
    const hour = Number(parts[0]);
    const minute = Number(parts[1]);
    if (isNaN(hour) || isNaN(minute)) {
        return null;
    }
    return hour * 60 + minute;
}

function hhmmOf(minutes) {
    const total = ((Number(minutes) % 1440) + 1440) % 1440;
    return pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
}

function nowMinutes() {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
}

/** 以周一为首的一周，返回 7 天 */
function weekDays(anchorKey) {
    const weekday = weekdayOf(anchorKey);
    const offset = weekday === 0 ? 6 : weekday - 1;
    const monday = addDays(anchorKey, -offset);
    const list = [];
    for (let i = 0; i < 7; i += 1) {
        const key = addDays(monday, i);
        list.push({
            key: key,
            day: parseKey(key).getDate(),
            week: WEEK_SHORT[weekdayOf(key)],
        });
    }
    return list;
}

/** 42 格月历，周一为首 */
function monthGrid(year, month) {
    const first = new Date(year, month - 1, 1);
    const firstWeekday = first.getDay();
    const offset = firstWeekday === 0 ? 6 : firstWeekday - 1;
    const cells = [];
    for (let i = 0; i < 42; i += 1) {
        const date = new Date(year, month - 1, 1 - offset + i);
        cells.push({
            key: keyOf(date),
            day: date.getDate(),
            week: WEEK_SHORT[date.getDay()],
            inMonth: date.getMonth() === month - 1,
        });
    }
    return cells;
}

function monthDays(year, month) {
    return new Date(year, month, 0).getDate();
}

function prettyDate(key) {
    const today = todayKey();
    if (key === today) {
        return '今天';
    }
    if (key === addDays(today, 1)) {
        return '明天';
    }
    if (key === addDays(today, -1)) {
        return '昨天';
    }
    return mdLabel(key) + ' ' + weekLabel(key);
}

module.exports = {
    WEEK_CN: WEEK_CN,
    WEEK_SHORT: WEEK_SHORT,
    pad2: pad2,
    keyOf: keyOf,
    parseKey: parseKey,
    todayKey: todayKey,
    addDays: addDays,
    weekdayOf: weekdayOf,
    mdLabel: mdLabel,
    weekLabel: weekLabel,
    minutesOf: minutesOf,
    hhmmOf: hhmmOf,
    nowMinutes: nowMinutes,
    weekDays: weekDays,
    monthGrid: monthGrid,
    monthDays: monthDays,
    prettyDate: prettyDate,
};
