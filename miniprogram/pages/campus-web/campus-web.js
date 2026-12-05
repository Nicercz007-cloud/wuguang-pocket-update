const campus = require('../../utils/campus');
Page({
  data: { title: '', url: '', showWeb: false },
  onLoad(query) {
    const item = campus.find(query.id);
    if (!item) { wx.navigateBack(); return; }
    this.setData({ title: item.name, url: item.url });
    wx.setNavigationBarTitle({ title: item.name });
  },
  onView() { this.setData({ showWeb: true }); },
  onCopy() {
    wx.setClipboardData({ data: this.data.url, success() { wx.showToast({ title: '地址已复制', icon: 'none' }); } });
  },
  onWebError() {
    this.setData({ showWeb: false });
    wx.showToast({ title: '网页无法嵌入，请复制地址到浏览器打开', icon: 'none' });
  },
});
