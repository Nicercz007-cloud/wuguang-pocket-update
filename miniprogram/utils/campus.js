// Only official CSU pages are listed here. Keep credentials on the university site.
const links = [
  { id: 'portal', mark: '中', name: '中南大学官网', desc: '校内导航、通知与常用系统', group: '常用', url: 'https://www.csu.edu.cn/' },
  { id: 'systems', name: '常用系统', desc: '本科教务、研究生教育、校园卡等', group: '学习', url: 'https://www.csu.edu.cn/ksdh/cyxt.htm' },
  { id: 'library', name: '图书馆', desc: '馆藏检索、座位预约与电子资源', group: '学习', url: 'https://lib.csu.edu.cn/' },
  { id: 'undergrad', name: '本科生院', desc: '本科教学通知与服务', group: '学习', url: 'https://bksy.csu.edu.cn/' },
  { id: 'graduate', name: '研究生院', desc: '研究生培养与通知', group: '学习', url: 'https://gra.csu.edu.cn/' },
  { id: 'network', name: '信息与网络中心', desc: '校园网、统一身份认证帮助', group: '校园', url: 'https://nic.csu.edu.cn/' },
  { id: 'services', name: '后勤服务', desc: '校内生活与后勤信息', group: '校园', url: 'https://hqbzb.csu.edu.cn/' },
];
function find(id) { return links.find(item => item.id === id); }
module.exports = { links, find };
