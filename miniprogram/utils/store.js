/**
 * 本地数据层：全部落 wx.storage，不依赖网络。
 * 页面只调用这里的方法，不直接碰 storage key。
 */

const KEYS = {
    profile: 'wgk_profile_v1',
    tasks: 'wgk_tasks_v1',
    checkins: 'wgk_checkins_v1',
    meals: 'wgk_meals_v1',
    goals: 'wgk_goals_v1',
    countdowns: 'wgk_countdowns_v1',
};

const MAX_MEALS = 240;
const CHECKIN_KEEP_DAYS = 400;

const DEFAULT_PROFILE = {
    nickname: '',
    stage: '',
    prefs: {},
    theme: 'cream',
    bgImage: '',
    remind: {
        enabled: true,
        lead: 5,
        quietFrom: '22:30',
        quietTo: '07:00',
    },
    createdAt: 0,
};

function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function read(key, fallback) {
    try {
        const value = wx.getStorageSync(key);
        if (value === '' || value === null || value === undefined) {
            return fallback;
        }
        return value;
    } catch (error) {
        return fallback;
    }
}

function write(key, value) {
    try {
        wx.setStorageSync(key, value);
        return true;
    } catch (error) {
        return false;
    }
}

/* ---------------- 个人资料 ---------------- */

function getProfile() {
    const raw = read(KEYS.profile, null);
    if (!raw || typeof raw !== 'object') {
        return Object.assign({}, DEFAULT_PROFILE);
    }
    const profile = Object.assign({}, DEFAULT_PROFILE, raw);
    profile.remind = Object.assign({}, DEFAULT_PROFILE.remind, raw.remind || {});
    profile.prefs = raw.prefs && typeof raw.prefs === 'object' ? raw.prefs : {};
    return profile;
}

function saveProfile(patch) {
    const next = Object.assign({}, getProfile(), patch || {});
    if (patch && patch.remind) {
        next.remind = Object.assign({}, getProfile().remind, patch.remind);
    }
    write(KEYS.profile, next);
    return next;
}

/* ---------------- 事项 ---------------- */

function getTasks() {
    const list = read(KEYS.tasks, []);
    if (!Array.isArray(list)) {
        return [];
    }
    return list;
}

function saveTasks(list) {
    write(KEYS.tasks, list);
    return list;
}

function getTask(id) {
    const list = getTasks();
    for (let i = 0; i < list.length; i += 1) {
        if (list[i].id === id) {
            return list[i];
        }
    }
    return null;
}

function upsertTask(task) {
    const list = getTasks();
    const next = Object.assign({}, task);
    if (!next.id) {
        next.id = uid('t');
        next.createdAt = Date.now();
        list.push(next);
    } else {
        let hit = false;
        for (let i = 0; i < list.length; i += 1) {
            if (list[i].id === next.id) {
                list[i] = Object.assign({}, list[i], next);
                hit = true;
                break;
            }
        }
        if (!hit) {
            list.push(next);
        }
    }
    saveTasks(list);
    return next;
}

function removeTask(id) {
    const list = getTasks().filter((item) => item.id !== id);
    saveTasks(list);

    const map = getCheckins();
    let changed = false;
    Object.keys(map).forEach((key) => {
        if (key.indexOf(id + '|') === 0) {
            delete map[key];
            changed = true;
        }
    });
    if (changed) {
        write(KEYS.checkins, map);
    }
    return true;
}

/** 批量删掉某个来源的事项（比如重新导入课表前先清掉旧的课程） */
function removeBySource(source) {
    const kept = [];
    let removed = 0;
    getTasks().forEach((task) => {
        if (task.source === source) {
            removed += 1;
        } else {
            kept.push(task);
        }
    });
    saveTasks(kept);
    return removed;
}

function addPresets(presets, source) {
    const list = getTasks();
    const created = [];
    (presets || []).forEach((preset) => {
        const task = Object.assign(
            {
                category: 'study',
                start: '',
                end: '',
                repeat: 'daily',
                weekdays: [],
                date: '',
                everyMinutes: 0,
                windowStart: '08:00',
                windowEnd: '22:00',
                active: true,
            },
            preset
        );
        task.id = uid('t');
        task.source = source || 'preset';
        task.createdAt = Date.now();
        list.push(task);
        created.push(task);
    });
    saveTasks(list);
    return created;
}

/* ---------------- 打卡记录 ---------------- */

function checkinKey(taskId, dateKey) {
    return taskId + '|' + dateKey;
}

function getCheckins() {
    const map = read(KEYS.checkins, {});
    if (!map || typeof map !== 'object') {
        return {};
    }
    return map;
}

function getCheckin(taskId, dateKey) {
    const map = getCheckins();
    return map[checkinKey(taskId, dateKey)] || null;
}

function toggleCheckin(taskId, dateKey) {
    const map = getCheckins();
    const key = checkinKey(taskId, dateKey);
    const current = map[key];
    const now = Date.now();
    if (current && current.count > 0) {
        delete map[key];
        write(KEYS.checkins, map);
        return { checked: false, count: 0, last: 0 };
    }
    map[key] = { count: 1, first: now, last: now };
    write(KEYS.checkins, map);
    return { checked: true, count: 1, last: now };
}

/** 循环事项：点一次就累加一次，不清零 */
function bumpCheckin(taskId, dateKey) {
    const map = getCheckins();
    const key = checkinKey(taskId, dateKey);
    const current = map[key] || { count: 0, first: Date.now() };
    const next = {
        count: (current.count || 0) + 1,
        first: current.first || Date.now(),
        last: Date.now(),
    };
    map[key] = next;
    write(KEYS.checkins, map);
    return next;
}

function undoCheckin(taskId, dateKey) {
    const map = getCheckins();
    const key = checkinKey(taskId, dateKey);
    const current = map[key];
    if (!current) {
        return null;
    }
    if (current.count > 1) {
        current.count -= 1;
        map[key] = current;
        write(KEYS.checkins, map);
        return current;
    }
    delete map[key];
    write(KEYS.checkins, map);
    return null;
}

function pruneCheckins(todayKey) {
    const map = getCheckins();
    const keys = Object.keys(map);
    if (!keys.length) {
        return;
    }
    const limit = new Date(todayKey.replace(/-/g, '/'));
    limit.setDate(limit.getDate() - CHECKIN_KEEP_DAYS);
    const limitText = limit.getFullYear() + '-' + (limit.getMonth() + 1 < 10 ? '0' : '') + (limit.getMonth() + 1) + '-' + (limit.getDate() < 10 ? '0' : '') + limit.getDate();
    let changed = false;
    keys.forEach((key) => {
        const date = key.split('|')[1] || '';
        if (date && date < limitText) {
            delete map[key];
            changed = true;
        }
    });
    if (changed) {
        write(KEYS.checkins, map);
    }
}

/* ---------------- 美食记录 ---------------- */

function getMeals() {
    const list = read(KEYS.meals, []);
    if (!Array.isArray(list)) {
        return [];
    }
    return list;
}

function persistImage(tempPath) {
    if (!tempPath) {
        return '';
    }
    if (tempPath.indexOf('http') === 0) {
        return tempPath;
    }
    try {
        if (tempPath.indexOf('wxfile://') === 0 || tempPath.indexOf('store') > -1) {
            return tempPath;
        }
        const fs = wx.getFileSystemManager();
        return fs.saveFileSync(tempPath);
    } catch (error) {
        return tempPath;
    }
}

function addMeal(meal) {
    const list = getMeals();
    const item = Object.assign(
        {
            id: uid('m'),
            dateKey: '',
            slot: 'lunch',
            title: '',
            rating: 3,
            note: '',
            image: '',
            createdAt: Date.now(),
        },
        meal
    );
    item.image = persistImage(item.image);
    list.unshift(item);

    while (list.length > MAX_MEALS) {
        const dropped = list.pop();
        removeImageFile(dropped && dropped.image);
    }
    write(KEYS.meals, list);
    return item;
}

function removeImageFile(path) {
    if (!path || path.indexOf('wxfile://') !== 0) {
        return;
    }
    try {
        wx.getFileSystemManager().unlink({
            filePath: path,
            success() {},
            fail() {},
        });
    } catch (error) {
        // 忽略：文件可能已被系统清理
    }
}

function removeMeal(id) {
    const list = getMeals();
    const kept = [];
    list.forEach((item) => {
        if (item.id === id) {
            removeImageFile(item.image);
        } else {
            kept.push(item);
        }
    });
    write(KEYS.meals, kept);
    return kept;
}

/* ---------------- 目标 ---------------- */

function getGoals() {
    const list = read(KEYS.goals, []);
    if (!Array.isArray(list)) {
        return [];
    }
    return list;
}

function upsertGoal(goal) {
    const list = getGoals();
    const next = Object.assign({}, goal);
    if (!next.id) {
        next.id = uid('g');
        next.createdAt = Date.now();
        list.push(next);
    } else {
        let hit = false;
        for (let i = 0; i < list.length; i += 1) {
            if (list[i].id === next.id) {
                list[i] = Object.assign({}, list[i], next);
                hit = true;
                break;
            }
        }
        if (!hit) {
            list.push(next);
        }
    }
    write(KEYS.goals, list);
    return next;
}

function removeGoal(id) {
    write(KEYS.goals, getGoals().filter((item) => item.id !== id));
    return true;
}

/* ---------------- 倒计时 ---------------- */

function getCountdowns() {
    const list = read(KEYS.countdowns, []);
    if (!Array.isArray(list)) {
        return [];
    }
    return list;
}

function upsertCountdown(item) {
    const list = getCountdowns();
    const next = Object.assign({}, item);
    if (!next.id) {
        next.id = uid('cd');
        next.createdAt = Date.now();
        list.push(next);
    } else {
        let hit = false;
        for (let i = 0; i < list.length; i += 1) {
            if (list[i].id === next.id) {
                list[i] = Object.assign({}, list[i], next);
                hit = true;
                break;
            }
        }
        if (!hit) {
            list.push(next);
        }
    }
    write(KEYS.countdowns, list);
    return next;
}

function removeCountdown(id) {
    write(KEYS.countdowns, getCountdowns().filter((item) => item.id !== id));
    return true;
}

/* ---------------- 其它 ---------------- */

function clearAll() {
    Object.keys(KEYS).forEach((name) => {
        try {
            wx.removeStorageSync(KEYS[name]);
        } catch (error) {
            // ignore
        }
    });
}

module.exports = {
    KEYS: KEYS,
    uid: uid,
    getProfile: getProfile,
    saveProfile: saveProfile,
    getTasks: getTasks,
    saveTasks: saveTasks,
    getTask: getTask,
    upsertTask: upsertTask,
    removeTask: removeTask,
    removeBySource: removeBySource,
    addPresets: addPresets,
    getCheckins: getCheckins,
    getCheckin: getCheckin,
    checkinKey: checkinKey,
    toggleCheckin: toggleCheckin,
    bumpCheckin: bumpCheckin,
    undoCheckin: undoCheckin,
    pruneCheckins: pruneCheckins,
    getMeals: getMeals,
    addMeal: addMeal,
    removeMeal: removeMeal,
    getGoals: getGoals,
    upsertGoal: upsertGoal,
    removeGoal: removeGoal,
    getCountdowns: getCountdowns,
    upsertCountdown: upsertCountdown,
    removeCountdown: removeCountdown,
    clearAll: clearAll,
};
