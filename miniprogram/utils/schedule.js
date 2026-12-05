/**
 * 教务课表导入。
 *
 * 微信小程序没法直接登录学校教务系统（要账号密码、验证码、校内网，而且不允许随便请求外部域名），
 * 所以这里走的是最实际的一条路：在教务系统里把课表整页复制下来，粘进来，自动认成课程。
 *
 * 能认的常见写法：
 *   高等数学    周一  1-2节   教三201   1-16周
 *   大学英语 周三第3-4节 1-16周 单周 外语楼305
 *   周一 5-6节 线性代数 3-201
 */

/** 常见高校作息，第 1 到第 12 节 */
const PERIODS = [
    { idx: 1, start: '08:00', end: '08:45', part: '上午' },
    { idx: 2, start: '08:55', end: '09:40', part: '上午' },
    { idx: 3, start: '10:00', end: '10:45', part: '上午' },
    { idx: 4, start: '10:55', end: '11:40', part: '上午' },
    { idx: 5, start: '14:00', end: '14:45', part: '下午' },
    { idx: 6, start: '14:55', end: '15:40', part: '下午' },
    { idx: 7, start: '16:00', end: '16:45', part: '下午' },
    { idx: 8, start: '16:55', end: '17:40', part: '下午' },
    { idx: 9, start: '19:00', end: '19:45', part: '晚上' },
    { idx: 10, start: '19:55', end: '20:40', part: '晚上' },
    { idx: 11, start: '20:50', end: '21:35', part: '晚上' },
    { idx: 12, start: '21:45', end: '22:30', part: '晚上' },
];

const WEEKDAY_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const WEEKDAY_MAP = {
    一: 1,
    二: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    日: 0,
    天: 0,
    1: 1,
    2: 2,
    3: 3,
    4: 4,
    5: 5,
    6: 6,
    7: 0,
};

/** 表头、说明行直接丢掉 */
const HEADER_RE = /^(节次|时间|课程名称|课程名|任课教师|教师|学分|备注|合计|星期一|星期二|星期三|星期四|星期五|星期六|星期日|上午|下午|晚上|早|中|晚)$/;

function pad2(value) {
    const num = Number(value);
    return num < 10 ? '0' + num : '' + num;
}

/** 全角转半角，全角空格转普通空格 */
function toHalf(text) {
    return String(text || '')
        .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
        .replace(/\u3000/g, ' ');
}

function minutesOf(hhmm) {
    const parts = String(hhmm || '').split(':');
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

/** 教室长这样：A301、教三201、3号楼、图一 */
function isPlaceToken(token) {
    if (!token || token.length > 14) {
        return false;
    }
    if (/^[A-Za-z]{1,3}\d{2,4}(-\d{1,4})?$/.test(token)) {
        return true;
    }
    if (/^\d{1,2}-\d{3,4}$/.test(token)) {
        return true;
    }
    if (/^\d{3,4}$/.test(token)) {
        return true;
    }
    if (/\d/.test(token) && /(楼|馆|室|场|区|教|实验|中心)/.test(token)) {
        return true;
    }
    if (/^(教|实|图|体|综)[一二三四五六七八九十\d]/.test(token)) {
        return true;
    }
    return false;
}

function weeksTextOf(weeks, parity) {
    if (!weeks || !weeks.length) {
        return '每周';
    }
    const base = weeks[0] === weeks[1] ? weeks[0] + ' 周' : weeks[0] + '-' + weeks[1] + ' 周';
    if (parity === 'odd') {
        return base + ' · 单周';
    }
    if (parity === 'even') {
        return base + ' · 双周';
    }
    return base;
}

/** 解析一行，认不出就返回 null */
function parseLine(raw, options) {
    const opts = options || {};
    const shift = Number(opts.shiftMinutes) || 0;

    let text = toHalf(raw).trim();
    if (!text) {
        return null;
    }
    if (HEADER_RE.test(text.replace(/\s+/g, ''))) {
        return null;
    }

    /* 星期 */
    let weekday = null;
    let hit = text.match(/(?:周|星期|礼拜)\s*([一二三四五六日天])/);
    if (hit) {
        weekday = WEEKDAY_MAP[hit[1]];
        text = text.replace(hit[0], ' ');
    } else {
        hit = text.match(/(?:周|星期)\s*([1-7])/);
        if (hit) {
            weekday = Number(hit[1]) % 7;
            text = text.replace(hit[0], ' ');
        }
    }

    /* 周次（要放在节次前面，否则 1-16 会被当成节次） */
    let weeks = [];
    let parity = '';
    hit = text.match(/(\d{1,2})\s*[-~至到]\s*(\d{1,2})\s*周/);
    if (hit) {
        weeks = [Number(hit[1]), Number(hit[2])];
        text = text.replace(hit[0], ' ');
    } else {
        hit = text.match(/(\d{1,2})\s*周/);
        if (hit) {
            weeks = [Number(hit[1]), Number(hit[1])];
            text = text.replace(hit[0], ' ');
        }
    }
    if (/单周/.test(text)) {
        parity = 'odd';
        text = text.replace(/单周/g, ' ');
    } else if (/双周/.test(text)) {
        parity = 'even';
        text = text.replace(/双周/g, ' ');
    }

    /* 节次 */
    let from = null;
    let to = null;
    hit = text.match(/第?\s*(\d{1,2})\s*[-~至到]\s*(\d{1,2})\s*节/);
    if (hit) {
        from = Number(hit[1]);
        to = Number(hit[2]);
        text = text.replace(hit[0], ' ');
    } else {
        hit = text.match(/第?\s*(\d{1,2})\s*节/);
        if (hit) {
            from = Number(hit[1]);
            to = Number(hit[1]);
            text = text.replace(hit[0], ' ');
        }
    }

    if (weekday === null || from === null) {
        return null;
    }
    if (from > to) {
        const swap = from;
        from = to;
        to = swap;
    }
    from = Math.max(1, Math.min(PERIODS.length, from));
    to = Math.max(1, Math.min(PERIODS.length, to));

    /* 剩下的token里挑教室，剔掉老师名 */
    const tokens = text.split(/\s+/).filter(Boolean);
    let place = '';
    const rest = [];
    tokens.forEach((token) => {
        if (!place && isPlaceToken(token)) {
            place = token;
            return;
        }
        if (/(老师|教师|教授|讲师|助教)$/.test(token)) {
            return;
        }
        rest.push(token);
    });

    let title = rest.join(' ').replace(/\s+/g, ' ').trim();
    title = title.replace(/^[·・,.\-—:]+/, '').replace(/[·・,.\-—:]+$/, '').trim();
    if (!title) {
        return null;
    }

    const startPeriod = PERIODS[from - 1];
    const endPeriod = PERIODS[to - 1];
    const startMin = minutesOf(startPeriod.start) + shift;
    const endMin = minutesOf(endPeriod.end) + shift;

    return {
        title: title.slice(0, 20),
        category: 'study',
        weekday: weekday,
        weekdayText: WEEKDAY_CN[weekday],
        from: from,
        to: to,
        start: hhmmOf(startMin),
        end: hhmmOf(endMin),
        spanText: hhmmOf(startMin) + '–' + hhmmOf(endMin),
        place: place,
        weeks: weeks,
        parity: parity,
        weeksText: weeksTextOf(weeks, parity),
        raw: String(raw).trim(),
    };
}

/**
 * 整段文本 → 课程列表
 * options: { shiftMinutes }
 */
function parseSchedule(text, options) {
    const lines = String(text || '').split(/\r?\n/);
    const items = [];
    const seen = {};
    let skipped = 0;

    lines.forEach((line) => {
        if (!line.trim()) {
            return;
        }
        const item = parseLine(line, options);
        if (!item) {
            skipped += 1;
            return;
        }
        const key = item.title + '|' + item.weekday + '|' + item.start;
        if (seen[key]) {
            return;
        }
        seen[key] = true;
        items.push(item);
    });

    items.sort(compareItems);

    return {
        items: items,
        total: items.length,
        skipped: skipped,
        empty: items.length === 0,
    };
}

/** 周一排前面，同一天按节次排 */
function compareItems(a, b) {
    const wa = a.weekday === 0 ? 7 : a.weekday;
    const wb = b.weekday === 0 ? 7 : b.weekday;
    if (wa !== wb) {
        return wa - wb;
    }
    return (a.from || 0) - (b.from || 0);
}

/** 某个时刻落在第几节 */
function indexOfTime(hhmm) {
    const target = minutesOf(hhmm);
    if (target === null) {
        return 0;
    }
    let idx = 0;
    PERIODS.forEach((period) => {
        if (minutesOf(period.start) <= target) {
            idx = period.idx;
        }
    });
    return idx;
}

/**
 * 日历文件（.ics）：很多教务系统、超星、手机日历都能导出这个。
 * 一行一门课，标准 iCalendar 格式。
 */
function parseIcs(text) {
    const src = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    // iCalendar 允许用「空格开头的续行」折断长字段，先拼回来
    const unfolded = src.replace(/\n[ \t]/g, '');
    const items = [];

    unfolded.split('BEGIN:VEVENT').slice(1).forEach((chunk) => {
        const body = chunk.split('END:VEVENT')[0] || '';
        const pick = (key) => {
            const re = new RegExp('^' + key + '(?:;[^:\\n]*)?:(.*)$', 'im');
            const m = body.match(re);
            return m ? m[1].trim() : '';
        };

        const title = pick('SUMMARY').replace(/\\,/g, ',').replace(/\\;/g, ';').trim();
        if (!title) {
            return;
        }
        const location = pick('LOCATION').replace(/\\,/g, ',').trim();
        const dtstart = pick('DTSTART');
        const dtend = pick('DTEND');
        if (!dtstart) {
            return;
        }

        const digits = dtstart.replace(/[^0-9T]/g, '');
        const datePart = digits.slice(0, 8);
        if (datePart.length !== 8) {
            return;
        }
        const date = new Date(
            Number(datePart.slice(0, 4)),
            Number(datePart.slice(4, 6)) - 1,
            Number(datePart.slice(6, 8))
        );
        if (isNaN(date.getTime())) {
            return;
        }
        // 全天事件不进课表，课表得有节次
        const timePart = digits.length >= 13 ? digits.slice(9, 13) : '';
        if (timePart.length !== 4) {
            return;
        }

        const start = timePart.slice(0, 2) + ':' + timePart.slice(2, 4);
        let end = '';
        const endDigits = dtend.replace(/[^0-9T]/g, '');
        if (endDigits.length >= 13) {
            end = endDigits.slice(9, 11) + ':' + endDigits.slice(11, 13);
        }
        if (!end) {
            end = hhmmOf((minutesOf(start) || 480) + 45);
        }

        const from = indexOfTime(start) || 1;
        const to = Math.max(from, indexOfTime(end) || from);

        items.push({
            title: title.slice(0, 20),
            category: 'study',
            weekday: date.getDay(),
            weekdayText: WEEKDAY_CN[date.getDay()],
            from: from,
            to: to,
            start: start,
            end: end,
            spanText: start + '–' + end,
            place: location,
            weeks: [],
            parity: '',
            weeksText: '每周',
            raw: title,
        });
    });

    items.sort(compareItems);
    return {
        mode: 'ics',
        items: items,
        total: items.length,
        skipped: 0,
        empty: items.length === 0,
    };
}

/** 网页 / Excel 另存为网页：扒成纯文本再走行解析 */
function htmlToText(html) {
    return String(html || '')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(tr|p|div|h[1-6]|li|table)>/gi, '\n')
        .replace(/<\/(td|th)>/gi, '  ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/[ \t]+/g, ' ');
}

/**
 * 万能入口：文本、CSV、网页、日历文件都能丢进来。
 * 会自动判断是什么格式。
 */
function parseAny(text, options) {
    const src = String(text || '');
    if (/BEGIN:VCALENDAR|BEGIN:VEVENT/i.test(src)) {
        return parseIcs(src);
    }
    let body = src;
    let mode = 'text';
    if (/<t(able|r|d)[\s>]/i.test(src)) {
        body = htmlToText(src);
        mode = 'html';
    }
    const result = parseSchedule(body, options);
    return {
        mode: mode,
        items: result.items,
        total: result.total,
        skipped: result.skipped,
        empty: result.empty,
    };
}

/** 课程 → 事项。每次上课是一件「每周循环」的事 */
function toTasks(items) {
    return (items || []).map((item) => {
        const weekdays = [item.weekday];
        const task = {
            title: item.title,
            category: 'study',
            start: item.start,
            end: item.end,
            repeat: 'weekly',
            weekdays: weekdays,
            place: item.place || '',
            note: item.weeksText,
            weeks: item.weeks && item.weeks.length ? item.weeks : [],
            weekParity: item.parity || '',
            active: true,
        };
        return task;
    });
}

/** 按周几分组，给预览用 */
function groupByWeekday(items) {
    const groups = [];
    const map = {};
    [1, 2, 3, 4, 5, 6, 0].forEach((day) => {
        map[day] = { day: day, name: WEEKDAY_CN[day], items: [] };
    });
    (items || []).forEach((item) => {
        if (map[item.weekday]) {
            map[item.weekday].items.push(item);
        }
    });
    [1, 2, 3, 4, 5, 6, 0].forEach((day) => {
        if (map[day].items.length) {
            groups.push(map[day]);
        }
    });
    return groups;
}

function sample() {
    return [
        '高等数学 A    周一  1-2节    教三201    1-16周',
        '大学英语      周一  3-4节    外语楼305  1-16周',
        '线性代数      周二  1-2节    教三105    1-16周',
        '大学物理      周二  5-6节    理科楼401  1-16周',
        '体育（篮球）  周三  3-4节    体育馆     1-16周',
        '数据结构      周三  5-6节    计算机楼302  1-16周',
        '马克思主义基本原理  周四  1-2节  文科楼208  1-8周',
        '高等数学 A    周四  3-4节    教三201    1-16周',
        '大学英语      周五  1-2节    外语楼305  1-16周',
    ].join('\n');
}

/** 给页面用：把课程按周几分好组，并带上序号，方便单条删除 */
function preview(text, options) {
    const result = parseAny(text, options);
    const groups = groupByWeekday(result.items);
    let seq = 0;
    groups.forEach((group) => {
        group.items = group.items.map((item) => {
            seq += 1;
            return Object.assign({}, item, { seq: seq });
        });
    });
    return {
        mode: result.mode || 'text',
        groups: groups,
        total: result.total,
        skipped: result.skipped,
        empty: result.empty,
        items: result.items,
    };
}

module.exports = {
    PERIODS: PERIODS,
    WEEKDAY_CN: WEEKDAY_CN,
    parseLine: parseLine,
    parseSchedule: parseSchedule,
    parseIcs: parseIcs,
    parseAny: parseAny,
    htmlToText: htmlToText,
    indexOfTime: indexOfTime,
    toTasks: toTasks,
    groupByWeekday: groupByWeekday,
    preview: preview,
    sample: sample,
    hhmmOf: hhmmOf,
    minutesOf: minutesOf,
};
