const campus = require('../../utils/campus');
Page({
  data: { links: campus.links, groups: ['常用', '学习', '校园'] },
  onOpen(event) {
    const item = campus.find(event.currentTarget.dataset.id);
    if (!item) return;
    wx.navigateTo({ url: '/pages/campus-web/campus-web?id=' + item.id });
  },
});
