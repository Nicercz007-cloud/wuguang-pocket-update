/**
 * 专注计时：记录今天吃了几个番茄、一共专注多少分钟。
 * 只存本地，不联网。
 */

const dateUtil = require('./date');

const KEY = 'wgk_focus_v1';

function read() {
    try {
        const value = wx.getStorageSync(KEY);
        if (!value || typeof value !== 'object') {
            return { dateKey: '', count: 0, minutes: 0, total: 0 };
        }
        return {
            dateKey: value.dateKey || '',
            count: value.count || 0,
            minutes: value.minutes || 0,
            total: value.total || 0,
        };
    } catch (error) {
        return { dateKey: '', count: 0, minutes: 0, total: 0 };
    }
}

function write(value) {
    try {
        wx.setStorageSync(KEY, value);
    } catch (error) {
        // 存不进去就算了，别把页面弄崩
    }
}

/** 取今天的专注情况，跨天自动归零 */
function getToday() {
    const state = read();
    const today = dateUtil.todayKey();
    if (state.dateKey !== today) {
        return { dateKey: today, count: 0, minutes: 0, total: state.total };
    }
    return state;
}

/** 完成一个番茄 */
function addSession(minutes) {
    const today = dateUtil.todayKey();
    const state = getToday();
    const next = {
        dateKey: today,
        count: state.count + 1,
        minutes: state.minutes + (Number(minutes) || 25),
        total: state.total + (Number(minutes) || 25),
    };
    write(next);
    return next;
}

function clear() {
    const today = dateUtil.todayKey();
    write({ dateKey: today, count: 0, minutes: 0, total: 0 });
    return { dateKey: today, count: 0, minutes: 0, total: 0 };
}

/** 秒数 → mm:ss */
function clockText(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return (m < 10 ? '0' + m : '' + m) + ':' + (s < 10 ? '0' + s : '' + s);
}

module.exports = {
    KEY: KEY,
    getToday: getToday,
    addSession: addSession,
    clear: clear,
    clockText: clockText,
};
