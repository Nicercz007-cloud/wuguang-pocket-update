/**
 * 人群阶段配置。
 * 每个阶段是一整套「专属计划包」：
 *   prefs      专属设置项（上学时间、下班时间、教学周……）
 *   plan.templates  多套日程模板（上学日 / 周末 / 考前冲刺……）
 *   plan.weekGoals  本周目标建议
 *   plan.longGoals  长期目标建议（带节点）
 *   plan.tips       这个阶段最该记住的几句话
 * 选身份之后，设置页、计划页、目标页看到的都是这套东西，不是同一份通用模板。
 */

const STAGES = [
    {
        key: 'primary',
        name: '小学生',
        initial: '小',
        tag: '作业 · 作息 · 小红花',
        greet: '今天也棒棒的',
        intro: '作业写完、早点睡觉，就是很厉害的一天',
        metric: '小红花',
        prefs: [
            { key: 'schoolStart', label: '上学时间', type: 'time', value: '08:00' },
            { key: 'schoolEnd', label: '放学时间', type: 'time', value: '16:30' },
            { key: 'sleepAt', label: '睡觉时间', type: 'time', value: '21:30' },
            { key: 'starTarget', label: '每天小红花', type: 'number', value: '5', unit: '朵' },
        ],
        plan: {
            focus: '先把「作业写完 + 准点睡觉」这两件稳住，别的慢慢来。',
            outline: ['在校时间', '作业', '玩', '睡觉'],
            templates: [
                {
                    key: 'school',
                    name: '上学日',
                    desc: '周一到周五，作业和睡觉是两条主线',
                    when: '周一至周五',
                    presets: [
                        { title: '晨读', category: 'study', start: '07:00', end: '07:20', repeat: 'weekday' },
                        { title: '在学校', category: 'study', start: '08:00', end: '16:30', repeat: 'weekday' },
                        { title: '今日作业', category: 'study', start: '17:00', end: '18:00', repeat: 'weekday' },
                        { title: '练字十分钟', category: 'study', start: '19:30', end: '19:40', repeat: 'weekday' },
                        { title: '整理书包', category: 'daily', start: '20:40', end: '20:50', repeat: 'weekday' },
                        { title: '准点睡觉', category: 'daily', start: '21:30', end: '22:00', repeat: 'daily' },
                        { title: '喝水', category: 'food', repeat: 'interval', everyMinutes: 120, windowStart: '08:00', windowEnd: '20:00' },
                    ],
                },
                {
                    key: 'weekend',
                    name: '周末',
                    desc: '睡饱、出去玩、把周末作业收掉',
                    when: '周六周日',
                    presets: [
                        { title: '睡到自然醒', category: 'daily', start: '08:30', end: '09:00', repeat: 'weekend' },
                        { title: '出去玩一小时', category: 'daily', start: '10:00', end: '11:00', repeat: 'weekend' },
                        { title: '周末作业', category: 'study', start: '15:00', end: '16:00', repeat: 'weekend' },
                        { title: '帮家里做件小事', category: 'daily', start: '17:00', end: '17:20', repeat: 'weekend' },
                        { title: '一起读本书', category: 'study', start: '20:00', end: '20:30', repeat: 'weekend' },
                        { title: '准点睡觉', category: 'daily', start: '21:30', end: '22:00', repeat: 'daily' },
                    ],
                },
                {
                    key: 'exam',
                    name: '考前一周',
                    desc: '作业之外加一点复习，不加太多',
                    when: '考前几天',
                    presets: [
                        { title: '晨读', category: 'study', start: '07:00', end: '07:20', repeat: 'daily' },
                        { title: '在学校', category: 'study', start: '08:00', end: '16:30', repeat: 'weekday' },
                        { title: '错题再看一遍', category: 'study', start: '17:30', end: '18:00', repeat: 'daily' },
                        { title: '今日作业', category: 'study', start: '18:15', end: '19:15', repeat: 'daily' },
                        { title: '背课文', category: 'study', start: '19:40', end: '20:00', repeat: 'daily' },
                        { title: '准点睡觉', category: 'daily', start: '21:30', end: '22:00', repeat: 'daily' },
                    ],
                },
            ],
            weekGoals: [
                { title: '每天作业按时写完', metric: 'checkDays', target: 5, category: 'study' },
                { title: '这周读 3 次课外书', metric: 'doneCount', target: 3, category: 'study' },
                { title: '5 天准点睡觉', metric: 'checkDays', target: 5, category: 'daily' },
            ],
            longGoals: [
                {
                    title: '这学期读完 10 本书',
                    aheadDays: 120,
                    category: 'study',
                    milestones: ['读完第 1 本', '读完第 5 本', '读完第 10 本'],
                },
                {
                    title: '期末数学考到 95',
                    aheadDays: 100,
                    category: 'study',
                    milestones: ['计算题不再错', '应用题读懂题'],
                },
                {
                    title: '连续跳绳 100 下',
                    aheadDays: 45,
                    category: 'daily',
                    milestones: ['连跳 30 下', '连跳 60 下', '连跳 100 下'],
                },
            ],
            tips: [
                '先做难的，再做简单的，那会儿脑子还清醒。',
                '睡前十分钟把书包收好，早上不用满屋找东西。',
            ],
        },
    },
    {
        key: 'junior',
        name: '初中生',
        initial: '初',
        tag: '作业 · 错题 · 体育',
        greet: '稳住节奏就好',
        intro: '科目多了，先把节奏固定下来，比熬夜更管用',
        metric: '错题',
        prefs: [
            { key: 'schoolStart', label: '上学时间', type: 'time', value: '07:20' },
            { key: 'schoolEnd', label: '放学时间', type: 'time', value: '18:00' },
            { key: 'sleepAt', label: '睡觉时间', type: 'time', value: '22:30' },
            { key: 'examDate', label: '大考日期', type: 'date', value: '' },
        ],
        plan: {
            focus: '作业当天清掉，错题攒成册子，体育别断。',
            outline: ['背记', '作业', '错题', '体育'],
            templates: [
                {
                    key: 'school',
                    name: '上课日',
                    desc: '早读背记、晚上作业加错题',
                    when: '周一至周五',
                    presets: [
                        { title: '早读背书', category: 'study', start: '06:40', end: '07:10', repeat: 'weekday' },
                        { title: '在学校', category: 'study', start: '07:20', end: '18:00', repeat: 'weekday' },
                        { title: '当天作业', category: 'study', start: '19:00', end: '20:00', repeat: 'weekday' },
                        { title: '错题订正', category: 'study', start: '20:10', end: '20:40', repeat: 'weekday' },
                        { title: '体育打卡', category: 'daily', start: '20:50', end: '21:10', repeat: 'daily' },
                        { title: '复盘明日课程', category: 'study', start: '21:30', end: '21:45', repeat: 'weekday' },
                        { title: '午餐记录', category: 'food', start: '12:10', end: '12:50', repeat: 'weekday' },
                    ],
                },
                {
                    key: 'weekend',
                    name: '周末补弱',
                    desc: '挑两门最弱的，各啃一小时',
                    when: '周六周日',
                    presets: [
                        { title: '补最弱的一门', category: 'study', start: '09:00', end: '10:00', repeat: 'weekend' },
                        { title: '周末作业', category: 'study', start: '10:30', end: '12:00', repeat: 'weekend' },
                        { title: '错题整理成册', category: 'study', start: '15:00', end: '16:00', repeat: 'weekend' },
                        { title: '运动一小时', category: 'daily', start: '17:00', end: '18:00', repeat: 'weekend' },
                        { title: '看一部纪录片', category: 'daily', start: '20:00', end: '21:00', repeat: 'weekend' },
                        { title: '睡觉', category: 'daily', start: '22:30', end: '23:00', repeat: 'daily' },
                    ],
                },
                {
                    key: 'exam',
                    name: '考前两周',
                    desc: '限时做套卷，把错的地方补回来',
                    when: '考试前两周',
                    presets: [
                        { title: '背记科目轮换', category: 'study', start: '06:30', end: '07:00', repeat: 'daily' },
                        { title: '在学校', category: 'study', start: '07:20', end: '18:00', repeat: 'weekday' },
                        { title: '限时做一套卷', category: 'study', start: '19:00', end: '20:20', repeat: 'daily' },
                        { title: '对答案 + 补漏洞', category: 'study', start: '20:30', end: '21:10', repeat: 'daily' },
                        { title: '体育放松', category: 'daily', start: '21:20', end: '21:40', repeat: 'daily' },
                        { title: '睡觉', category: 'daily', start: '22:30', end: '23:00', repeat: 'daily' },
                    ],
                },
            ],
            weekGoals: [
                { title: '这周错题整理 3 次', metric: 'doneCount', target: 3, category: 'study' },
                { title: '每天运动 30 分钟', metric: 'checkDays', target: 5, category: 'daily' },
                { title: '5 天不熬夜', metric: 'checkDays', target: 5, category: 'daily' },
            ],
            longGoals: [
                {
                    title: '期中进年级前 20',
                    aheadDays: 90,
                    category: 'study',
                    milestones: ['单科先提 10 分', '弱科进班级均分', '总分进前 20'],
                },
                {
                    title: '背完 1600 词',
                    aheadDays: 150,
                    category: 'study',
                    milestones: ['第一轮过完', '第二轮过完', '默写全对'],
                },
                {
                    title: '中考体育满分',
                    aheadDays: 300,
                    category: 'daily',
                    milestones: ['1000 米达标', '跳绳满分', '三项全满'],
                },
            ],
            tips: [
                '错题不是抄一遍就完事，得写清楚当时错在哪一步。',
                '熬夜换来的那一小时，第二天要还三小时。',
            ],
        },
    },
    {
        key: 'senior',
        name: '高中生',
        initial: '高',
        tag: '自习 · 刷题 · 复盘',
        greet: '今天也在往前走',
        intro: '时间被切得很碎，能抓住的就是这些小块',
        metric: '套卷',
        prefs: [
            { key: 'schoolStart', label: '早自习', type: 'time', value: '06:20' },
            { key: 'schoolEnd', label: '晚自习结束', type: 'time', value: '22:00' },
            { key: 'sleepAt', label: '睡觉时间', type: 'time', value: '23:00' },
            { key: 'examDate', label: '高考日期', type: 'date', value: '2027-06-07' },
        ],
        plan: {
            focus: '刷题要限时，错题要重做，睡眠是分数的一部分。',
            outline: ['早自习', '限时刷题', '错题重做', '复盘'],
            templates: [
                {
                    key: 'school',
                    name: '上课日',
                    desc: '跟着学校走，晚上留两小时给自己',
                    when: '周一至周五',
                    presets: [
                        { title: '早自习', category: 'study', start: '06:20', end: '07:00', repeat: 'weekday' },
                        { title: '在学校', category: 'study', start: '07:30', end: '17:30', repeat: 'weekday' },
                        { title: '限时刷题', category: 'study', start: '19:00', end: '20:00', repeat: 'daily' },
                        { title: '错题本整理', category: 'study', start: '20:10', end: '20:40', repeat: 'daily' },
                        { title: '晚自习复盘', category: 'study', start: '21:40', end: '22:00', repeat: 'daily' },
                        { title: '拉伸放松', category: 'daily', start: '22:20', end: '22:30', repeat: 'daily' },
                        { title: '好好吃饭', category: 'food', start: '12:00', end: '12:40', repeat: 'daily' },
                    ],
                },
                {
                    key: 'selftest',
                    name: '自习日',
                    desc: '周末按考试节奏来，上午一套、下午一套',
                    when: '周六周日',
                    presets: [
                        { title: '上午一套卷', category: 'study', start: '08:30', end: '10:30', repeat: 'weekend' },
                        { title: '对答案 + 记错因', category: 'study', start: '10:45', end: '11:30', repeat: 'weekend' },
                        { title: '下午一套卷', category: 'study', start: '14:30', end: '16:30', repeat: 'weekend' },
                        { title: '重做上周错题', category: 'study', start: '16:45', end: '17:45', repeat: 'weekend' },
                        { title: '出门走一走', category: 'daily', start: '18:30', end: '19:10', repeat: 'weekend' },
                        { title: '一周复盘', category: 'study', start: '21:00', end: '21:30', repeat: 'weekend' },
                    ],
                },
                {
                    key: 'sprint',
                    name: '冲刺三十天',
                    desc: '只做三件事：套卷、错题、睡觉',
                    when: '高考前一个月',
                    presets: [
                        { title: '背记轮换', category: 'study', start: '06:10', end: '06:50', repeat: 'daily' },
                        { title: '在学校', category: 'study', start: '07:30', end: '17:30', repeat: 'weekday' },
                        { title: '限时套卷', category: 'study', start: '19:00', end: '21:00', repeat: 'daily' },
                        { title: '错题重做', category: 'study', start: '21:10', end: '21:50', repeat: 'daily' },
                        { title: '呼吸放松', category: 'daily', start: '22:10', end: '22:20', repeat: 'daily' },
                        { title: '睡觉', category: 'daily', start: '23:00', end: '23:30', repeat: 'daily' },
                    ],
                },
            ],
            weekGoals: [
                { title: '这周刷完 2 套卷', metric: 'doneCount', target: 2, category: 'study' },
                { title: '错题重做一遍', metric: 'doneCount', target: 4, category: 'study' },
                { title: '每天 23:00 前睡', metric: 'checkDays', target: 6, category: 'daily' },
            ],
            longGoals: [
                {
                    title: '高考考到 600 分',
                    aheadDays: 225,
                    category: 'study',
                    milestones: ['一轮复习收尾', '二轮专题过完', '模考稳定 600'],
                },
                {
                    title: '错题本清零三轮',
                    aheadDays: 180,
                    category: 'study',
                    milestones: ['第一轮清完', '第二轮清完', '第三轮清完'],
                },
                {
                    title: '目标院校定下来',
                    aheadDays: 120,
                    category: 'study',
                    milestones: ['圈出 5 所', '查完分数线', '定 1 所'],
                },
            ],
            tips: [
                '限时才有意义，做完再对答案，别边做边看。',
                '错题重做一遍，比新做十道更有用。',
            ],
        },
    },
    {
        key: 'college',
        name: '大学及以上',
        initial: '本',
        tag: '课程 · 项目 · 论文',
        greet: '今天也要推进一点点',
        intro: '没有固定课表的时候，自律就是自我安排',
        metric: '推进',
        prefs: [
            { key: 'termStart', label: '开学第一周周一', type: 'date', value: '' },
            { key: 'termWeek', label: '当前教学周', type: 'number', value: '1', unit: '周' },
            { key: 'firstClass', label: '第一节课', type: 'time', value: '08:00' },
            { key: 'sleepAt', label: '睡觉时间', type: 'time', value: '00:30' },
            { key: 'examDate', label: '节点日期（开题/答辩）', type: 'date', value: '' },
        ],
        plan: {
            focus: '大块时间给论文和项目，碎片时间给课和单词。',
            outline: ['课', '项目 / 论文', '运动', '别熬太晚'],
            templates: [
                {
                    key: 'class',
                    name: '有课日',
                    desc: '课要上，项目每天推一点',
                    when: '有课的日子',
                    presets: [
                        { title: '课前预习', category: 'study', start: '07:20', end: '07:40', repeat: 'weekday' },
                        { title: '上课', category: 'study', start: '08:00', end: '11:40', repeat: 'weekday' },
                        { title: '专业课笔记整理', category: 'study', start: '19:00', end: '20:00', repeat: 'daily' },
                        { title: '论文 / 项目推进', category: 'study', start: '20:10', end: '21:10', repeat: 'daily' },
                        { title: '运动半小时', category: 'daily', start: '21:20', end: '21:50', repeat: 'daily' },
                        { title: '背单词', category: 'study', start: '22:10', end: '22:30', repeat: 'daily' },
                        { title: '三餐记录', category: 'food', start: '12:00', end: '12:40', repeat: 'daily' },
                    ],
                },
                {
                    key: 'free',
                    name: '没课日',
                    desc: '两个两小时的深水区，中间必须起来走',
                    when: '没课 / 周末',
                    presets: [
                        { title: '深水区一', category: 'study', start: '09:00', end: '11:00', repeat: 'daily' },
                        { title: '起来走走', category: 'daily', start: '11:00', end: '11:20', repeat: 'daily' },
                        { title: '深水区二', category: 'study', start: '14:30', end: '16:30', repeat: 'daily' },
                        { title: '处理杂事', category: 'work', start: '17:00', end: '17:40', repeat: 'daily' },
                        { title: '运动', category: 'daily', start: '19:30', end: '20:10', repeat: 'daily' },
                        { title: '读点闲书', category: 'study', start: '22:00', end: '22:40', repeat: 'daily' },
                    ],
                },
                {
                    key: 'deadline',
                    name: '赶截止',
                    desc: '倒计时页面看着走，别一次熬穿',
                    when: 'DDL 前三天',
                    presets: [
                        { title: '先写最烂的一版', category: 'study', start: '09:00', end: '11:30', repeat: 'daily' },
                        { title: '补数据和图', category: 'study', start: '14:30', end: '17:00', repeat: 'daily' },
                        { title: '通读改一遍', category: 'study', start: '19:30', end: '21:00', repeat: 'daily' },
                        { title: '必须睡 6 小时', category: 'daily', start: '01:00', end: '07:00', repeat: 'daily' },
                    ],
                },
            ],
            weekGoals: [
                { title: '这周推进论文 3 次', metric: 'doneCount', target: 3, category: 'study' },
                { title: '锻炼 3 次', metric: 'doneCount', target: 3, category: 'daily' },
                { title: '读完 1 篇文献', metric: 'doneCount', target: 1, category: 'study' },
            ],
            longGoals: [
                {
                    title: '开题一次过',
                    aheadDays: 60,
                    category: 'study',
                    milestones: ['文献综述写完', '方法定下来', '开题稿定稿'],
                },
                {
                    title: '本学期绩点 3.8',
                    aheadDays: 110,
                    category: 'study',
                    milestones: ['期中不丢分', '作业全交', '期末复习两轮'],
                },
                {
                    title: '拿到一份实习',
                    aheadDays: 150,
                    category: 'work',
                    milestones: ['简历改好', '投 20 家', '面试过一轮'],
                },
            ],
            tips: [
                '「先写最烂的一版」比「想清楚再动笔」快十倍。',
                '连续两小时是极限，中间一定要站起来。',
            ],
        },
    },
    {
        key: 'work',
        name: '上班族',
        initial: '职',
        tag: '会议 · 待办 · 下班后的自己',
        greet: '下班也要好好吃饭',
        intro: '工作占了大半时间，剩下的那点才是自己的',
        metric: '深度工作',
        prefs: [
            {
                key: 'job',
                label: '你的岗位',
                type: 'choice',
                value: 'office',
                hint: '换了岗位，首页的排法会跟着换',
                options: [
                    { value: 'office', label: '坐班' },
                    { value: 'shift', label: '轮班' },
                    { value: 'teach', label: '教师' },
                    { value: 'sales', label: '销售/外勤' },
                ],
            },
            { key: 'workStart', label: '上班时间', type: 'time', value: '09:00' },
            { key: 'workEnd', label: '下班时间', type: 'time', value: '18:30' },
            {
                key: 'shiftPattern',
                label: '班次轮换',
                type: 'choice',
                value: 'three',
                when: (prefs) => prefs.job === 'shift',
                options: [
                    { value: 'three', label: '三班倒' },
                    { value: 'two', label: '两班倒' },
                    { value: 'fixed', label: '常白班' },
                ],
            },
            {
                key: 'shiftAnchor',
                label: '早班从哪天起',
                type: 'date',
                value: '',
                when: (prefs) => prefs.job === 'shift',
            },
            {
                key: 'dailyTarget',
                label: '每天的目标件数',
                type: 'number',
                value: 3,
                unit: ' 件',
                when: (prefs) => prefs.job === 'sales',
            },
            { key: 'sleepAt', label: '睡觉时间', type: 'time', value: '23:30' },
            { key: 'workdayOnly', label: '周末不排工作事项', type: 'switch', value: true },
            { key: 'reportDay', label: '周报日', type: 'day', value: '5' },
        ],
        plan: {
            focus: '上班时间解决工作，下班时间留给自己，别混着过。',
            outline: ['通勤', '深度工作', '收尾', '下班后'],
            templates: [
                {
                    key: 'workday',
                    name: '工作日',
                    desc: '上午一块深度时间，下班前把待办收掉',
                    when: '周一至周五',
                    presets: [
                        { title: '通勤听书', category: 'daily', start: '08:10', end: '08:45', repeat: 'weekday' },
                        { title: '晨会 / 站会', category: 'work', start: '09:40', end: '09:55', repeat: 'weekday' },
                        { title: '深度工作时段', category: 'work', start: '10:00', end: '11:30', repeat: 'weekday' },
                        { title: '待办清单复盘', category: 'work', start: '17:40', end: '18:00', repeat: 'weekday' },
                        { title: '下班运动', category: 'daily', start: '19:30', end: '20:10', repeat: 'daily' },
                        { title: '下午茶记录', category: 'food', start: '15:30', end: '15:45', repeat: 'weekday' },
                    ],
                },
                {
                    key: 'weekend',
                    name: '周末',
                    desc: '不排工作，把身体和家里的事补回来',
                    when: '周六周日',
                    presets: [
                        { title: '睡到自然醒', category: 'daily', start: '09:00', end: '09:30', repeat: 'weekend' },
                        { title: '大扫除 / 洗衣服', category: 'daily', start: '10:30', end: '11:30', repeat: 'weekend' },
                        { title: '好好做一顿饭', category: 'food', start: '12:00', end: '13:00', repeat: 'weekend' },
                        { title: '出门走走', category: 'daily', start: '15:30', end: '17:00', repeat: 'weekend' },
                        { title: '见个朋友', category: 'daily', start: '18:30', end: '20:30', repeat: 'weekend' },
                    ],
                },
                {
                    key: 'busy',
                    name: '赶项目周',
                    desc: '只保三件：深度工作、吃饭、睡觉',
                    when: '项目上线前',
                    presets: [
                        { title: '列当天三件要紧事', category: 'work', start: '09:10', end: '09:20', repeat: 'daily' },
                        { title: '深度工作一', category: 'work', start: '09:30', end: '11:30', repeat: 'daily' },
                        { title: '深度工作二', category: 'work', start: '14:00', end: '16:30', repeat: 'daily' },
                        { title: '收尾 + 同步', category: 'work', start: '17:30', end: '18:30', repeat: 'daily' },
                        { title: '好好吃晚饭', category: 'food', start: '19:00', end: '19:40', repeat: 'daily' },
                        { title: '23:30 前睡', category: 'daily', start: '23:00', end: '23:30', repeat: 'daily' },
                    ],
                },
            ],
            weekGoals: [
                { title: '周报按点交', metric: 'doneCount', target: 1, category: 'work' },
                { title: '3 次运动', metric: 'doneCount', target: 3, category: 'daily' },
                { title: '5 天 23:30 前睡', metric: 'checkDays', target: 5, category: 'daily' },
            ],
            longGoals: [
                {
                    title: '存够 5 万块',
                    aheadDays: 300,
                    category: 'work',
                    milestones: ['存到 1 万', '存到 3 万', '存到 5 万'],
                },
                {
                    title: '考下一个证',
                    aheadDays: 150,
                    category: 'study',
                    milestones: ['报名', '书看完一遍', '真题刷完'],
                },
                {
                    title: '减重 8 斤',
                    aheadDays: 120,
                    category: 'daily',
                    milestones: ['先瘦 3 斤', '再瘦 3 斤', '稳住不反弹'],
                },
            ],
            tips: [
                '下班前十分钟把待办收掉，第二天不用重新想起来。',
                '加班可以，但别把吃饭和睡觉一起加进去。',
            ],
        },
    },
    {
        key: 'free',
        name: '自由安排',
        initial: '自',
        tag: '作息自己定',
        greet: '今天想干点什么',
        intro: '没有固定课表也没有固定工位，自己给自己排',
        metric: '完成',
        prefs: [
            { key: 'wakeAt', label: '通常起床', type: 'time', value: '08:00' },
            { key: 'sleepAt', label: '睡觉时间', type: 'time', value: '23:30' },
            { key: 'sleepHours', label: '想睡够几小时', type: 'number', value: '7', unit: '时' },
        ],
        plan: {
            focus: '没有外力的时候，先给一天装两个固定锚点。',
            outline: ['固定锚点', '正事', '动一动', '收尾'],
            templates: [
                {
                    key: 'steady',
                    name: '规律日',
                    desc: '起床、正事、运动、睡觉，四件事撑住一天',
                    when: '平常日子',
                    presets: [
                        { title: '起床 + 喝水', category: 'daily', start: '08:00', end: '08:20', repeat: 'daily' },
                        { title: '今天最重要的一件事', category: 'work', start: '09:30', end: '11:30', repeat: 'daily' },
                        { title: '好好吃午饭', category: 'food', start: '12:00', end: '12:40', repeat: 'daily' },
                        { title: '读书半小时', category: 'study', start: '15:00', end: '15:30', repeat: 'daily' },
                        { title: '动一动', category: 'daily', start: '18:00', end: '18:40', repeat: 'daily' },
                        { title: '记一笔账', category: 'work', start: '21:00', end: '21:10', repeat: 'daily' },
                        { title: '喝够水', category: 'food', repeat: 'interval', everyMinutes: 150, windowStart: '09:00', windowEnd: '21:00' },
                    ],
                },
                {
                    key: 'reset',
                    name: '摆烂修复日',
                    desc: '不要求产出，只把作息拉回来',
                    when: '状态差的那天',
                    presets: [
                        { title: '起床，拉开窗帘', category: 'daily', start: '09:00', end: '09:15', repeat: 'daily' },
                        { title: '洗个澡换身衣服', category: 'daily', start: '10:00', end: '10:30', repeat: 'daily' },
                        { title: '吃一顿正经饭', category: 'food', start: '12:00', end: '12:40', repeat: 'daily' },
                        { title: '出门走 20 分钟', category: 'daily', start: '16:00', end: '16:20', repeat: 'daily' },
                        { title: '只做一件小事', category: 'work', start: '19:00', end: '19:30', repeat: 'daily' },
                        { title: '按点躺下', category: 'daily', start: '23:00', end: '23:30', repeat: 'daily' },
                    ],
                },
                {
                    key: 'sprint',
                    name: '赶工日',
                    desc: '一天只服务一个目标，把手机放远点',
                    when: '有一件事必须交',
                    presets: [
                        { title: '写下今天唯一的产出', category: 'work', start: '08:30', end: '08:45', repeat: 'daily' },
                        { title: '专注块一', category: 'work', start: '09:00', end: '11:00', repeat: 'daily' },
                        { title: '专注块二', category: 'work', start: '14:00', end: '16:00', repeat: 'daily' },
                        { title: '专注块三', category: 'work', start: '16:30', end: '18:00', repeat: 'daily' },
                        { title: '收尾检查', category: 'work', start: '18:10', end: '18:30', repeat: 'daily' },
                        { title: '吃点好的', category: 'food', start: '19:00', end: '19:40', repeat: 'daily' },
                    ],
                },
            ],
            weekGoals: [
                { title: '这周早起 4 天', metric: 'checkDays', target: 4, category: 'daily' },
                { title: '运动 3 次', metric: 'doneCount', target: 3, category: 'daily' },
                { title: '完成 1 件拖很久的事', metric: 'doneCount', target: 1, category: 'work' },
            ],
            longGoals: [
                {
                    title: '读完 12 本书',
                    aheadDays: 180,
                    category: 'study',
                    milestones: ['读完 3 本', '读完 6 本', '读完 12 本'],
                },
                {
                    title: '减重 5 公斤',
                    aheadDays: 90,
                    category: 'daily',
                    milestones: ['先瘦 1 公斤', '再瘦 2 公斤', '稳住 5 公斤'],
                },
                {
                    title: '存下第一笔钱',
                    aheadDays: 365,
                    category: 'work',
                    milestones: ['存到 1 万', '存到 3 万', '存到 5 万'],
                },
            ],
            tips: [
                '没有外力的时候，先给一天装两个固定锚点：起床和睡觉。',
                '状态差就过「摆烂修复日」，别把一天崩掉当成一周崩掉。',
            ],
        },
    },
];

/** 每套模板的第一套就是这个阶段的默认日程 */
STAGES.forEach((stage) => {
    stage.presets = stage.plan.templates[0].presets;
});

/**
 * 页面骨架：六个阶段不是同一套界面换数据，而是六种首页。
 *   kid    小学生    星星罐 + 三段式（早上 / 放学后 / 睡前），按钮大、字大、圆角大
 *   teen   初中生    学科分栏 + 错题，密度中等
 *   exam   高中生    考试倒计时当主角 + 极紧凑清单，去装饰
 *   campus 大学      周课表 + DDL
 *   work   上班族    今天要交付的三件事 + 时间轴
 *   free   自由      今天最重要的一件事 + 两个锚点
 */
const ARCHETYPES = {
    primary: {
        arch: 'kid',
        skin: { radius: 40, cardPad: 30, gap: 24, dense: false, round: true, tone: 'bright' },
        skeleton: '星星罐 + 三段式',
    },
    junior: {
        arch: 'teen',
        skin: { radius: 28, cardPad: 26, gap: 20, dense: false, round: false, tone: 'calm' },
        skeleton: '学科分栏 + 错题',
    },
    senior: {
        arch: 'exam',
        skin: { radius: 14, cardPad: 20, gap: 14, dense: true, round: false, tone: 'strict' },
        skeleton: '考试倒计时 + 紧凑清单',
    },
    college: {
        arch: 'campus',
        skin: { radius: 26, cardPad: 26, gap: 20, dense: false, round: false, tone: 'calm' },
        skeleton: '周课表 + DDL',
    },
    work: {
        arch: 'work',
        skin: { radius: 20, cardPad: 24, gap: 16, dense: true, round: false, tone: 'strict' },
        skeleton: '交付三件事 + 时间轴',
    },
    free: {
        arch: 'free',
        skin: { radius: 34, cardPad: 28, gap: 22, dense: false, round: true, tone: 'bright' },
        skeleton: '一件事 + 两个锚点',
    },
};

STAGES.forEach((stage) => {
    const conf = ARCHETYPES[stage.key];
    stage.archetype = conf ? conf.arch : 'teen';
    stage.skin = conf ? conf.skin : ARCHETYPES.junior.skin;
    stage.skeleton = conf ? conf.skeleton : '';
});

const ARCHETYPE_INFO = {
    kid: { name: '星星罐', desc: '大按钮，勾一下就掉一颗星星' },
    teen: { name: '学科分栏', desc: '按科目看今天还剩什么' },
    exam: { name: '倒计时优先', desc: '大数字在前，其余压到最简' },
    campus: { name: '课表优先', desc: '先看这周课，再看 DDL' },
    work: { name: '按岗位换', desc: '同一份「今日」，岗位不同排法不同' },
    free: { name: '单焦点', desc: '一天只推一件最重要的事' },
};

/** 上班族再按岗位分四套：坐班 / 轮班 / 教师 / 销售外勤 */
const JOBS = {
    office: { key: 'office', name: '坐班', desc: '今天要交出去的三件事' },
    shift: { key: 'shift', name: '轮班', desc: '今天什么班，交接还剩什么' },
    teach: { key: 'teach', name: '教师', desc: '今天几节课，还有多少要批' },
    sales: { key: 'sales', name: '销售/外勤', desc: '今日目标还差几件' },
};

function jobOf(prefs) {
    const key = prefs && prefs.job;
    return JOBS[key] ? key : 'office';
}

function jobInfo(prefs) {
    return JOBS[jobOf(prefs)];
}

function archetypeOf(stageKey) {
    const stage = getStage(stageKey);
    return stage ? stage.archetype : 'teen';
}

function skinOf(stageKey) {
    const stage = getStage(stageKey);
    return stage ? stage.skin : ARCHETYPES.junior.skin;
}

/** 把皮肤转成 CSS 变量，挂在页面根节点上 */
function skinStyleOf(stageKey) {
    const skin = skinOf(stageKey);
    return [
        '--radius:' + skin.radius + 'rpx',
        '--card-pad:' + skin.cardPad + 'rpx',
        '--gap:' + skin.gap + 'rpx',
    ].join(';') + ';';
}

const CATEGORIES = [
    { key: 'study', name: '学习', color: '#4B7BE0', soft: 'rgba(75, 123, 224, 0.12)' },
    { key: 'food', name: '美食', color: '#E8862E', soft: 'rgba(232, 134, 46, 0.12)' },
    { key: 'work', name: '工作', color: '#7E63E8', soft: 'rgba(126, 99, 232, 0.12)' },
    { key: 'daily', name: '琐事', color: '#2FA87E', soft: 'rgba(47, 168, 126, 0.12)' },
];

function getStage(key) {
    for (let i = 0; i < STAGES.length; i += 1) {
        if (STAGES[i].key === key) {
            return STAGES[i];
        }
    }
    return null;
}

function getCategory(key) {
    for (let i = 0; i < CATEGORIES.length; i += 1) {
        if (CATEGORIES[i].key === key) {
            return CATEGORIES[i];
        }
    }
    return CATEGORIES[3];
}

function defaultPrefs(stageKey) {
    const stage = getStage(stageKey);
    const result = {};
    if (!stage) {
        return result;
    }
    stage.prefs.forEach((item) => {
        result[item.key] = item.value;
    });
    return result;
}

function prefFields(stageKey, prefs) {
    const stage = getStage(stageKey);
    if (!stage || !stage.prefs) {
        return [];
    }
    const values = prefs || {};
    return stage.prefs.filter((field) => {
        if (typeof field.when !== 'function') {
            return true;
        }
        return !!field.when(values);
    });
}

/** 计划包：没有阶段时给一份通用的，页面不至于空着 */
function planOf(stageKey) {
    const stage = getStage(stageKey);
    if (stage && stage.plan) {
        return stage.plan;
    }
    return {
        focus: '先选一个身份，这里会换成你这个阶段专属的安排。',
        outline: [],
        templates: [],
        weekGoals: [],
        longGoals: [],
        tips: [],
    };
}

function templateOf(stageKey, tplKey) {
    const plan = planOf(stageKey);
    for (let i = 0; i < plan.templates.length; i += 1) {
        if (plan.templates[i].key === tplKey) {
            return plan.templates[i];
        }
    }
    return plan.templates[0] || null;
}

module.exports = {
    STAGES: STAGES,
    CATEGORIES: CATEGORIES,
    ARCHETYPES: ARCHETYPES,
    ARCHETYPE_INFO: ARCHETYPE_INFO,
    JOBS: JOBS,
    jobOf: jobOf,
    jobInfo: jobInfo,
    getStage: getStage,
    getCategory: getCategory,
    defaultPrefs: defaultPrefs,
    prefFields: prefFields,
    planOf: planOf,
    templateOf: templateOf,
    archetypeOf: archetypeOf,
    skinOf: skinOf,
    skinStyleOf: skinStyleOf,
};
