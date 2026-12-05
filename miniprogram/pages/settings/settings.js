const store = require('../../utils/store');
const stagesUtil = require('../../utils/stages');
const themesUtil = require('../../utils/themes');

const DAY_NAMES = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

Page({
    data: {
        themeStyle: '',
        dark: false,
        accentColor: '',
        nickname: '',
        stageKey: '',
        stageName: '',
        stages: [],
        prefItems: [],
        taskCount: 0,
        remind: { enabled: true, lead: 5, quietFrom: '22:30', quietTo: '07:00' },
        leadOptions: [
            { value: 0, label: '准点' },
            { value: 5, label: '提前 5 分' },
            { value: 10, label: '提前 10 分' },
            { value: 15, label: '提前 15 分' },
        ],
        dayNames: DAY_NAMES,
    },

    onLoad() {
        this.refresh();
    },

    refresh() {
        const profile = store.getProfile();
        const theme = themesUtil.resolve(profile.theme);
        const stage = stagesUtil.getStage(profile.stage);
        const fields = stagesUtil.prefFields(profile.stage, profile.prefs);
        const prefItems = fields.map((field) => {
            const raw = profile.prefs[field.key];
            const value = raw === undefined || raw === null || raw === '' ? field.value : raw;
            let display = String(value);
            let index = 0;
            if (field.type === 'day') {
                index = Number(value) === 0 ? 6 : Number(value) - 1;
                display = DAY_NAMES[index] || '周一';
            }
            if (field.type === 'date' && !value) {
                display = '未设置';
            }
            const options = field.options || [];
            if (field.type === 'choice') {
                const hit = options.filter((opt) => opt.value === value)[0];
                display = hit ? hit.label : (options[0] ? options[0].label : '');
            }
            return {
                key: field.key,
                label: field.label,
                type: field.type,
                unit: field.unit || '',
                hint: field.hint || '',
                options: options,
                value: value,
                index: index,
                display: display,
            };
        });

        themesUtil.applySystemBar(profile.theme);
        this.setData({
            themeStyle: themesUtil.styleOf(profile.theme),
            dark: theme.dark,
            accentColor: theme.accent,
            nickname: profile.nickname || '',
            stageKey: profile.stage || '',
            stageName: stage ? stage.name : '未选择',
            stages: stagesUtil.STAGES.map((item) => ({
                key: item.key,
                name: item.name,
                initial: item.initial,
                tag: item.tag,
                on: item.key === profile.stage,
            })),
            prefItems: prefItems,
            taskCount: store.getTasks().length,
            remind: Object.assign({}, profile.remind),
        });
    },

    onNicknameInput(event) {
        this.setData({ nickname: event.detail.value });
    },

    onNicknameBlur() {
        store.saveProfile({ nickname: String(this.data.nickname || '').trim() });
    },

    onPickStage(event) {
        const key = event.currentTarget.dataset.key;
        if (key === this.data.stageKey) {
            return;
        }
        const profile = store.getProfile();
        const stage = stagesUtil.getStage(key);
        const prefs = Object.assign({}, profile.prefs, stagesUtil.defaultPrefs(key));
        store.saveProfile({ stage: key, prefs: prefs });

        const existing = store.getTasks();
        if (!existing.length) {
            store.addPresets(stage.presets);
            wx.showToast({ title: '已铺好 ' + stage.name + ' 的安排', icon: 'none' });
        } else {
            wx.showToast({ title: '已切到' + stage.name, icon: 'none' });
        }
        this.refresh();
    },

    onPrefChoice(event) {
        const ds = event.currentTarget.dataset;
        const value = String(ds.value);
        const key = ds.key;
        const profile = store.getProfile();
        store.saveProfile({ prefs: Object.assign({}, profile.prefs, { [key]: value }) });
        // 岗位换了要立刻换首页骨架，这里给个轻提示
        if (key === 'job') {
            const hit = (stagesUtil.JOBS || {})[value];
            wx.showToast({ title: '首页已换成' + (hit ? hit.name + '的排法' : '新排法'), icon: 'none' });
        }
        this.refresh();
    },

    onPrefTime(event) {
        this.savePref(event.currentTarget.dataset.key, event.detail.value);
    },

    onPrefDate(event) {
        this.savePref(event.currentTarget.dataset.key, event.detail.value);
    },

    onPrefDay(event) {
        const index = Number(event.detail.value);
        const value = index === 6 ? 0 : index + 1;
        this.savePref(event.currentTarget.dataset.key, String(value));
    },

    onPrefStep(event) {
        const key = event.currentTarget.dataset.key;
        const delta = Number(event.currentTarget.dataset.delta);
        let current = 0;
        this.data.prefItems.forEach((item) => {
            if (item.key === key) {
                current = Number(item.value) || 0;
            }
        });
        const next = Math.max(0, current + delta);
        this.savePref(key, String(next));
    },

    onPrefSwitch(event) {
        this.savePref(event.currentTarget.dataset.key, event.detail.value);
    },

    savePref(key, value) {
        const profile = store.getProfile();
        const prefs = Object.assign({}, profile.prefs);
        prefs[key] = value;
        store.saveProfile({ prefs: prefs });
        this.refresh();
    },

    onToggleRemind(event) {
        const profile = store.getProfile();
        const remind = Object.assign({}, profile.remind, { enabled: event.detail.value });
        store.saveProfile({ remind: remind });
        this.refresh();
    },

    onPickLead(event) {
        const profile = store.getProfile();
        const remind = Object.assign({}, profile.remind, { lead: Number(event.currentTarget.dataset.value) });
        store.saveProfile({ remind: remind });
        this.refresh();
    },

    onQuietFrom(event) {
        const profile = store.getProfile();
        const remind = Object.assign({}, profile.remind, { quietFrom: event.detail.value });
        store.saveProfile({ remind: remind });
        this.refresh();
    },

    onQuietTo(event) {
        const profile = store.getProfile();
        const remind = Object.assign({}, profile.remind, { quietTo: event.detail.value });
        store.saveProfile({ remind: remind });
        this.refresh();
    },

    onOpenTheme() {
        wx.navigateTo({ url: '/pages/theme/theme' });
    },

    onOpenStagePlan() {
        wx.navigateTo({ url: '/pages/stage-plan/stage-plan' });
    },

    onResetStage() {
        wx.showModal({
            title: '重新选身份？',
            content: '已加的事项和打卡记录都会保留，只是设置项会换成新的阶段。',
            confirmText: '重新选',
            success: (res) => {
                if (res.confirm) {
                    store.saveProfile({ stage: '', prefs: {} });
                    wx.switchTab({
                        url: '/pages/index/index',
                        success() {
                            wx.showToast({ title: '回到今日重新选', icon: 'none' });
                        },
                    });
                }
            },
        });
    },

    onClearData() {
        wx.showModal({
            title: '清空所有数据？',
            content: '事项、打卡、美食照片、目标会全部删除，删了就找不回来了。',
            confirmText: '全部删掉',
            confirmColor: '#D9534F',
            success: (res) => {
                if (!res.confirm) {
                    return;
                }
                store.clearAll();
                wx.showToast({ title: '已清空', icon: 'none' });
                this.refresh();
            },
        });
    },
});
