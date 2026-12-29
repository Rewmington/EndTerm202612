/* ============================================================
   背题助手 · 前端逻辑（纯静态 / localStorage）
   ============================================================ */
(function () {
  'use strict';

  const BANKS = window.QUESTION_BANKS || { courses: [], questions: [] };
  const NS = 'beanti.v1.';
  const KEY_COLUMNS = {
    ai: {
      courseId: 'ai', courseName: '人工智能', label: '人工智能 · 重点题',
      title: '人工智能重点题', eyebrow: '人工智能 · 重点题专栏', tag: '★ 重点题',
      sectionTitle: '人工智能 · 重点题专栏',
      sectionSub: '一、案例分析 02 / 04 / 05 / 06 / 07 / 09 · 二、分析计算 02 / 05 / 07 / 12 · 三、场景应用 01 / 06',
      spotTitle: '人工智能重点 12 题',
      spotDesc: '共 12 道重点题：案例分析 02、04、05、06、07、09；分析计算 02、05、07、12；场景应用 01、06。题卡带「★ 重点题」标记，点下面任意一块可直达。',
      desc: '《人工智能》重点题 12 道：一、案例分析第 02、04、05、06、07、09 题；二、分析计算第 02、05、07、12 题；三、场景应用题第 01、06 题。',
      ids: ['ai-case-02', 'ai-case-04', 'ai-case-05', 'ai-case-06', 'ai-case-07', 'ai-case-09', 'ai-calc-02', 'ai-calc-05', 'ai-calc-07', 'ai-calc-12', 'ai-app-01', 'ai-app-06'],
      hints: {
        'ai-case-02': ['案例 02', '一键换脸 · 合规与责任'],
        'ai-case-04': ['案例 04', '包裹分拣 · 三大学派'],
        'ai-case-05': ['案例 05', '通用助手 · 弱AI与专用'],
        'ai-case-06': ['案例 06', '借阅规则 · 产生式与谓词'],
        'ai-case-07': ['案例 07', '农夫过河 · 状态空间'],
        'ai-case-09': ['案例 09', '影像诊断 · 技术向善'],
        'ai-calc-02': ['计算 02', '八数码 · A 算法'],
        'ai-calc-05': ['计算 05', '谓词公式化子句集'],
        'ai-calc-07': ['计算 07', '轮盘赌与交叉变异'],
        'ai-calc-12': ['计算 12', '可信度方法合成'],
        'ai-app-01': ['应用 01', '电梯故障诊断专家系统'],
        'ai-app-06': ['应用 06', 'ID3 决策树与过拟合']
      }
    },
    english: {
      courseId: 'english', courseName: '专业英语', label: '专业英语 · 必考题',
      title: '专业英语必考题', eyebrow: '专业英语 · 必考题专栏', tag: '★ 必考',
      sectionTitle: '专业英语 · 必考题专栏',
      sectionSub: '全部 24 题均为必考：中译英 5 · 英译中 5 · 名词解释 10 · 应用题 4',
      spotTitle: '专业英语必考题（24 题）',
      spotDesc: '新版题库已删去非必考内容，剩余 24 题全部为必考；题卡带「★ 必考」标记，名词解释与应用题附中文翻译，点下面任意一块可直达。',
      desc: '《专业英语》新版必考题库共 24 题：中译英 5 题、英译中 5 题、名词解释 10 题（两组各 5 题）、应用题 4 题（两组各 2 题），全部为必考内容。',
      ids: [
        'en-tr-01', 'en-tr-02', 'en-tr-03', 'en-tr-04', 'en-tr-05',
        'en-et-01', 'en-et-02', 'en-et-03', 'en-et-04', 'en-et-05',
        'en-tm-01', 'en-tm-02', 'en-tm-03', 'en-tm-04', 'en-tm-05',
        'en-tm-06', 'en-tm-07', 'en-tm-08', 'en-tm-09', 'en-tm-10',
        'en-ap-01', 'en-ap-02', 'en-ap-03', 'en-ap-04'
      ],
      hints: {
        'en-tr-01': ['中译英 1', '处理硬件常见部件'],
        'en-tr-02': ['中译英 2', '嵌入式系统定义'],
        'en-tr-03': ['中译英 3', '客户-服务器与对等网'],
        'en-tr-04': ['中译英 4', '以太网与局域网'],
        'en-tr-05': ['中译英 5', '图形与多媒体'],
        'en-et-01': ['英译中 1', '大数据定义'],
        'en-et-02': ['英译中 2', 'AI 与生活质量'],
        'en-et-03': ['英译中 3', '谷歌与 Netflix 推荐'],
        'en-et-04': ['英译中 4', '云计算定义'],
        'en-et-05': ['英译中 5', '输出硬件与软硬拷贝'],
        'en-tm-01': ['名词 1', '独立式嵌入式系统'],
        'en-tm-02': ['名词 2', '因特网 Internet'],
        'en-tm-03': ['名词 3', '动画 Animation'],
        'en-tm-04': ['名词 4', '机器学习 ML'],
        'en-tm-05': ['名词 5', '混合云 Hybrid Cloud'],
        'en-tm-06': ['名词 6', '局域网 LAN'],
        'en-tm-07': ['名词 7', '多媒体 Multimedia'],
        'en-tm-08': ['名词 8', '大数据 Big Data'],
        'en-tm-09': ['名词 9', '徒手画 Freehand'],
        'en-tm-10': ['名词 10', '硬件 Hardware'],
        'en-ap-01': ['应用 1', '6V 特征列举'],
        'en-ap-02': ['应用 2', '6V 含义与 Netflix 案例'],
        'en-ap-03': ['应用 3', 'OSI 七层模型'],
        'en-ap-04': ['应用 4', 'AI 四大领域']
      }
    },
    os: {
      courseId: 'os', courseName: '操作系统', label: '操作系统 · 重点题',
      title: '操作系统重点题', eyebrow: '操作系统 · 重点题专栏', tag: '★ 重点题',
      sectionTitle: '操作系统 · 重点题专栏',
      sectionSub: '一、案例分析 01 / 02 / 03 · 二、实践应用 01 / 02 / 03 / 04',
      spotTitle: '操作系统重点 7 题',
      spotDesc: '共 7 道重点题：案例分析第 01、02、03 题；实践应用全部 4 题（01、02、03、04）。题卡带「★ 重点题」标记，点下面任意一块可直达。',
      desc: '《操作系统》重点题 7 道：一、案例分析第 01、02、03 题；二、实践应用第 01、02、03、04 题。',
      ids: ['os-case-01', 'os-case-02', 'os-case-03', 'os-practice-01', 'os-practice-02', 'os-practice-03', 'os-practice-04'],
      hints: {
        'os-case-01': ['案例 01', 'FCFS / SJF / HRRN 调度'],
        'os-case-02': ['案例 02', '银行家算法与安全序列'],
        'os-case-03': ['案例 03', '分页地址变换与越界'],
        'os-practice-01': ['实践 01', 'FIFO 与 LRU 缺页率'],
        'os-practice-02': ['实践 02', '磁盘调度 FCFS 与 SCAN'],
        'os-practice-03': ['实践 03', 'Linux 目录与权限管理'],
        'os-practice-04': ['实践 04', 'Linux 复制与 Vim 操作']
      }
    },
    mcu: {
      courseId: 'mcu', courseName: '单片机系统及应用', label: '单片机 · 重点大题',
      title: '单片机重点大题', eyebrow: '单片机系统及应用 · 重点大题专栏', tag: '★ 重点大题',
      sectionTitle: '单片机 · 重点大题专栏',
      sectionSub: '辨析 01 / 02 · 计算 09 / 10 · 程序填空 11 / 12 / 13',
      spotTitle: '单片机重点大题 7 题',
      spotDesc: '共 7 道优先背诵大题（来自新版「单片机题库＋答案」范围）：最小系统与复位、中断系统 2 道辨析，外部中断与数码管、单双工与限流电阻 2 道计算，以及动态显示、定时器中断、24C02 写入 3 道程序填空。题卡带「★ 重点大题」标记，均已补全参考答案。',
      desc: '《单片机系统及应用》7 道优先重点大题：辨析题第 01、02 题，综合计算题第 09、10 题，程序填空题第 11、12、13 题；参考答案已补全缺失算式与小问并修正原答案笔误。',
      ids: ['mcu-essay-01', 'mcu-essay-02', 'mcu-essay-09', 'mcu-essay-10', 'mcu-essay-11', 'mcu-essay-12', 'mcu-essay-13'],
      hints: {
        'mcu-essay-01': ['辨析 01', '最小系统组成 · 复位电路'],
        'mcu-essay-02': ['辨析 02', '5 个中断源 · RETI · IP'],
        'mcu-essay-09': ['计算 09', 'IT0 触发方式 · 8ms/125Hz'],
        'mcu-essay-10': ['计算 10', '单/半/全双工 · 限流 150Ω'],
        'mcu-essay-11': ['程序 11', '数码管显示“2026”填空'],
        'mcu-essay-12': ['程序 12', 'T0 方式1 定时 10ms'],
        'mcu-essay-13': ['程序 13', 'ADC/DAC 计算 · 24C02 写入']
      }
    },
    arch: {
      courseId: 'arch', courseName: '计算机体系结构', label: '计算机体系结构 · 期末重点',
      title: '计算机体系结构期末重点', eyebrow: '计算机体系结构 · 期末重点专栏', tag: '★ 重点题',
      sectionTitle: '计算机体系结构 · 期末重点专栏',
      sectionSub: '单选 01–10 · 多选 01–10 · 大题 6 道（对应期末复习重点资料）',
      spotTitle: '计算机体系结构期末重点 26 题',
      spotDesc: '依据期末复习重点资料标定，共 26 题：单选 10、多选 10、计算与综合大题 6（同源大题已合并新增小问，重点多选已按资料口径核对为 AB）。题卡带「★ 重点题」标记，点下面任意一块可直达。',
      desc: '《计算机体系结构》期末复习重点资料对应题目共 26 题：单选第 01–10 题、多选第 01–10 题，以及流水线/单周期、安全漏洞、MESI/Amdahl/DMA、8 位补码编码、直接映射 Cache 共 6 道大题。已与 A/B 卷题库去重合并并补齐小问。',
      ids: [
        'arch-single-a-01', 'arch-single-a-02', 'arch-single-d-01', 'arch-single-a-03', 'arch-single-a-04',
        'arch-single-a-05', 'arch-single-d-02', 'arch-single-a-06', 'arch-single-d-03', 'arch-single-a-07',
        'arch-multi-a-03', 'arch-multi-a-01', 'arch-multi-a-04', 'arch-multi-d-01', 'arch-multi-a-02',
        'arch-multi-a-05', 'arch-multi-d-02', 'arch-multi-a-06', 'arch-multi-d-03', 'arch-multi-d-04',
        'arch-comp-a-02', 'arch-calc-a-03', 'arch-calc-b-02', 'arch-comp-a-01', 'arch-calc-a-01', 'arch-calc-a-02'
      ],
      hints: {
        'arch-single-a-01': ['单选 01', '冯·诺依曼存储程序'],
        'arch-single-a-02': ['单选 02', 'IEEE 754 有效位数'],
        'arch-single-d-01': ['单选 03', 'RISC 区别于 CISC'],
        'arch-single-a-03': ['单选 04', '补码算术右移'],
        'arch-single-a-04': ['单选 05', '五级流水 ID 阶段'],
        'arch-single-a-05': ['单选 06', 'Cache 地址映射方式'],
        'arch-single-d-02': ['单选 07', 'DMA 传送控制者'],
        'arch-single-a-06': ['单选 08', '单周期核心特点'],
        'arch-single-d-03': ['单选 09', 'MESI 四状态辨析'],
        'arch-single-a-07': ['单选 10', '目录协议可扩展性'],
        'arch-multi-a-03': ['多选 01', '多核并行与能效优势'],
        'arch-multi-a-01': ['多选 02', '指令基本字段（AB）'],
        'arch-multi-a-04': ['多选 03', '共享存储多处理器'],
        'arch-multi-d-01': ['多选 04', '三大流水线冒险'],
        'arch-multi-a-02': ['多选 05', '基本写策略（AB）'],
        'arch-multi-a-05': ['多选 06', '多级 Cache 优势'],
        'arch-multi-d-02': ['多选 07', '机器级数据表示'],
        'arch-multi-a-06': ['多选 08', '内存屏障作用'],
        'arch-multi-d-03': ['多选 09', 'ALU 三类运算'],
        'arch-multi-d-04': ['多选 10', 'RISC 典型特征'],
        'arch-comp-a-02': ['计算 01', '五级流水时间与加速比'],
        'arch-calc-a-03': ['计算 02', 'LW 单周期与多周期'],
        'arch-calc-b-02': ['大题 03', '安全漏洞与推测执行'],
        'arch-comp-a-01': ['大题 04', 'MESI · Amdahl · DMA'],
        'arch-calc-a-01': ['大题 05', '指令编码与补码加法'],
        'arch-calc-a-02': ['大题 06', '直接映射 Cache 命中率']
      }
    }
  };
  const ALL_KEY_IDS = Object.keys(KEY_COLUMNS).reduce((acc, k) => acc.concat(KEY_COLUMNS[k].ids), []);
  // 专题专栏按考试时间先后排序；不在考试安排里的科目排在后面，保持原顺序
  function keyColumnKeys() {
    const order = {};
    EXAMS.forEach((ex, i) => { if (ex.courseId && order[ex.courseId] === undefined) order[ex.courseId] = i; });
    return Object.keys(KEY_COLUMNS).sort((a, b) => {
      const ia = order[KEY_COLUMNS[a].courseId], ib = order[KEY_COLUMNS[b].courseId];
      if (ia === undefined && ib === undefined) return 0;
      if (ia === undefined) return 1;
      if (ib === undefined) return -1;
      return ia - ib;
    });
  }
  function defaultKeyCol() {
    const keys = keyColumnKeys();
    const active = keys.find((k) => !isCourseFinished(KEY_COLUMNS[k].courseId));
    return active || keys[0] || '';
  }
  function keyColumnOf(q) {
    return Object.keys(KEY_COLUMNS).find((k) => KEY_COLUMNS[k].ids.indexOf(q.id) >= 0) ||
      Object.keys(KEY_COLUMNS).find((k) => KEY_COLUMNS[k].courseId === q.courseId) ||
      null;
  }
  const TYPES = {
    single: { label: '单选题', short: '单选' },
    multiple: { label: '多选题', short: '多选' },
    blank: { label: '填空题', short: '填空' },
    essay: { label: '解答题', short: '解答' }
  };
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const EXAMS = (window.EXAM_SCHEDULE || []).slice().sort((a, b) => new Date(a.start) - new Date(b.start));

  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v17H6.5A2.5 2.5 0 0 0 4 22.5z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H19"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 16.5l9 5 9-5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
    circle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8m-4-4h8"/>',
    square: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    alert: '<path d="M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4m0 3h.01"/>',
    eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 6.2A10 10 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.5 7.6C3.8 9.3 2 12 2 12s3.6 6 10 6a9.7 9.7 0 0 0 3.4-.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    note: '<path d="M5 3h14v18l-7-4-7 4z"/><path d="M9 8h6M9 12h4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    up: '<path d="M12 20V8m0 0 4 4m-4-4-4 4M4 4h16"/>',
    down: '<path d="M12 4v12m0 0 4-4m-4 4-4-4M4 20h16"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    cup: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 9h2a2 2 0 0 1 0 4h-2M6 3v2m4-2v2m4-2v2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    pin: '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.2 6.4"/><path d="M20 4v7h-7"/>',
    archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/>',
    chev: '<path d="m9 6 6 6-6 6"/>'
  };
  const svg = (name) => '<svg viewBox="0 0 24 24">' + (ICONS[name] || '') + '</svg>';

  /* ---------- storage ---------- */
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(NS + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(NS + key, JSON.stringify(value)); } catch (e) { /* quota / privacy mode */ }
    if (window.BeantiSyncMeta && typeof window.BeantiSyncMeta.track === 'function') {
      window.BeantiSyncMeta.track(key, value);
    }
  }

  const state = {
    view: 'dashboard',
    courseId: null,
    wrongCourse: 'all',
    keyCol: '',
    type: 'all',
    category: 'all',
    query: '',
    page: 1,
    onlyWrong: false,
    answersShown: false,
    answerOverrides: load('answerOverrides', {}),
    attempts: load('attempts', {}),
    wrong: new Set(load('wrong', [])),
    mastered: new Set(load('mastered', [])),
    notes: load('notes', {}),
    perPage: load('perPage', 10),
    fontScale: load('fontScale', 1),
    theme: load('theme', 'light'),
    courseDone: load('courseDone', {}),
    finishedOpen: load('finishedOpen', false),
    finishedColOpen: false,
    dashFinishedOpen: false
  };
  state.keyCol = defaultKeyCol();

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const rich = (q, field) => q.html === false ? '<p>' + esc(q[field]) + '</p>' : (q[field] || '');
  const isKey = (q) => q.key === true || ALL_KEY_IDS.indexOf(q.id) >= 0;
  const allQuestions = () => BANKS.questions;
  const getQ = (id) => allQuestions().find((q) => q.id === id);
  const courses = () => BANKS.courses.slice();
  function allCourses() {
    const list = courses();
    list.forEach((c) => { c.count = allQuestions().filter((q) => q.courseId === c.id).length || c.count; });
    return list;
  }
  const courseName = (id) => {
    if (id === 'all') return '全部课程';
    const c = allCourses().find((x) => x.id === id);
    return c ? c.name : id;
  };

  /* ---------- 已考完：按考试时间自动收起 + 手动覆盖 ---------- */
  function examForCourse(courseId) {
    return EXAMS.find((ex) => ex.courseId === courseId) || null;
  }
  function autoExamFinished(courseId) {
    const ex = examForCourse(courseId);
    if (!ex) return false;
    const end = new Date(ex.end).getTime();
    return isFinite(end) && Date.now() > end;
  }
  function isCourseFinished(courseId) {
    const ov = state.courseDone && state.courseDone[courseId];
    if (ov === true) return true;
    if (ov === false) return false;
    return autoExamFinished(courseId);
  }
  function setCourseFinished(courseId, finished) {
    if (!state.courseDone || typeof state.courseDone !== 'object') state.courseDone = {};
    if (!!finished === autoExamFinished(courseId)) delete state.courseDone[courseId];
    else state.courseDone[courseId] = !!finished;
    save('courseDone', state.courseDone);
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }
  /* ---------- font size ---------- */
  function applyFont() {
    const fs = Math.min(1.35, Math.max(0.85, Number(state.fontScale) || 1));
    state.fontScale = Math.round(fs * 100) / 100;
    document.documentElement.style.setProperty('--fs', String(state.fontScale));
  }
  function updateFontPop() {
    const pop = document.getElementById('fontPop');
    if (!pop) return;
    const val = pop.querySelector('#fontVal');
    if (val) val.textContent = Math.round(state.fontScale * 100) + '%';
    pop.querySelectorAll('[data-scale]').forEach((b) => {
      const on = Math.abs(parseFloat(b.dataset.scale) - state.fontScale) < 0.001;
      b.classList.toggle('active', on);
    });
  }
  function setFont(scale) {
    state.fontScale = Math.min(1.35, Math.max(0.85, Math.round(scale * 100) / 100));
    save('fontScale', state.fontScale);
    applyFont(); updateFontPop();
    toast('字体大小 ' + Math.round(state.fontScale * 100) + '%');
  }
  function closeFontPop() {
    const pop = document.getElementById('fontPop');
    const btn = document.getElementById('fontBtn');
    if (pop) pop.classList.remove('show');
    if (btn) { btn.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); }
  }
  function counts(list) {
    const out = { all: list.length, essay: 0, blank: 0, single: 0, multiple: 0 };
    list.forEach((q) => { if (out[q.type] !== undefined) out[q.type]++; });
    return out;
  }
  /* ---------- pagination: 每页题数可设 5 / 10 / 20（默认 10） ---------- */
  const PER_PAGE_OPTIONS = [5, 10, 20];
  function pageSize() {
    const v = Number(state.perPage);
    return PER_PAGE_OPTIONS.indexOf(v) >= 0 ? v : 10;
  }
  function perPageHtml() {
    const cur = pageSize();
    return `<div class="perpage" role="group" aria-label="每页显示题数">
      <span>每页</span>
      ${PER_PAGE_OPTIONS.map((n) => `<button type="button" class="perpage-btn ${cur === n ? 'active' : ''}" data-act="set-perpage" data-size="${n}" aria-pressed="${cur === n}">${n}</button>`).join('')}
      <span>题</span>
    </div>`;
  }
  function paginate(list) {
    const size = pageSize();
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    const page = Math.min(Math.max(1, state.page || 1), totalPages);
    state.page = page;
    const start = (page - 1) * size;
    return { items: list.slice(start, start + size), page, totalPages, size, total: list.length };
  }
  function pagerHtml(pg) {
    if (pg.totalPages <= 1) return '';
    const nums = [];
    for (let i = 1; i <= pg.totalPages; i++) {
      if (i === 1 || i === pg.totalPages || Math.abs(i - pg.page) <= 1) nums.push(i);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    const numHtml = nums.map((n) => n === '…'
      ? '<span class="pager-dots">…</span>'
      : `<button class="pager-btn num ${n === pg.page ? 'active' : ''}" data-act="page-go" data-page="${n}" ${n === pg.page ? 'aria-current="page"' : ''}>${n}</button>`).join('');
    return `<nav class="pager" aria-label="分页">
      <div class="pager-info">第 ${pg.page} / ${pg.totalPages} 页 · 每页 ${pg.size} 题 · 共 ${pg.total} 题</div>
      <div class="pager-nav">
        <button class="pager-btn" data-act="page-go" data-page="${pg.page - 1}" ${pg.page <= 1 ? 'disabled' : ''}>上一页</button>
        ${numHtml}
        <button class="pager-btn" data-act="page-go" data-page="${pg.page + 1}" ${pg.page >= pg.totalPages ? 'disabled' : ''}>下一页</button>
      </div>
    </nav>`;
  }
  function answerVisible(q) {
    return state.answerOverrides[q.id] === undefined ? state.answersShown : !!state.answerOverrides[q.id];
  }
  function answerLetters(q) {
    const plain = String(q.answer || '').replace(/<[^>]+>/g, '');
    return new Set((plain.match(/[A-H]/g) || []));
  }
  function gradeAttempt(q, selected) {
    const correctSet = answerLetters(q);
    const sel = new Set(selected || []);
    const correct = sel.size > 0 && sel.size === correctSet.size && Array.from(sel).every((L) => correctSet.has(L));
    return { correct, correctSet };
  }

  /* ---------- rendering: shell ---------- */
  function titleFor() {
    if (state.view === 'dashboard') return '总览';
    if (state.view === 'key') { const col = KEY_COLUMNS[state.keyCol] || KEY_COLUMNS[defaultKeyCol()]; return col ? col.label : '专题专栏'; }
    if (state.view === 'wrong') return '错题本';
    if (state.view === 'course') return courseName(state.courseId);
    return '背题助手';
  }
  function renderSidebar() {
    const qs = allQuestions();
    const wrongN = state.wrong.size;
    // 课程题库按考试时间先后排序；不在考试安排里的课程排在后面，保持原顺序
    const examOrder = {};
    EXAMS.forEach((ex, i) => { if (ex.courseId && examOrder[ex.courseId] === undefined) examOrder[ex.courseId] = i; });
    const courseList = allCourses().slice().sort((a, b) => {
      const ia = examOrder[a.id], ib = examOrder[b.id];
      if (ia === undefined && ib === undefined) return 0;
      if (ia === undefined) return 1;
      if (ib === undefined) return -1;
      return ia - ib;
    });
    const activeCourses = courseList.filter((co) => !isCourseFinished(co.id));
    const finishedCourses = courseList.filter((co) => isCourseFinished(co.id));
    const coursesHtml = activeCourses.map((co) =>
      navItem('course', 'book', co.name, qs.filter((q) => q.courseId === co.id).length,
        state.view === 'course' && state.courseId === co.id, 'data-course="' + esc(co.id) + '"')
    ).join('');
    const finishedHtml = finishedCourses.map((co) => `
      <div class="finished-row">
        <button class="nav-item finished-item ${state.view === 'course' && state.courseId === co.id ? 'active' : ''}" data-act="nav" data-view="course" data-course="${esc(co.id)}">
          <span class="ico">${svg('book')}</span><span class="txt">${esc(co.name)}</span>
          <span class="nav-count">${qs.filter((q) => q.courseId === co.id).length}</span>
        </button>
        <button type="button" class="finished-unfinish" data-act="unfinish-course" data-course="${esc(co.id)}" title="移回「课程题库」" aria-label="将《${esc(co.name)}》移回课程题库">${svg('refresh')}</button>
      </div>`).join('');
    document.getElementById('sidebar').innerHTML = `
      <div class="brand">
        <div class="brand-mark"><svg viewBox="0 0 24 24"><path d="M5 4h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H5z"/><path d="M19 4h-6a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h6z"/></svg></div>
        <div><div class="brand-title">背题助手</div><div class="brand-sub">期末题库 · 背诵与记录</div></div>
      </div>
      <div class="nav-group">
        <div class="nav-label">工作台</div>
        ${navItem('dashboard', 'grid', '学习总览', '', state.view === 'dashboard')}
        ${navItem('wrong', 'alert', '错题本', wrongN || '', state.view === 'wrong', '', 'key-item')}
        <button class="nav-item" data-act="open-exam"><span class="ico">${svg('calendar')}</span><span class="txt">考试时间</span>${EXAMS.length ? `<span class="nav-count">${EXAMS.length}</span>` : ''}</button>
      </div>
      <div class="nav-group">
        <div class="nav-label">课程题库</div>
        ${coursesHtml || '<div class="finished-empty">未考科目已全部收入下方「已考完」</div>'}
        <button type="button" class="finished-toggle ${state.finishedOpen ? 'open' : ''}" data-act="toggle-finished" aria-expanded="${state.finishedOpen ? 'true' : 'false'}">
          <span class="ico">${svg('archive')}</span><span class="txt">已考完</span>
          <span class="nav-count">${finishedCourses.length}</span>
          <span class="finished-chev">${svg('chev')}</span>
        </button>
        ${state.finishedOpen ? `<div class="finished-list">${finishedHtml || '<div class="finished-empty">暂无已考完的科目，到考试结束时间后会自动收入这里</div>'}</div>` : ''}
      </div>
      <div class="nav-group">
        <div class="nav-label">专题专栏</div>
        ${(() => {
          const allKeys = keyColumnKeys();
          const activeCols = allKeys.filter((k) => !isCourseFinished(KEY_COLUMNS[k].courseId));
          const finishedCols = allKeys.filter((k) => isCourseFinished(KEY_COLUMNS[k].courseId));
          const colBtn = (k) => navItem('key', 'star', KEY_COLUMNS[k].label, KEY_COLUMNS[k].ids.length,
            state.view === 'key' && (state.keyCol || defaultKeyCol()) === k,
            'data-col="' + k + '" title="' + esc(KEY_COLUMNS[k].eyebrow) + '专栏"', 'key-item');
          const finishedRows = finishedCols.map((k) => {
            const col = KEY_COLUMNS[k];
            return `<div class="finished-row">
              <button class="nav-item finished-item ${state.view === 'key' && (state.keyCol || defaultKeyCol()) === k ? 'active' : ''}" data-act="nav" data-view="key" data-col="${esc(k)}">
                <span class="ico">${svg('star')}</span><span class="txt">${esc(col.label)}</span>
                <span class="nav-count">${col.ids.length}</span>
              </button>
              <button type="button" class="finished-unfinish" data-act="unfinish-course" data-course="${esc(col.courseId)}" title="将《${esc(col.courseName)}》连同题库一起移回未考" aria-label="恢复《${esc(col.courseName)}》">${svg('refresh')}</button>
            </div>`;
          }).join('');
          return activeCols.map(colBtn).join('') + (finishedCols.length ? `
        <button type="button" class="finished-toggle ${state.finishedColOpen ? 'open' : ''}" data-act="toggle-finished-col" aria-expanded="${state.finishedColOpen ? 'true' : 'false'}">
          <span class="ico">${svg('star')}</span><span class="txt">已考完专栏</span>
          <span class="nav-count">${finishedCols.length}</span>
          <span class="finished-chev">${svg('chev')}</span>
        </button>
        ${state.finishedColOpen ? `<div class="finished-list">${finishedRows}</div>` : ''}` : '');
        })()}
      </div>
      <div id="sidebarUpdateBox">${appUpdater ? appUpdater.cardHtml() : ''}</div>
      <div class="sidebar-foot">
        <b>小提示</b><br>点击题卡上的「答案」可单独显隐；标记错题后可在错题本集中复习。数据只保存在本机浏览器。
      </div>`;
  }
  function navItem(view, icon, label, badge, active, attrs, extra) {
    return `<button class="nav-item ${active ? 'active' : ''} ${extra || ''}" data-act="nav" data-view="${view}" ${attrs || ''}>
      <span class="ico">${svg(icon)}</span><span class="txt">${esc(label)}</span>
      ${badge !== '' && badge !== 0 ? `<span class="nav-count">${badge}</span>` : ''}</button>`;
  }

  /* ---------- app update checker（仅离线 EXE / APK 启用，网页版不显示） ---------- */
  const appUpdater = (() => {
    const isDesktop = !!(window.desktopSync && typeof window.desktopSync.checkLatestRelease === 'function');
    const isAndroid = !isDesktop && !!(window.AndroidApp && typeof window.AndroidApp.checkLatestRelease === 'function');
    if (!isDesktop && !isAndroid) return null;
    const RELEASES_PAGE = 'https://github.com/Rewmington/EndTerm202612/releases/latest';
    const u = {
      kind: isDesktop ? 'desktop' : 'android',
      currentVersion: '',
      isPortable: false,
      checking: false,
      latest: load('updateLatestCache', null),
      lastCheck: Number(load('updateLastCheck', 0)) || 0,
      error: '',
      downloading: false,
      progress: { percent: 0, received: 0, total: 0 },
      downloadedPath: '',
      downloadedTag: '',
      downloadError: '',
      installHint: ''
    };

    function canInApp() {
      if (u.kind === 'desktop') {
        return !!(window.desktopSync && typeof window.desktopSync.downloadUpdate === 'function' && typeof window.desktopSync.applyUpdate === 'function');
      }
      return !!(window.AndroidApp && typeof window.AndroidApp.downloadApk === 'function' && typeof window.AndroidApp.installApk === 'function');
    }
    function isDownloadReady() {
      return !!(u.downloadedPath && u.downloadedTag && u.latest && u.downloadedTag === u.latest.tagName);
    }
    function fmtMb(bytes) {
      const n = Number(bytes) || 0;
      return (n / 1048576).toFixed(1) + ' MB';
    }

    function parseVer(s) {
      const m = String(s || '').replace(/^v/i, '').match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
      if (!m) return [0, 0, 0];
      return [Number(m[1]), Number(m[2] || 0), Number(m[3] || 0)];
    }
    function compareVer(a, b) {
      const pa = parseVer(a), pb = parseVer(b);
      for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1;
      return 0;
    }
    function hasNew() {
      return !!(u.currentVersion && u.latest && u.latest.tagName && compareVer(u.latest.tagName, u.currentVersion) > 0);
    }
    function ignoredTag() { return String(load('updateIgnoreTag', '') || ''); }
    function refreshCard() {
      const box = document.getElementById('sidebarUpdateBox');
      if (box) box.innerHTML = cardHtml();
    }
    function cardHtml() {
      const verLabel = u.currentVersion ? 'v' + esc(u.currentVersion) : '读取中…';
      const btn = u.downloading
        ? `<button class="btn btn-sm btn-amber update-btn" data-act="check-update">${svg('down')} 下载中 ${u.progress.percent || 0}%</button>`
        : (hasNew()
          ? `<button class="btn btn-sm btn-amber update-btn" data-act="check-update" title="发现新版本 ${esc(u.latest.tagName)}">${svg('alert')} 新版本 ${esc(u.latest.tagName)}</button>`
          : `<button class="btn btn-sm update-btn" data-act="check-update" ${u.checking ? 'disabled' : ''}>${svg('refresh')} ${u.checking ? '正在检查…' : '检查更新'}</button>`);
      return `<div class="update-box"><div class="update-box-top"><span>应用版本</span><b>${verLabel}</b></div>${btn}</div>`;
    }
    function findAssetObj(kind) {
      const list = (u.latest && Array.isArray(u.latest.assets)) ? u.latest.assets : [];
      const pick = (re) => list.find((x) => re.test(x.name || ''));
      let a = null;
      if (kind === 'apk') a = pick(/^beanti-android-.*\.apk$/i) || pick(/\.apk$/i);
      else if (kind === 'portable') a = pick(/^beanti-windows-portable-.*\.exe$/i) || pick(/portable.*\.exe$|便携.*\.exe$/i);
      else a = pick(/^beanti-windows-setup-.*\.exe$/i) || pick(/setup.*\.exe$|安装.*\.exe$/i);
      return a || null;
    }
    function findAsset(kind) {
      const a = findAssetObj(kind);
      return a ? a.url : '';
    }
    function openUrl(url) {
      const target = url || (u.latest && u.latest.htmlUrl) || RELEASES_PAGE;
      if (u.kind === 'desktop') {
        Promise.resolve(window.desktopSync.openExternal(target)).catch(() => window.open(target, '_blank', 'noopener'));
      } else {
        try { window.AndroidApp.openExternal(target); }
        catch (e) { location.href = target; }
      }
    }
    function callNativeCheck() {
      if (u.kind === 'desktop') return Promise.resolve(window.desktopSync.checkLatestRelease());
      return new Promise((resolve) => {
        let settled = false;
        const timer = setTimeout(() => { if (!settled) { settled = true; resolve({ ok: false, error: '检查更新超时，请稍后重试' }); } }, 20000);
        window.__beantiUpdateCallback = (raw) => {
          if (settled) return;
          settled = true; clearTimeout(timer);
          try { resolve(typeof raw === 'string' ? JSON.parse(raw) : raw); }
          catch (e) { resolve({ ok: false, error: '解析更新信息失败' }); }
        };
        try { window.AndroidApp.checkLatestRelease(); }
        catch (e) { clearTimeout(timer); settled = true; resolve({ ok: false, error: '无法调用系统网络模块：' + e.message }); }
      });
    }
    function runCheck(manual) {
      if (u.checking) return Promise.resolve(null);
      u.checking = true; u.error = '';
      refreshCard(); renderModalBody();
      return callNativeCheck().then((res) => {
        u.checking = false;
        u.lastCheck = Date.now();
        save('updateLastCheck', u.lastCheck);
        if (res && res.ok) {
          u.latest = res;
          save('updateLatestCache', res);
          if (u.downloadedTag && res.tagName !== u.downloadedTag) u.downloadedPath = '';
        } else {
          u.error = (res && res.error) || '检查更新失败，请稍后重试';
          if (manual) toast(u.error);
        }
        refreshCard(); renderModalBody();
        return res;
      }).catch((e) => {
        u.checking = false; u.error = '网络请求异常：' + (e && e.message ? e.message : e);
        refreshCard(); renderModalBody();
        if (manual) toast(u.error);
        return null;
      });
    }
    function openModalUi() {
      openModal(`
        <div class="modal-head"><div class="modal-title">检查更新</div><button class="close-btn" data-act="close-modal">${svg('close')}</button></div>
        <div class="modal-body" id="updateModalBody"></div>
        <div class="modal-foot" id="updateModalFoot"></div>`);
      renderModalBody();
    }
    function renderModalBody() {
      const body = document.getElementById('updateModalBody');
      const foot = document.getElementById('updateModalFoot');
      if (!body || !foot) return;
      const releaseUrl = (u.latest && u.latest.htmlUrl) || RELEASES_PAGE;
      let html = '';
      let footHtml = `<button class="btn" data-act="close-modal">关闭</button>`;
      if (u.checking && !u.latest) {
        body.innerHTML = `<div class="update-banner">正在连接 GitHub 检查最新版本，请稍候…</div>`;
        foot.innerHTML = footHtml;
        return;
      }
      if (u.error && !u.checking) {
        html += `<div class="update-banner new"><b>检查失败：</b>${esc(u.error)}</div>`;
        footHtml = `<button class="btn" data-act="open-update-url" data-url="${esc(RELEASES_PAGE)}">打开发布页</button>
          <button class="btn btn-primary" data-act="check-update-now">${svg('refresh')} 重新检查</button>` + footHtml;
      }
      if (u.latest && u.latest.tagName) {
        const newAvailable = hasNew();
        const same = compareVer(u.latest.tagName, u.currentVersion) === 0;
        if (u.latest.tagName) {
          html += `<div class="update-banner ${newAvailable ? 'new' : ''}"><b>${newAvailable ? '发现新版本，建议更新' : (same ? '当前已是最新版本' : '已获取版本信息')}</b>${u.checking ? '（正在后台重新检查…）' : ''}</div>`;
        }
        html += `<div class="update-kv"><div><span>当前版本</span><b>v${esc(u.currentVersion || '未知')}</b></div><div><span>最新发布版本</span><b>${esc(u.latest.tagName)}</b></div></div>`;
        if (u.latest.publishedAt) {
          const d = new Date(u.latest.publishedAt);
          if (!isNaN(d.getTime())) html += `<p class="small muted" style="margin:0 0 8px">发布时间：${d.toLocaleString()}</p>`;
        }
        if (u.latest.body && u.latest.body.trim()) {
          html += `<div class="small muted" style="margin:4px 0">更新说明</div><div class="update-notes">${esc(u.latest.body.trim())}</div>`;
        }
        if (newAvailable) {
          if (u.downloadError) {
            html += `<div class="update-banner update-error"><b>提示：</b>${esc(u.downloadError)}</div>`;
          }
          if (canInApp()) {
            const kindAsset = u.kind === 'android' ? 'apk' : (u.isPortable ? 'portable' : 'setup');
            const assetUrl = findAsset(kindAsset) || releaseUrl;
            if (u.kind === 'desktop') {
              html += `<p class="update-tip"><b>应用内更新：</b>当前为「${u.isPortable ? '便携版' : '安装版'}」，将自动下载对应版本并在本软件内完成${u.isPortable ? '替换便携版文件' : '静默安装'}后自动重启，全程无需打开浏览器；错题、笔记和作答记录都会保留。</p>`;
            } else {
              html += `<p class="update-tip"><b>应用内更新：</b>APK 将直接在应用内下载（可关闭弹窗后台下载），下好后点「立即安装」会调起系统安装器覆盖安装，签名一致学习记录全部保留。若系统首次提示「不允许安装未知应用」，授权后返回会自动继续。</p>`;
            }
            if (u.downloading || isDownloadReady()) html += progressBlockHtml();
            if (u.installHint) html += `<p class="update-tip">${esc(u.installHint)}</p>`;
            if (u.downloading) {
              footHtml = `<button class="btn btn-primary" disabled>正在下载 ${u.progress.percent || 0}%</button>
                <button class="btn" data-act="close-modal">关闭（后台继续）</button>`;
            } else if (isDownloadReady()) {
              footHtml = (u.kind === 'desktop'
                ? `<button class="btn btn-primary" data-act="apply-update">${svg('refresh')} ${u.isPortable ? '立即替换并重启' : '立即安装并重启'}</button>`
                : `<button class="btn btn-primary" data-act="install-apk">${svg('check')} 立即安装更新</button>`)
                + `<button class="btn" data-act="start-update-download">重新下载</button>
                   <button class="btn btn-ghost" data-act="close-modal">稍后</button>`;
            } else {
              footHtml = `<button class="btn btn-primary" data-act="start-update-download">${svg('down')} ${u.kind === 'desktop' ? '应用内下载并更新' : '应用内下载新版 APK'}</button>
                <button class="btn" data-act="open-update-url" data-url="${esc(assetUrl)}">浏览器下载</button>
                <button class="btn btn-ghost" data-act="ignore-update-version" data-tag="${esc(u.latest.tagName)}">跳过此版本</button>`;
            }
          } else if (u.kind === 'desktop') {
            const setupUrl = findAsset('setup') || releaseUrl;
            const portUrl = findAsset('portable') || releaseUrl;
            html += `<p class="update-tip"><b>安装提示：</b>安装版直接运行会覆盖旧版本并保留错题/笔记记录；便携版下载后直接替换原来的便携版 exe 即可（同一台电脑学习记录保留）。若换电脑使用，请先用左上角导出完整备份。</p>`;
            footHtml = (u.isPortable
              ? `<button class="btn" data-act="open-update-url" data-url="${esc(setupUrl)}">下载安装版</button>
                 <button class="btn btn-primary" data-act="open-update-url" data-url="${esc(portUrl)}">${svg('down')} 下载便携版</button>`
              : `<button class="btn" data-act="open-update-url" data-url="${esc(portUrl)}">下载便携版</button>
                 <button class="btn btn-primary" data-act="open-update-url" data-url="${esc(setupUrl)}">${svg('down')} 下载安装版</button>`)
              + `<button class="btn btn-ghost" data-act="ignore-update-version" data-tag="${esc(u.latest.tagName)}">跳过此版本</button>`;
          } else {
            const apkUrl = findAsset('apk') || releaseUrl;
            html += `<p class="update-tip"><b>安装提示：</b>点击下方按钮会跳转到系统浏览器下载新版 APK。下载完成后在通知栏或「下载管理」里点开安装即可，证书一致可直接覆盖安装，错题本、笔记和作答记录都会保留。</p>`;
            footHtml = `<button class="btn" data-act="open-update-url" data-url="${esc(releaseUrl)}">发布页</button>
              <button class="btn btn-primary" data-act="open-update-url" data-url="${esc(apkUrl)}">${svg('down')} 下载新版 APK</button>
              <button class="btn btn-ghost" data-act="ignore-update-version" data-tag="${esc(u.latest.tagName)}">跳过此版本</button>`;
          }
        } else if (!u.checking) {
          footHtml += `<button class="btn" data-act="check-update-now">重新检查</button>`;
        }
      }
      body.innerHTML = html || `<div class="update-banner">点击「重新检查」获取最新版本信息。</div>`;
      foot.innerHTML = footHtml;
    }

    function progressBlockHtml() {
      const pct = Math.max(0, Math.min(100, Number(u.progress.percent) || 0));
      const sizeText = u.progress.total > 0 ? fmtMb(u.progress.received) + ' / ' + fmtMb(u.progress.total) : fmtMb(u.progress.received);
      return `<div class="update-progress">
        <div class="update-progress-top"><span>${u.downloading ? '正在应用内下载…' : '更新包下载完成'}</span><b id="updatePctLabel">${pct}%</b></div>
        <div class="update-progress-track"><div class="update-progress-fill" id="updateDlFill" style="width:${pct}%"></div></div>
        <div class="update-progress-sub" id="updateDlSize">${sizeText}${u.downloading ? ' · 关闭弹窗不中断下载' : ''}</div>
      </div>`;
    }
    let lastCardSync = 0;
    function syncProgressDom() {
      const pct = Math.max(0, Math.min(100, Number(u.progress.percent) || 0));
      const fill = document.getElementById('updateDlFill');
      if (fill) fill.style.width = pct + '%';
      const lbl = document.getElementById('updatePctLabel');
      if (lbl) lbl.textContent = pct + '%';
      const sub = document.getElementById('updateDlSize');
      if (sub) sub.textContent = (u.progress.total > 0 ? fmtMb(u.progress.received) + ' / ' + fmtMb(u.progress.total) : fmtMb(u.progress.received)) + ' · 关闭弹窗不中断下载';
      const now = Date.now();
      if (now - lastCardSync > 1200) { lastCardSync = now; refreshCard(); }
    }
    function startDownload() {
      if (u.downloading || !u.latest) return;
      const kindAsset = u.kind === 'android' ? 'apk' : (u.isPortable ? 'portable' : 'setup');
      const asset = findAssetObj(kindAsset);
      if (!asset || !asset.url) { toast('未找到对应的安装包附件，请改用浏览器下载'); return; }
      u.downloading = true;
      u.downloadError = '';
      u.downloadedPath = '';
      u.installHint = '';
      u.progress = { percent: 0, received: 0, total: Number(asset.size || 0) };
      renderModalBody();
      refreshCard();
      if (u.kind === 'desktop') {
        Promise.resolve(window.desktopSync.downloadUpdate({ url: asset.url, size: Number(asset.size || 0) })).then((res) => {
          u.downloading = false;
          if (res && res.ok) {
            u.downloadedPath = String(res.path || '');
            u.downloadedTag = u.latest.tagName;
            u.progress = { percent: 100, received: Number(res.size || asset.size || 0), total: Number(res.size || asset.size || 0) };
            toast('更新包已下载完成，可以一键安装了');
          } else {
            u.downloadError = (res && res.error) || '下载失败，请检查网络后重试';
          }
          renderModalBody();
          refreshCard();
        }).catch((e) => {
          u.downloading = false;
          u.downloadError = '下载失败：' + (e && e.message ? e.message : String(e));
          renderModalBody();
          refreshCard();
        });
      } else {
        window.__beantiApkDownloadCallback = onApkEvent;
        try {
          window.AndroidApp.downloadApk(asset.url, u.latest.tagName || '', String(Number(asset.size || 0)));
        } catch (e) {
          u.downloading = false;
          u.downloadError = '无法启动应用内下载：' + (e && e.message ? e.message : String(e));
          renderModalBody();
          refreshCard();
        }
      }
    }
    function onApkEvent(raw) {
      let p;
      try { p = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return; }
      if (!p || !p.state) return;
      if (p.state === 'progress') {
        u.downloading = true;
        u.progress = { percent: Number(p.percent) || 0, received: Number(p.received) || 0, total: Number(p.total) || 0 };
        syncProgressDom();
      } else if (p.state === 'done') {
        u.downloading = false;
        u.downloadError = '';
        u.downloadedPath = String(p.fileName || '');
        u.downloadedTag = (u.latest && u.latest.tagName) || '';
        u.progress.percent = 100;
        renderModalBody();
        refreshCard();
        toast('APK 已下载完成，点击「立即安装更新」即可');
      } else if (p.state === 'error') {
        u.downloading = false;
        u.downloadError = String(p.error || '下载失败，请重试');
        renderModalBody();
        refreshCard();
      } else if (p.state === 'need-permission') {
        u.installHint = '请在打开的系统设置页中允许背题助手「安装未知应用」，返回本软件后会自动继续安装。';
        renderModalBody();
      } else if (p.state === 'installing') {
        u.installHint = '已调起系统安装界面，点击「安装」即可完成覆盖更新。';
        renderModalBody();
      } else if (p.state === 'missing') {
        u.downloadedPath = '';
        u.downloadedTag = '';
        u.downloadError = '本地安装包已失效，请重新下载。';
        renderModalBody();
      }
    }
    function applyDesktop() {
      if (!isDownloadReady()) { toast('请先下载更新包'); return; }
      Promise.resolve(window.desktopSync.applyUpdate()).then((res) => {
        if (res && res.ok) {
          u.installHint = '正在关闭软件并自动安装更新，稍后会自动重新打开…';
          renderModalBody();
        } else {
          u.downloadError = (res && res.error) || '启动安装失败';
          renderModalBody();
          toast(u.downloadError);
        }
      }).catch((e) => {
        u.downloadError = '启动安装失败：' + (e && e.message ? e.message : String(e));
        renderModalBody();
      });
    }
    function installAndroid() {
      if (!u.downloadedPath) { toast('请先下载更新包'); return; }
      try { window.AndroidApp.installApk(u.downloadedPath); }
      catch (e) { toast('调起安装失败：' + e.message); }
    }

    return {
      cardHtml,
      open(manual) { openModalUi(); if (!u.checking) runCheck(manual !== false); },
      retry() { runCheck(true); },
      openUrl,
      startDownload,
      applyDesktop,
      installAndroid,
      ignore(tag) {
        if (tag) save('updateIgnoreTag', tag);
        closeModal();
        toast('已跳过 ' + tag + '，可在侧栏随时手动检查更新');
      },
      init() {
        if (u.kind === 'android') {
          window.__beantiApkDownloadCallback = onApkEvent;
          try {
            const info = JSON.parse(window.AndroidApp.getAppInfo() || '{}');
            u.currentVersion = String(info.versionName || '').replace(/^v/i, '');
          } catch (e) { /* ignore */ }
          this._afterVersion();
        } else {
          if (typeof window.desktopSync.onUpdateProgress === 'function') {
            window.desktopSync.onUpdateProgress((p) => {
              if (!p) return;
              u.progress = { percent: Number(p.percent) || 0, received: Number(p.received) || 0, total: Number(p.total) || 0 };
              syncProgressDom();
            });
          }
          Promise.resolve(window.desktopSync.getAppInfo()).then((info) => {
            u.currentVersion = String((info && info.version) || '').replace(/^v/i, '');
            u.isPortable = !!(info && info.isPortable);
            this._afterVersion();
          }).catch(() => { this._afterVersion(); });
        }
      },
      _afterVersion() {
        refreshCard();
        setTimeout(() => {
          const autoPrompt = (tag) => updateCheckerAutoPrompt(tag);
          const tag0 = u.latest && u.latest.tagName;
          if (hasNew() && ignoredTag() !== tag0) {
            autoPrompt(tag0);
          } else if (Date.now() - u.lastCheck > 24 * 3600 * 1000) {
            runCheck(false).then((res) => {
              if (res && res.ok && hasNew() && ignoredTag() !== u.latest.tagName) autoPrompt(u.latest.tagName);
            });
          }
        }, 2200);
      }
    };
    function updateCheckerAutoPrompt(tag) {
      openModalUi();
      toast('检测到新版本 ' + tag + '，可选择下载或稍后提醒');
    }
  })();

  /* ---------- hash routing ---------- */
  function hashFor() {
    if (state.view === 'course') return '#/course/' + encodeURIComponent(state.courseId || 'all') + '/' + state.type;
    if (state.view === 'key') return '#/key/' + (state.keyCol || defaultKeyCol()) + '/' + state.type;
    if (state.view === 'wrong') return '#/wrong/' + (state.wrongCourse && state.wrongCourse !== 'all' ? encodeURIComponent(state.wrongCourse) + '/' : '') + state.type;
    return '#/';
  }
  function syncHash() {
    const h = hashFor();
    if (location.hash !== h) { state._skipHash = true; location.hash = h; }
  }
  function readHash() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    if (!parts.length) return { view: 'dashboard' };
    if (parts[0] === 'course') return { view: 'course', courseId: parts[1] || 'all', type: TYPES[parts[2]] ? parts[2] : 'all' };
    if (parts[0] === 'key') {
      if (KEY_COLUMNS[parts[1]]) return { view: 'key', keyCol: parts[1], type: TYPES[parts[2]] ? parts[2] : 'all' };
      return { view: 'key', keyCol: defaultKeyCol(), type: TYPES[parts[1]] ? parts[1] : 'all' };
    }
    if (parts[0] === 'wrong') {
      if (!parts[1] || TYPES[parts[1]]) return { view: 'wrong', wrongCourse: 'all', type: TYPES[parts[1]] ? parts[1] : 'all' };
      return { view: 'wrong', wrongCourse: parts[1], type: TYPES[parts[2]] ? parts[2] : 'all' };
    }
    return { view: 'dashboard' };
  }

  function render() {
    syncHash();
    document.documentElement.setAttribute('data-theme', state.theme);
    document.getElementById('topbarTitle').textContent = titleFor();
    document.getElementById('wrongCount').textContent = state.wrong.size;
    renderSidebar();
    const main = document.getElementById('main');
    if (state.view === 'dashboard') main.innerHTML = renderDashboard();
    else if (state.view === 'course') main.innerHTML = renderCourse();
    else if (state.view === 'key') main.innerHTML = renderKey();
    else if (state.view === 'wrong') main.innerHTML = renderWrong();
  }
  function navigate(view, opts) {
    Object.assign(state, { type: 'all', category: 'all', page: 1, onlyWrong: false }, opts || {}, { view });
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    closeSidebar();
  }

  /* ---------- views ---------- */
  function renderDashboard() {
    const qs = allQuestions();
    const mastered = qs.filter((q) => state.mastered.has(q.id)).length;
    const hour = new Date().getHours();
    const hello = hour < 11 ? '早上好' : (hour < 18 ? '下午好' : '晚上好');
    // 首页课程卡片同样按考试时间排序，未考在前、已考完自动收纳折叠
    const examOrder = {};
    EXAMS.forEach((ex, i) => { if (ex.courseId && examOrder[ex.courseId] === undefined) examOrder[ex.courseId] = i; });
    const courseList = allCourses().slice().sort((a, b) => {
      const ia = examOrder[a.id], ib = examOrder[b.id];
      if (ia === undefined && ib === undefined) return 0;
      if (ia === undefined) return 1;
      if (ib === undefined) return -1;
      return ia - ib;
    });
    const activeCourses = courseList.filter((co) => !isCourseFinished(co.id));
    const finishedCourses = courseList.filter((co) => isCourseFinished(co.id));
    const courseCardHtml = (co) => {
      const keyN = qs.filter((q) => q.courseId === co.id && isKey(q)).length;
      return `
      <button class="course-card" data-act="nav" data-view="course" data-course="${esc(co.id)}">
        <span class="course-accent" style="background:${esc(co.color)}"></span>
        <div class="course-sub">${esc(co.subtitle)}</div>
        <div class="course-name">${esc(co.name)}</div>
        <div class="course-desc">${esc(co.desc)}</div>
        <div class="course-meta"><span class="tag">${co.count} 道题</span>
          ${Object.keys(TYPES).filter((t) => qs.some((q) => q.courseId === co.id && q.type === t)).map((t) => `<span class="tag">${TYPES[t].short}</span>`).join('')}
          ${keyN ? `<span class="tag" style="color:var(--amber)">★ 重点 ${keyN}</span>` : ''}
        </div>
      </button>`;
    };
    const finishedRows = finishedCourses.map((co) => `
      <div class="dash-finished-card">
        <div class="dash-finished-info">
          <div class="dash-finished-name">${esc(co.name)}</div>
          <div class="dash-finished-meta">${co.count} 道题 · 已考完自动收纳</div>
        </div>
        <div class="dash-finished-acts">
          <button type="button" class="btn btn-sm" data-act="nav" data-view="course" data-course="${esc(co.id)}">进入复习</button>
          <button type="button" class="btn btn-sm" data-act="unfinish-course" data-course="${esc(co.id)}" title="恢复为未考科目，显示在首页与侧栏课程题库">移回未考</button>
        </div>
      </div>`).join('');
    return `
      <div class="hero">
        <div class="hero-text">
          <div class="eyebrow">Exam Review Workspace</div>
          <h1 class="hero-title">${hello}，开始今天的背诵吧</h1>
          <p class="hero-sub">按课程与题型进入题库，点击选项或卡片即可作答、显隐答案；做错的题一键收进错题本，学习记录可随时导出备份。</p>
          <div class="row">
            <button class="btn btn-primary" data-act="nav" data-view="course" data-course="culture" data-type="all">进入企业文化题库 ${svg('book')}</button>
          </div>
        </div>
        <div class="hero-art">${svg('cup')}</div>
      </div>
      <div class="stats">
        ${statCard('indigo', 'book', qs.length, '题库总量')}
        ${statCard('green', 'check', mastered, '已掌握')}
        ${statCard('red', 'alert', state.wrong.size, '错题待复习')}
        ${statCard('amber', 'star', ALL_KEY_IDS.length, '重点标记题')}
      </div>
      <div class="section-head"><h2>课程题库</h2><span>显示未考 ${activeCourses.length} 门${finishedCourses.length ? ' · 已考完 ' + finishedCourses.length + ' 门已自动收起' : ''}</span><span class="spacer"></span></div>
      <div class="course-grid">
        ${activeCourses.length ? activeCourses.map(courseCardHtml).join('') : '<div class="empty-state" style="grid-column:1/-1"><div class="empty-title">未考科目已全部收入下方「已考完」</div><div class="empty-desc">可展开下方折叠区继续复习，或将科目移回未考。</div></div>'}
      </div>
      ${finishedCourses.length ? `<div class="dash-finished">
        <button type="button" class="finished-toggle dash-finished-toggle ${state.dashFinishedOpen ? 'open' : ''}" data-act="toggle-dash-finished" aria-expanded="${state.dashFinishedOpen ? 'true' : 'false'}">
          <span class="ico">${svg('archive')}</span><span class="txt">已考完科目（自动收纳，不影响进入刷题）</span>
          <span class="nav-count">${finishedCourses.length}</span>
          <span class="finished-chev">${svg('chev')}</span>
        </button>
        ${state.dashFinishedOpen ? `<div class="dash-finished-list">${finishedRows}</div>` : ''}
      </div>` : ''}
      ${(() => {
        const allKeys = keyColumnKeys();
        const activeCols = allKeys.filter((k) => !isCourseFinished(KEY_COLUMNS[k].courseId));
        return activeCols.map(spotlightSectionHtml).join('');
      })()}`;
  }
  function spotlightSectionHtml(colKey) {
    const col = KEY_COLUMNS[colKey];
    if (!col) return '';
    return `
      <div class="section-head"><h2>${esc(col.sectionTitle)}</h2><span>${esc(col.sectionSub)}</span></div>
      <div class="spotlight">
        <div class="spotlight-head">${svg('star')}<h2>${esc(col.spotTitle)}</h2><span class="spacer"></span>
          <button class="btn btn-sm btn-amber" data-act="nav" data-view="key" data-col="${colKey}">进入专栏 ${svg('book')}</button></div>
        <p class="spotlight-desc">${esc(col.spotDesc)}</p>
        <div class="spotlight-grid">${keyChipsHtml(colKey)}</div>
      </div>`;
  }
  function keyChipsHtml(colKey) {
    const col = KEY_COLUMNS[colKey];
    if (!col) return '';
    return col.ids.map((id) => {
      const h = (col.hints && col.hints[id]) || [id.slice(-2), ''];
      const q = getQ(id);
      const label = q && q.keyLabel;
      const flag = label
        ? `<em class="chip-flag ${label === '必考' ? 'must' : 'pick'}">${esc(label)}</em>` : '';
      const cls = label === '必考' ? ' is-must' : (label ? ' is-pick' : '');
      return `<button class="key-chip${cls}" data-act="goto-q" data-id="${esc(id)}" data-col="${colKey}">
        <span class="chip-top"><b>${esc(h[0])}</b>${flag}</span><small>${esc(h[1])}</small></button>`;
    }).join('');
  }
  function statCard(color, icon, value, label) {
    return `<div class="stat-card"><div class="stat-icon ${color}">${svg(icon)}</div>
      <div><div class="stat-value">${value}</div><div class="stat-label">${esc(label)}</div></div></div>`;
  }

  function filterQuestions(list, opts) {
    opts = opts || {};
    let out = list.slice();
    if (!opts.ignoreType && state.type !== 'all') out = out.filter((q) => q.type === state.type);
    if (!opts.ignoreCategory && state.category !== 'all') out = out.filter((q) => q.category === state.category);
    if (state.onlyWrong) out = out.filter((q) => state.wrong.has(q.id));
    const kw = state.query.trim().toLowerCase();
    if (kw) out = out.filter((q) => {
      const plain = (s) => String(s || '').replace(/<[^>]+>/g, ' ').toLowerCase();
      return plain(q.stem).includes(kw) || plain(q.answer).includes(kw) || String(q.no).includes(kw);
    });
    return out;
  }

  function renderCourse() {
    const course = state.courseId === 'all'
      ? { id: 'all', name: '全部课程', subtitle: '跨课程浏览', desc: '所有已收录课程的题目汇总，可继续按题型筛选。', color: '#6366f1' }
      : allCourses().find((c) => c.id === state.courseId);
    if (!course) return renderDashboard();
    const base = course.id === 'all' ? allQuestions() : allQuestions().filter((q) => q.courseId === course.id);
    const byType = filterQuestions(base, { ignoreCategory: true });
    const c = counts(base);
    const categories = Array.from(new Set(byType.map((q) => q.category).filter(Boolean)));
    if (state.category !== 'all' && categories.indexOf(state.category) < 0) state.category = 'all';
    const shown = filterQuestions(base);
    const pg = paginate(shown);
    const tabs = [['all', '全部', c.all]].concat(Object.keys(TYPES).filter((t) => c[t]).map((t) => [t, TYPES[t].label, c[t]]));
    return `
      <div class="page-head">
        <div class="eyebrow">Course Bank</div>
        <h1 class="page-title">${esc(course.name)}</h1>
        <p class="page-desc">${esc(course.desc)}</p>
      </div>
      ${toolbarHtml(tabs, categories, shown.length, course.id === 'all' ? null : course)}
      <div class="question-list">${shown.length ? pg.items.map((q) => qcardHtml(q)).join('') + pagerHtml(pg) : emptyHtml('这里暂时没有题目', '换个题型或清除搜索条件试试。')}</div>`;
  }

  function renderKey() {
    const col = KEY_COLUMNS[state.keyCol] || KEY_COLUMNS[defaultKeyCol()];
    if (!col) return '';
    const list = col.ids.map(getQ).filter(Boolean);
    const shown = filterQuestions(list, { ignoreCategory: true });
    const pg = paginate(shown);
    const c = counts(list);
    const tabs = [['all', '全部', c.all]].concat(Object.keys(TYPES).filter((t) => c[t]).map((t) => [t, TYPES[t].label, c[t]]));
    return `
      <div class="page-head">
        <div class="eyebrow" style="color:var(--amber)">${esc(col.eyebrow)}</div>
        <h1 class="page-title">${esc(col.title)}</h1>
        <p class="page-desc">${esc(col.desc)}</p>
      </div>
      ${toolbarHtml(tabs, [], shown.length, { id: col.courseId, name: col.courseName })}
      <div class="question-list">${shown.length ? pg.items.map((q) => qcardHtml(q)).join('') + pagerHtml(pg) : emptyHtml('没有匹配的题目', '清除筛选条件后再试试。')}</div>`;
  }

  function renderWrong() {
    const wrongAll = allQuestions().filter((q) => state.wrong.has(q.id));
    // 学科顺序与侧栏一致：按考试时间先后，未列入考试表的排后
    const examOrder = {};
    EXAMS.forEach((ex, i) => { if (ex.courseId && examOrder[ex.courseId] === undefined) examOrder[ex.courseId] = i; });
    const wrongCourses = allCourses().filter((co) => wrongAll.some((q) => q.courseId === co.id)).sort((a, b) => {
      const ia = examOrder[a.id], ib = examOrder[b.id];
      if (ia === undefined && ib === undefined) return 0;
      if (ia === undefined) return 1;
      if (ib === undefined) return -1;
      return ia - ib;
    });
    const wc = state.wrongCourse || 'all';
    if (wc !== 'all' && !wrongCourses.some((co) => co.id === wc)) state.wrongCourse = 'all';
    const activeCourse = state.wrongCourse || 'all';

    const list = activeCourse === 'all' ? wrongAll : wrongAll.filter((q) => q.courseId === activeCourse);
    const byType = filterQuestions(list, { ignoreCategory: true });
    const categories = Array.from(new Set(byType.map((q) => q.category).filter(Boolean)));
    if (state.category !== 'all' && categories.indexOf(state.category) < 0) state.category = 'all';
    const c = counts(list);
    if (state.type !== 'all' && !c[state.type]) state.type = 'all';
    const shown = filterQuestions(list);
    const pg = paginate(shown);
    const tabs = [['all', '全部', c.all]].concat(Object.keys(TYPES).filter((t) => c[t]).map((t) => [t, TYPES[t].label, c[t]]));

    const courseBar = wrongAll.length ? `
      <div class="chip-row wrong-course-bar">
        <span class="wrong-course-label">按学科筛选</span>
        <button class="chip wrong-course-chip ${activeCourse === 'all' ? 'active' : ''}" data-act="set-wrong-course" data-course="all">全部学科 <i>${wrongAll.length}</i></button>
        ${wrongCourses.map((co) => `<button class="chip wrong-course-chip ${activeCourse === co.id ? 'active' : ''}" data-act="set-wrong-course" data-course="${esc(co.id)}">${esc(co.name)} <i>${wrongAll.filter((q) => q.courseId === co.id).length}</i></button>`).join('')}
      </div>` : '';

    const emptyTitle = wrongAll.length === 0 ? '错题本还是空的' : '当前筛选条件下没有错题';
    const emptyDesc = wrongAll.length === 0 ? '做题时点击题卡右上角的「加入错题」，就能在这里集中复习。' : '换个学科、题型或章节试试。';
    return `
      <div class="page-head">
        <div class="eyebrow">Mistake Notebook</div>
        <h1 class="page-title">错题本</h1>
        <p class="page-desc">按学科集中复习错题；掌握后可以移除，也可以一键导出备份。当前全部共 ${wrongAll.length} 道错题。</p>
      </div>
      ${courseBar}
      <div class="toolbar">
        <div class="tabs">${tabs.map(([t, label, n]) => `<button class="tab ${state.type === t ? 'active' : ''}" data-act="set-type" data-type="${t}">${label} <i>${n}</i></button>`).join('')}</div>
        <span class="spacer"></span>
        ${perPageHtml()}
        <button class="btn btn-sm" data-act="toggle-all" data-mode="${state.answersShown ? 'hide' : 'show'}">${svg(state.answersShown ? 'eyeoff' : 'eye')} ${state.answersShown ? '全部隐藏' : '显示全部'}</button>
        <button class="btn btn-sm btn-danger" data-act="clear-wrong">${svg('trash')} 清空错题本</button>
      </div>
      ${categories.length ? `<div class="chip-row"><button class="chip ${state.category === 'all' ? 'active' : ''}" data-act="set-cat" data-cat="all">全部章节</button>${categories.map((cat) => `<button class="chip ${state.category === cat ? 'active' : ''}" data-act="set-cat" data-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}</div>` : ''}
      <p class="filter-note">${activeCourse === 'all' ? '全部学科' : '《' + esc(courseName(activeCourse)) + '》'}共 ${shown.length} 道错题</p>
      <div class="question-list">${shown.length ? pg.items.map((q) => qcardHtml(q)).join('') + pagerHtml(pg) : emptyHtml(emptyTitle, emptyDesc)}</div>`;
  }

  function toolbarHtml(tabs, categories, n, course) {
    return `
      <div class="toolbar">
        <div class="tabs">${tabs.map(([t, label, num]) => `<button class="tab ${state.type === t ? 'active' : ''}" data-act="set-type" data-type="${t}">${label} <i>${num}</i></button>`).join('')}</div>
        <span class="spacer"></span>
        ${perPageHtml()}
        ${course ? `<button class="btn btn-sm" data-act="redo-course" data-course="${esc(course.id)}" title="重做《${esc(course.name)}》全部题目：清除选择题选项并隐藏答案">${svg('refresh')} 重做本科目</button>` : ''}
        ${course ? (isCourseFinished(course.id)
          ? `<button class="btn btn-sm" data-act="toggle-course-done" data-course="${esc(course.id)}" title="将本科目移回侧栏「课程题库」">${svg('up')} 移回未考</button>`
          : `<button class="btn btn-sm" data-act="toggle-course-done" data-course="${esc(course.id)}" title="提前把本科目收进侧栏「已考完」折叠栏（不影响刷题和错题）">${svg('archive')} 标记已考完</button>`) : ''}
        <button class="btn btn-sm ${state.onlyWrong ? 'btn-amber' : ''}" data-act="only-wrong">${svg('alert')} 只看错题</button>
        <button class="btn btn-sm" data-act="toggle-all" data-mode="${state.answersShown ? 'hide' : 'show'}">${svg(state.answersShown ? 'eyeoff' : 'eye')} ${state.answersShown ? '全部隐藏' : '显示全部'}</button>
      </div>
      ${categories.length ? `<div class="chip-row"><button class="chip ${state.category === 'all' ? 'active' : ''}" data-act="set-cat" data-cat="all">全部章节</button>${categories.map((cat) => `<button class="chip ${state.category === cat ? 'active' : ''}" data-act="set-cat" data-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}</div>` : ''}
      <p class="filter-note">当前显示 ${n} 道题 · 点击「答案」单独显隐，标记后可进入错题本${course && isCourseFinished(course.id) ? ' · 本科目已收入侧栏「已考完」' : ''}</p>`;
  }
  function emptyHtml(title, desc) {
    return `<div class="empty-state"><div class="empty-icon">${svg('book')}</div>
      <div class="empty-title">${esc(title)}</div><div class="empty-desc">${esc(desc)}</div></div>`;
  }

  function qcardHtml(q) {
    const wrong = state.wrong.has(q.id);
    const master = state.mastered.has(q.id);
    const key = isKey(q);
    const keyCol = keyColumnOf(q);
    const keyTag = q.keyLabel === '必考' ? '★ 必考'
      : (q.keyLabel ? q.keyLabel : (keyCol ? KEY_COLUMNS[keyCol].tag : '★ 重点'));
    const keyTagCls = q.keyLabel === '必考' ? ' must-tag' : (q.keyLabel ? ' pick-tag' : '');
    const visible = answerVisible(q);
    const note = state.notes[q.id] || '';
    const type = TYPES[q.type] || TYPES.essay;
    const hasOptions = (q.options || []).length > 0;
    const isChoice = (q.type === 'single' || q.type === 'multiple') && hasOptions;
    const options = (q.options || []).map((o, i) => `<li class="option"><i>${String.fromCharCode(65 + i)}.</i><span>${esc(o)}</span></li>`).join('');
    let choiceHtml = '';
    if (isChoice) {
      const at = state.attempts[q.id] || null;
      const selected = new Set(at ? (at.selected || []) : []);
      const submitted = !!(at && at.submitted);
      const graded = submitted ? gradeAttempt(q, Array.from(selected)) : null;
      const correctSet = answerLetters(q);
      const locked = submitted && q.type !== 'single';
      const optHtml = (q.options || []).map((o, i) => {
        const L = String.fromCharCode(65 + i);
        const cls = ['option'];
        if (selected.has(L)) cls.push('selected');
        let mark = '';
        if (submitted) {
          if (correctSet.has(L)) {
            if (selected.has(L) || q.type !== 'multiple') { cls.push('correct'); mark = '<em class="opt-mark">✓</em>'; }
            else { cls.push('missed'); mark = '<em class="opt-mark">漏</em>'; }
          } else if (selected.has(L)) { cls.push('wrong'); mark = '<em class="opt-mark">✗</em>'; }
          else cls.push('dim');
        }
        return `<button type="button" class="${cls.join(' ')}${locked ? ' locked' : ''}" data-act="pick-option" data-id="${esc(q.id)}" data-letter="${L}" aria-pressed="${selected.has(L)}"${locked ? ' aria-disabled="true"' : ''}><i>${L}</i><span>${esc(o)}</span>${mark}</button>`;
      }).join('');
      const hint = submitted ? '' : `<div class="choice-hint">${q.type === 'multiple' ? '多选题：点击选项可多选，选好后点「提交答案」' : '单选题：点击选项作答'}</div>`;
      let feedback = '';
      if (submitted && graded) {
        const rightText = Array.from(correctSet).sort().join('、') || '—';
        const selectedAllCorrect = selected.size > 0 && Array.from(selected).every((L) => correctSet.has(L));
        const missed = !graded.correct && selectedAllCorrect && selected.size < correctSet.size;
        feedback = graded.correct
          ? `<div class="answer-feedback ok">${svg('check')}<span>回答正确</span></div>`
          : `<div class="answer-feedback bad">${svg('close')}<span>${missed ? '少选了' : '回答错误'}，正确答案：${esc(rightText)}</span></div>`;
      }
      let actions = '';
      if (q.type === 'multiple' && !submitted) {
        actions = `<div class="choice-actions"><button type="button" class="btn btn-sm btn-primary" data-act="submit-answer" data-id="${esc(q.id)}"${selected.size ? '' : ' disabled'}>提交答案${selected.size ? '（已选 ' + selected.size + ' 项）' : ''}</button></div>`;
      } else if (submitted) {
        actions = `<div class="choice-actions"><button type="button" class="btn btn-sm" data-act="reset-attempt" data-id="${esc(q.id)}">重做</button></div>`;
      }
      choiceHtml = `<div class="choice-box">${hint}<div class="options">${optHtml}</div>${feedback}${actions}</div>`;
    }
    return `<article class="qcard ${key ? 'key' : ''} ${q.keyLabel === '必考' ? 'must' : ''} ${wrong ? 'wrong' : ''} ${master ? 'mastered' : ''}" data-qid="${esc(q.id)}">
      <div class="qhead">
        <div class="qno">${esc(q.no || '·')}</div>
        <div class="qtags">
          ${state.view === 'wrong' && (state.wrongCourse || 'all') === 'all' ? `<span class="qtag course-tag">${esc(courseName(q.courseId))}</span>` : ''}
          <span class="qtag type-${q.type}">${type.label}</span>
          ${q.category ? `<span class="qtag">${esc(q.category)}</span>` : ''}
          ${key ? `<span class="qtag key-tag${keyTagCls}">${esc(keyTag)}</span>` : ''}
          ${wrong ? `<span class="qtag wrong-tag">错题</span>` : ''}
          ${master ? `<span class="qtag">已掌握</span>` : ''}
        </div>
        <div class="qactions">
          <button class="qaction ${visible ? 'on' : ''}" data-act="toggle-answer" data-id="${esc(q.id)}" title="显示/隐藏答案">${svg(visible ? 'eyeoff' : 'eye')}<span>${visible ? '隐藏答案' : '显示答案'}</span></button>
          <button class="qaction ${wrong ? 'wrong-on' : ''}" data-act="toggle-wrong" data-id="${esc(q.id)}" title="加入/移出错题本">${svg('alert')}<span>${wrong ? '已收录' : '加入错题'}</span></button>
          <button class="qaction ${master ? 'master-on' : ''}" data-act="toggle-master" data-id="${esc(q.id)}" title="标记已掌握">${svg('check')}<span>${master ? '已掌握' : '标记掌握'}</span></button>
          <button class="qaction" data-act="copy-q" data-id="${esc(q.id)}" title="复制题目与答案">${svg('copy')}</button>
        </div>
      </div>
      <div class="qbody">
        ${q.title ? `<div class="qtitle">${esc(q.title)}</div>` : ''}
        <div class="qstem">${rich(q, 'stem')}${q.stemZh ? `<p class="qzh"><span class="qzh-tag">中文</span>${esc(q.stemZh).replace(/\n/g, '<br>')}</p>` : ''}${!isChoice && options ? `<ul class="options">${options}</ul>` : ''}</div>
        ${choiceHtml}
        <div class="answer-panel ${visible ? 'show' : ''}">
          <button class="answer-label" data-act="toggle-answer" data-id="${esc(q.id)}">${svg(visible ? 'eyeoff' : 'eye')}<span>参考答案</span><span class="spacer"></span><span class="small muted">${visible ? '已展开 · 点击收起' : '点击展开'}</span></button>
          <div class="answer-body">${rich(q, 'answer') || '<p class="muted">（暂无答案，待补充）</p>'}${q.answerZh ? `<p class="qzh zh-answer"><span class="qzh-tag">译文</span>${esc(q.answerZh).replace(/\n/g, '<br>')}</p>` : ''}${q.analysis ? `<div class="answer-analysis">${q.analysis}</div>` : ''}</div>
        </div>
      </div>
      <div class="qfooter"><button class="note-toggle" data-act="toggle-note" data-id="${esc(q.id)}">${svg('note')} ${note ? '查看/编辑笔记' : '写一句背诵笔记'}</button></div>
      <div class="note-box ${note ? 'show' : ''}" data-notebox="${esc(q.id)}">
        <textarea class="note-input" data-note="${esc(q.id)}" placeholder="记下易错点、关键词或自己的记忆口诀…">${esc(note)}</textarea>
      </div>
    </article>`;
  }

  /* ---------- actions ---------- */
  function toggleSet(set, id, key) {
    if (set.has(id)) set.delete(id); else set.add(id);
    save(key, Array.from(set));
  }
  function handleAction(el) {
    const act = el.dataset.act;
    const id = el.dataset.id;
    if (act === 'nav') {
      state.type = 'all'; state.category = 'all'; state.onlyWrong = false;
      navigate(el.dataset.view, {
        courseId: el.dataset.course || (el.dataset.view === 'course' ? state.courseId : null),
        type: el.dataset.type || 'all',
        keyCol: el.dataset.col || state.keyCol || defaultKeyCol()
      });
    } else if (act === 'set-type') {
      state.type = el.dataset.type;
      state.page = 1;
      render();
      document.querySelector('.toolbar') && document.querySelector('.toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (act === 'set-wrong-course') {
      state.wrongCourse = el.dataset.course || 'all';
      state.category = 'all';
      state.page = 1;
      render();
    } else if (act === 'set-cat') {
      state.category = el.dataset.cat;
      state.page = 1;
      render();
    } else if (act === 'set-perpage') {
      const size = parseInt(el.dataset.size, 10);
      if (PER_PAGE_OPTIONS.indexOf(size) >= 0) {
        state.perPage = size;
        save('perPage', size);
        state.page = 1;
        render();
        toast('已设为每页 ' + size + ' 题');
      }
    } else if (act === 'only-wrong') {
      state.onlyWrong = !state.onlyWrong;
      state.page = 1;
      render();
    } else if (act === 'page-go') {
      const p = parseInt(el.dataset.page, 10);
      if (p >= 1) {
        state.page = p;
        render();
        const list = document.querySelector('.question-list');
        if (list) window.scrollTo({ top: Math.max(0, list.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });
      }
    } else if (act === 'toggle-dash-finished') {
      state.dashFinishedOpen = !state.dashFinishedOpen;
      render();
    } else if (act === 'toggle-finished') {
      state.finishedOpen = !state.finishedOpen;
      save('finishedOpen', state.finishedOpen);
      renderSidebar();
    } else if (act === 'toggle-finished-col') {
      state.finishedColOpen = !state.finishedColOpen;
      save('finishedColOpen', state.finishedColOpen);
      if (state.view === 'dashboard') render();
      else renderSidebar();
    } else if (act === 'unfinish-course' && el.dataset.course) {
      const cid = el.dataset.course;
      setCourseFinished(cid, false);
      render();
      toast('《' + courseName(cid) + '》已移回「课程题库」');
    } else if (act === 'toggle-course-done' && el.dataset.course) {
      const cid = el.dataset.course;
      const next = !isCourseFinished(cid);
      setCourseFinished(cid, next);
      if (next) { state.finishedOpen = true; save('finishedOpen', true); }
      render();
      toast(next ? '《' + courseName(cid) + '》已收入侧栏「已考完」' : '《' + courseName(cid) + '》已移回「课程题库」');
    } else if (act === 'toggle-all') {
      state.answersShown = el.dataset.mode === 'show';
      state.answerOverrides = {};
      save('answerOverrides', {});
      render();
    } else if (act === 'redo-course' && el.dataset.course) {
      const cid = el.dataset.course;
      const course = allCourses().find((c) => c.id === cid);
      if (!course) return;
      const ids = allQuestions().filter((q) => q.courseId === cid).map((q) => q.id);
      if (!ids.length) { toast('该科目暂无题目'); return; }
      if (!confirm('重做《' + course.name + '》全部题目？\n\n将清除本科目所有选择题的已选选项与判分结果，并隐藏所有已展开的答案。\n错题本、笔记、已掌握标记不受影响。')) return;
      let cleared = 0;
      ids.forEach((id) => {
        if (state.attempts[id]) { delete state.attempts[id]; cleared++; }
        state.answerOverrides[id] = false;
      });
      state.answersShown = false;
      state.page = 1;
      save('attempts', state.attempts);
      save('answerOverrides', state.answerOverrides);
      render();
      toast('已重做《' + course.name + '》' + (cleared ? '：清空 ' + cleared + ' 道选择题作答，' : '：') + '答案已全部隐藏');
    } else if (act === 'toggle-answer' && id) {
      state.answerOverrides[id] = !answerVisible(getQ(id));
      save('answerOverrides', state.answerOverrides);
      render();
    } else if (act === 'toggle-wrong' && id) {
      toggleSet(state.wrong, id, 'wrong');
      render();
      toast(state.wrong.has(id) ? '已加入错题本' : '已从错题本移除');
    } else if (act === 'toggle-master' && id) {
      toggleSet(state.mastered, id, 'mastered');
      render();
      toast(state.mastered.has(id) ? '已标记掌握' : '已取消掌握标记');
    } else if (act === 'pick-option' && id) {
      const q = getQ(id);
      if (!q) return;
      const L = el.dataset.letter;
      const prev = state.attempts[id] || { selected: [], submitted: false };
      if (prev.submitted && q.type !== 'single') return;
      if (q.type === 'single') {
        const res = gradeAttempt(q, [L]);
        state.attempts[id] = { selected: [L], submitted: true, correct: res.correct };
        save('attempts', state.attempts);
        if (!res.correct && !state.wrong.has(id)) {
          state.wrong.add(id); save('wrong', Array.from(state.wrong));
          toast('回答错误，已加入错题本');
        } else {
          toast(res.correct ? '回答正确' : '回答错误');
        }
        render();
      } else {
        const sel = new Set(prev.selected || []);
        if (sel.has(L)) sel.delete(L); else sel.add(L);
        state.attempts[id] = { selected: Array.from(sel).sort(), submitted: false };
        save('attempts', state.attempts);
        render();
      }
    } else if (act === 'submit-answer' && id) {
      const q = getQ(id);
      if (!q) return;
      const at = state.attempts[id];
      if (!at || !at.selected || !at.selected.length) { toast('请先选择选项'); return; }
      const res = gradeAttempt(q, at.selected);
      state.attempts[id] = { selected: at.selected.slice(), submitted: true, correct: res.correct };
      save('attempts', state.attempts);
      if (!res.correct && !state.wrong.has(id)) {
        state.wrong.add(id); save('wrong', Array.from(state.wrong));
        toast('回答错误，已加入错题本');
      } else {
        toast(res.correct ? '回答正确' : '回答错误');
      }
      render();
    } else if (act === 'reset-attempt' && id) {
      delete state.attempts[id];
      save('attempts', state.attempts);
      render();
    } else if (act === 'toggle-note' && id) {
      const box = document.querySelector('[data-notebox="' + CSS.escape(id) + '"]');
      if (box) { box.classList.toggle('show'); const ta = box.querySelector('textarea'); if (box.classList.contains('show')) ta.focus(); }
    } else if (act === 'copy-q' && id) {
      const q = getQ(id);
      if (!q) return;
      const plain = (s) => String(s || '').replace(/<[^>]+>/g, '\n').replace(/\n{2,}/g, '\n').trim();
      const analysis = q.analysis ? '\n\n解析：\n' + plain(q.analysis) : '';
      const text = '【' + (q.no || '') + ' ' + (TYPES[q.type] || {}).label + '】\n' + plain(q.stem) + (q.stemZh ? '\n中文：' + q.stemZh : '') + '\n\n参考答案：\n' + plain(q.answer) + (q.answerZh ? '\n译文：' + q.answerZh : '') + analysis;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast('题目已复制')).catch(() => toast('复制失败，请手动选择'));
      else toast('当前浏览器不支持一键复制');
    } else if (act === 'goto-q' && id) {
      const colKey = el.dataset.col || defaultKeyCol();
      const col = KEY_COLUMNS[colKey] || KEY_COLUMNS[defaultKeyCol()];
      if (!col) return;
      const idx = col.ids.indexOf(id);
      const page = idx >= 0 ? Math.floor(idx / pageSize()) + 1 : 1;
      navigate('key', { keyCol: colKey, page });
      setTimeout(() => {
        const card = document.querySelector('[data-qid="' + CSS.escape(id) + '"]');
        if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.style.boxShadow = '0 0 0 3px var(--amber-border)'; setTimeout(() => { card.style.boxShadow = ''; }, 1600); }
      }, 80);
    } else if (act === 'clear-wrong') {
      if (state.wrong.size === 0) { toast('错题本已经是空的'); return; }
      if (confirm('确定清空错题本吗？此操作不可撤销（建议先导出备份）。')) {
        state.wrong.clear(); save('wrong', []); state.page = 1; render(); toast('错题本已清空');
      }
    } else if (act === 'open-exam') {
      openExamModal();
    } else if (act === 'exam-go' && el.dataset.course) {
      closeModal();
      navigate('course', { courseId: el.dataset.course });
    } else if (act === 'font-dec') {
      setFont(state.fontScale - 0.05);
    } else if (act === 'font-inc') {
      setFont(state.fontScale + 0.05);
    } else if (act === 'font-set') {
      setFont(parseFloat(el.dataset.scale));
    } else if (act === 'open-export') {
      openExportModal();
    } else if (act === 'export-full') {
      exportData('full'); closeModal();
    } else if (act === 'export-wrong') {
      exportData('wrong'); closeModal();
    } else if (act === 'check-update') {
      if (appUpdater) appUpdater.open(true);
    } else if (act === 'check-update-now') {
      if (appUpdater) appUpdater.retry();
    } else if (act === 'open-update-url') {
      if (appUpdater) appUpdater.openUrl(el.dataset.url || '');
    } else if (act === 'start-update-download') {
      if (appUpdater) appUpdater.startDownload();
    } else if (act === 'apply-update') {
      if (appUpdater) appUpdater.applyDesktop();
    } else if (act === 'install-apk') {
      if (appUpdater) appUpdater.installAndroid();
    } else if (act === 'ignore-update-version') {
      if (appUpdater) appUpdater.ignore(el.dataset.tag || '');
    } else if (act === 'close-modal') {
      closeModal();
    } else if (act === 'pick-file') {
      document.getElementById('fileInput').click();
    }
  }

  /* ---------- import / export ---------- */
  function download(name, text) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  }
  function exportData(mode) {
    const stamp = new Date().toISOString().slice(0, 10);
    if (mode === 'wrong') {
      const names = {};
      Array.from(state.wrong).forEach((id) => {
        const q = getQ(id);
        names[id] = q ? (courseName(q.courseId) + ' / ' + (q.no || '') + ' / ' + String(q.stem || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 48)) : '';
      });
      download('背题助手_错题本_' + stamp + '.json', JSON.stringify({
        app: 'beanti', kind: 'wrong', version: 1, exportedAt: new Date().toISOString(),
        wrong: Array.from(state.wrong), names
      }, null, 2));
      toast('错题本已导出');
      return;
    }
    download('背题助手_完整备份_' + stamp + '.json', JSON.stringify({
      app: 'beanti', kind: 'full', version: 1, exportedAt: new Date().toISOString(),
      wrong: Array.from(state.wrong),
      mastered: Array.from(state.mastered), notes: state.notes,
      answerOverrides: state.answerOverrides, attempts: state.attempts, perPage: pageSize(), theme: state.theme, fontScale: state.fontScale,
      courseDone: state.courseDone
    }, null, 2));
    toast('完整备份已导出');
  }
  function importData(raw) {
    let data;
    try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; }
    catch (e) { toast('JSON 解析失败，请检查文件格式'); return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      toast('仅支持导入本站导出的错题本或备份文件');
      return;
    }
    const known = ['wrong', 'mastered', 'notes', 'answerOverrides', 'attempts', 'perPage', 'theme', 'courseDone'].some((k) => k in data);
    if (!known) { toast('未识别的文件，请选择本站导出的错题本或备份'); return; }
    let wrongAdded = 0;
    if (Array.isArray(data.wrong)) {
      data.wrong.forEach((id) => {
        if (typeof id === 'string' && getQ(id) && !state.wrong.has(id)) { state.wrong.add(id); wrongAdded++; }
      });
    }
    if (Array.isArray(data.mastered)) data.mastered.forEach((id) => { if (typeof id === 'string' && getQ(id)) state.mastered.add(id); });
    if (data.notes && typeof data.notes === 'object') Object.assign(state.notes, data.notes);
    if (data.answerOverrides && typeof data.answerOverrides === 'object') Object.assign(state.answerOverrides, data.answerOverrides);
    if (data.attempts && typeof data.attempts === 'object') Object.assign(state.attempts, data.attempts);
    if (PER_PAGE_OPTIONS.indexOf(data.perPage) >= 0) state.perPage = data.perPage;
    if (data.theme === 'dark' || data.theme === 'light') state.theme = data.theme;
    if (typeof data.fontScale === 'number' && isFinite(data.fontScale)) {
      state.fontScale = Math.min(1.35, Math.max(0.85, Math.round(data.fontScale * 100) / 100));
      applyFont();
    }
    save('wrong', Array.from(state.wrong));
    save('mastered', Array.from(state.mastered)); save('notes', state.notes);
    save('answerOverrides', state.answerOverrides); save('attempts', state.attempts);
    if (data.courseDone && typeof data.courseDone === 'object') {
      Object.keys(data.courseDone).forEach((cid) => {
        const v = data.courseDone[cid];
        if (v === true || v === false) state.courseDone[cid] = v;
      });
    }
    save('theme', state.theme); save('fontScale', state.fontScale); save('perPage', state.perPage);
    save('courseDone', state.courseDone);
    closeModal(); render();
    toast(data.kind === 'wrong' ? '错题本已导入，新增 ' + wrongAdded + ' 题' : '备份已导入，已恢复错题、进度与笔记');
  }

  /* ---------- modals ---------- */
  function openModal(html) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = '<div class="modal-backdrop" data-act="close-modal"></div><div class="modal">' + html + '</div>';
    root.classList.add('show'); root.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    const root = document.getElementById('modalRoot');
    root.classList.remove('show'); root.setAttribute('aria-hidden', 'true'); root.innerHTML = '';
  }
  function openImportModal() {
    openModal(`
      <div class="modal-head"><div class="modal-title">导入备份 / 错题本</div><button class="close-btn" data-act="close-modal">${svg('close')}</button></div>
      <div class="modal-body">
        <p style="margin-top:0">选择在本站导出的 <b>完整备份</b> 或 <b>仅错题本</b> 文件，导入采用<b>合并</b>方式，不会清空已有的错题与笔记：</p>
        <ul style="padding-left:20px;margin:8px 0">
          <li>仅错题本：把文件里的错题并进当前错题本</li>
          <li>完整备份：恢复错题本、已掌握标记、笔记、选择题作答记录与主题</li>
        </ul>
        <p class="small muted">本页面是静态题库，题目与课程由数据文件提供，网页内不支持添加题目或课程。</p>
      </div>
      <div class="modal-foot"><button class="btn" data-act="close-modal">取消</button>
        <button class="btn btn-primary" data-act="pick-file">${svg('up')} 选择 JSON 文件</button></div>`);
  }
  function openExportModal() {
    openModal(`
      <div class="modal-head"><div class="modal-title">导出学习数据</div><button class="close-btn" data-act="close-modal">${svg('close')}</button></div>
      <div class="modal-body">
        <p style="margin-top:0">下载的文件可保存在 U 盘或云盘，换设备时用顶部的导入按钮恢复即可继续复习。</p>
        <p><b>仅错题本</b>：只导出错题本里的题目编号，适合单独备份错题、发给同学。<br>
        <b>完整备份</b>：包含错题本、已掌握标记、笔记、选择题作答记录、每页题数与主题设置。</p>
        <p class="small muted">题库内容由静态文件提供，不在导出范围内。</p>
      </div>
      <div class="modal-foot"><button class="btn" data-act="close-modal">取消</button>
        <button class="btn" data-act="export-wrong">${svg('down')} 仅错题本</button>
        <button class="btn btn-primary" data-act="export-full">${svg('down')} 完整备份</button></div>`);
  }

  /* ---------- exam schedule popup ---------- */
  const pad2 = (n) => (n < 10 ? '0' : '') + n;
  function examRange(ex) {
    const s = new Date(ex.start), e = new Date(ex.end);
    return pad2(s.getHours()) + ':' + pad2(s.getMinutes()) + '–' + pad2(e.getHours()) + ':' + pad2(e.getMinutes());
  }
  function countdownText(ms) {
    const mins = Math.max(1, Math.ceil(ms / 60000));
    const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
    if (d > 0) return '还有 ' + d + ' 天 ' + h + ' 小时';
    if (h > 0) return '还有 ' + h + ' 小时 ' + m + ' 分钟';
    return '还有 ' + mins + ' 分钟';
  }
  function examDateLine(ex) {
    const s = new Date(ex.start);
    return s.getFullYear() + '年' + (s.getMonth() + 1) + '月' + s.getDate() + '日（' + WEEKDAYS[s.getDay()] + '）';
  }
  function openExamModal() {
    if (!EXAMS.length) { toast('还没有配置考试时间'); return; }
    const now = new Date();
    const nextIdx = (() => {
      const on = EXAMS.findIndex((ex) => now >= new Date(ex.start) && now <= new Date(ex.end));
      if (on >= 0) return on;
      return EXAMS.findIndex((ex) => now < new Date(ex.start));
    })();
    const next = nextIdx >= 0 ? EXAMS[nextIdx] : null;
    let banner = '';
    if (next) {
      const s = new Date(next.start), e = new Date(next.end);
      const ongoing = now >= s && now <= e;
      const courseId = next.courseId && allCourses().some((c) => c.id === next.courseId) ? next.courseId : '';
      banner = `<div class="exam-banner ${ongoing ? 'ongoing' : ''}">
        <div class="exam-banner-label">${ongoing ? '正在进行' : '下一场考试'}</div>
        <div class="exam-banner-name">${esc(next.name)}</div>
        <div class="exam-banner-grid">
          <div class="exam-banner-cell time">
            <div class="ebc-label">${svg('clock')}<span>考试时间</span></div>
            <div class="ebc-main">${examRange(next)}</div>
            <div class="ebc-sub">${s.getMonth() + 1}月${s.getDate()}日 <em class="ebc-week">${WEEKDAYS[s.getDay()]}</em></div>
          </div>
          <div class="exam-banner-cell place ${next.place ? 'has-room' : 'tbd'}">
            <div class="ebc-label">${svg('pin')}<span>考试考场</span></div>
            <div class="ebc-main">${next.place ? esc(next.place) : '待公布'}</div>
            <div class="ebc-sub">${next.place ? '考场已确认' : '等待学校通知'}</div>
          </div>
        </div>
        <div class="exam-banner-row">
          <span class="exam-count">${ongoing ? '剩余 ' + countdownText(e - now).replace(/^还有 /, '') : countdownText(s - now)}</span>
          ${courseId ? `<button type="button" class="exam-banner-btn" data-act="exam-go" data-course="${esc(courseId)}">去刷对应题库 ${svg('chev')}</button>` : ''}
        </div>
      </div>`;
    } else {
      banner = `<div class="exam-banner done"><div class="exam-banner-label">考试已全部结束</div><div class="exam-banner-name">辛苦了，祝假期愉快</div></div>`;
    }
    const rows = EXAMS.map((ex, i) => {
      const s = new Date(ex.start), e = new Date(ex.end);
      const st = now < s ? 'upcoming' : (now <= e ? 'ongoing' : 'done');
      const isNext = i === nextIdx;
      const tag = st === 'done' ? '已结束' : (st === 'ongoing' ? '进行中' : (isNext ? '下一场' : ''));
      const courseId = ex.courseId && allCourses().some((c) => c.id === ex.courseId) ? ex.courseId : '';
      const inner = `<span class="exam-date"><small>${s.getFullYear()}年</small><b>${s.getMonth() + 1}/${s.getDate()}</b><span class="exam-week">${WEEKDAYS[s.getDay()]}</span></span>
        <span class="exam-info">
          <span class="exam-name">${esc(ex.name)}${tag ? `<em class="exam-state ${st}">${tag}</em>` : ''}</span>
          <span class="exam-chips">
            <span class="exam-chip time">${svg('clock')}<b>${examRange(ex)}</b></span>
            ${ex.place
              ? `<span class="exam-chip room has-room">${svg('pin')}<b>${esc(ex.place)}</b></span>`
              : `<span class="exam-chip room tbd">${svg('pin')}<span>考场待公布</span></span>`}
          </span>
        </span>
        ${courseId ? `<span class="exam-go">去刷题 ${svg('chev')}</span>` : ''}`;
      return courseId
        ? `<button type="button" class="exam-row ${st} ${isNext ? 'next' : ''}" data-act="exam-go" data-course="${esc(courseId)}">${inner}</button>`
        : `<div class="exam-row ${st} ${isNext ? 'next' : ''}">${inner}</div>`;
    }).join('');
    openModal(`
      <div class="modal-head"><div class="modal-title">期末考试时间安排</div><button class="close-btn" data-act="close-modal" aria-label="关闭">${svg('close')}</button></div>
      <div class="modal-body exam-body">
        ${banner}
        <div class="exam-list">${rows}</div>
        <p class="exam-foot">共 ${EXAMS.length} 场考试 · 倒计时按当前设备时间计算，如有调整以学校通知为准</p>
      </div>`);
  }

  /* ---------- events ---------- */
  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('overlay').classList.remove('show');
  }
  function bind() {
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (el) { e.preventDefault(); handleAction(el); return; }
      const sb = document.getElementById('sidebar');
      if (!e.target.closest('.topbar') && !e.target.closest('.sidebar')) closeSidebar();
    });
    document.getElementById('menuBtn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
      document.getElementById('overlay').classList.toggle('show');
    });
    document.getElementById('overlay').addEventListener('click', closeSidebar);
    document.getElementById('themeBtn').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      save('theme', state.theme); render();
      toast(state.theme === 'dark' ? '已切换到黑夜模式' : '已切换到白天模式');
    });
    document.getElementById('importBtn').addEventListener('click', openImportModal);
    document.getElementById('exportBtn').addEventListener('click', openExportModal);
    document.getElementById('wrongTopBtn').addEventListener('click', () => navigate('wrong'));
    document.getElementById('examFab').addEventListener('click', openExamModal);
    const fontBtn = document.getElementById('fontBtn');
    const fontPop = document.getElementById('fontPop');
    fontBtn.addEventListener('click', () => {
      const open = !fontPop.classList.contains('show');
      fontPop.classList.toggle('show', open);
      fontBtn.classList.toggle('on', open);
      fontBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) updateFontPop();
    });
    document.addEventListener('click', (e) => {
      if (fontPop.classList.contains('show') && !e.target.closest('#fontPop') && !e.target.closest('#fontBtn')) closeFontPop();
    });

    const search = document.getElementById('searchInput');
    let timer;
    search.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => { state.query = search.value; state.page = 1; render(); }, 120);
    });
    search.addEventListener('focus', () => search.parentElement.classList.add('expand'));
    search.addEventListener('blur', () => { if (!search.value) search.parentElement.classList.remove('expand'); });

    document.addEventListener('input', (e) => {
      if (e.target.matches('[data-note]')) {
        state.notes[e.target.dataset.note] = e.target.value;
        clearTimeout(bind._note);
        bind._note = setTimeout(() => save('notes', state.notes), 300);
      }
    });
    document.getElementById('fileInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => importData(String(reader.result));
      reader.onerror = () => toast('文件读取失败');
      reader.readAsText(file, 'utf-8');
      e.target.value = '';
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeModal(); closeSidebar(); closeFontPop(); }
      if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) {
        e.preventDefault(); search.focus();
      }
    });
    window.addEventListener('hashchange', () => {
      if (state._skipHash) { state._skipHash = false; return; }
      Object.assign(state, { type: 'all', category: 'all', page: 1, onlyWrong: false, courseId: null }, readHash());
      render();
    });
  }

  window.BeantiSyncRuntime = {
    reloadFromStorage() {
      state.answerOverrides = load('answerOverrides', {});
      state.attempts = load('attempts', {});
      state.wrong = new Set(load('wrong', []));
      state.mastered = new Set(load('mastered', []));
      state.notes = load('notes', {});
      state.courseDone = load('courseDone', {});
      render();
    }
  };

  const forcedTheme = new URLSearchParams(location.search).get('theme');
  if (forcedTheme === 'dark' || forcedTheme === 'light') state.theme = forcedTheme;
  Object.assign(state, { type: 'all', category: 'all', page: 1, onlyWrong: false, courseId: null }, readHash());
  applyFont();
  updateFontPop();
  bind();
  render();
  if (appUpdater) appUpdater.init();

  /* ---------- 考试结束自动收起（只刷新侧栏，首页除外——首页停留时同步收纳已考学科，绝不打断正在作答的主区域） ---------- */
  let lastFinishedIds = new Set(allCourses().filter((co) => isCourseFinished(co.id)).map((co) => co.id));
  function checkAutoFold() {
    const nowFinished = allCourses().filter((co) => isCourseFinished(co.id));
    const sig = nowFinished.map((co) => co.id).sort().join(',');
    if (sig === Array.from(lastFinishedIds).sort().join(',')) return;
    const newlyDone = nowFinished.filter((co) => !lastFinishedIds.has(co.id));
    lastFinishedIds = new Set(nowFinished.map((co) => co.id));
    if (state.view === 'dashboard') render();
    else renderSidebar();
    if (newlyDone.length) {
      const names = newlyDone.map((co) => '《' + co.name + '》').join('、');
      toast(names + '已自动收入「已考完」');
    }
  }
  setInterval(checkAutoFold, 15000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkAutoFold();
  });
})();
