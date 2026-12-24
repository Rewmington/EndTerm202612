/* 考试时间安排 · 修改这里即可更新弹窗内容
   start / end 使用带时区的本地时间字符串；place 可填考场（留空显示「考场待公布」）
   courseId 可选：ai / english / culture / arch / mcu / db / os，对应已建题库，可一键跳转 */
window.EXAM_SCHEDULE = [
  { name: '人工智能',         place: '', start: '2026-12-28T08:00:00+08:00', end: '2026-12-28T09:50:00+08:00', courseId: 'ai' },
  { name: '专业英语',         place: '', start: '2026-12-29T10:00:00+08:00', end: '2026-12-29T11:50:00+08:00', courseId: 'english' },
  { name: '产业前沿与企业文化', place: '二教209', start: '2026-12-30T10:00:00+08:00', end: '2026-12-30T11:50:00+08:00', courseId: 'culture' },
  { name: '计算机体系结构',    place: '', start: '2027-01-05T14:00:00+08:00', end: '2027-01-05T15:50:00+08:00', courseId: 'arch' },
  { name: '单片机系统及应用',  place: '', start: '2027-01-06T14:00:00+08:00', end: '2027-01-06T15:50:00+08:00', courseId: 'mcu' },
  { name: '数据库系统原理',    place: '', start: '2027-01-07T08:00:00+08:00', end: '2027-01-07T09:50:00+08:00', courseId: 'db' },
  { name: '操作系统',         place: '', start: '2027-01-08T08:00:00+08:00', end: '2027-01-08T09:50:00+08:00', courseId: 'os' }
];
