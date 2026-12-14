# 背题助手 · 期末题库

为了大三上半年期末复习而做的纯静态网站，可直接部署到 GitHub Pages。

## 功能

- **按课程与题型分区**：课程卡片进入题库，题型导航分为单选、多选、填空、解答；当前已录入《专业英语》与《产业前沿与企业文化》，更多课程可持续添加。
- **课堂重点五题**：企业文化第 01、07、14、16、22 题带「★ 课堂重点」标记，并有独立专栏只展示这五题。
- **答案显隐**：每道题可单独显隐答案，也可一键全部显示 / 隐藏。
- **错题本**：一键收录 / 移出，跨课程集中复习，支持筛选、清空。
- **掌握标记与笔记**：记录已掌握状态，每道题可写背诵笔记。
- **导入导出**：完整备份含进度、错题、笔记；简洁题库格式可用于新增课程与题目。
- **白天 / 黑夜模式**：一键切换，随备份一起保存。
- **手机端适配**：侧栏自动收起为抽屉，题卡与筛选栏响应式排布。

## 本地预览

在项目根目录启动任意静态文件服务器，例如：

```bash
python -m http.server 8000
```

浏览器打开 `http://localhost:8000`。

## 部署到 GitHub Pages

1. 将本仓库推送到 GitHub（仓库名任意）。
2. 进入仓库 **Settings → Pages**。
3. Build and deployment 选择 **Deploy from a branch**，Branch 选 `main`（或 `master`），目录选 `/ (root)`，保存。
4. 等待部署完成后访问 `https://<用户名>.github.io/<仓库名>/`。

站点没有构建步骤，不需要 Node / Python 运行时。

## 题库数据

`data/questions.js` 由 `docx/` 下的 Word 题库解析生成，结构为：

```js
window.QUESTION_BANKS = {
  version: 1,
  courses: [{ id, name, subtitle, desc, color }],
  questions: [{
    id, no, courseId, type, category, stem, answer, key, options?
  }]
};
```

- `type`：`single`（单选）/ `multiple`（多选）/ `blank`（填空）/ `essay`（解答）
- `stem` / `answer`：支持简单 HTML；导入的自定义题目会自动转义为纯文本
- `key: true` 的题目会显示课堂重点标记，并出现在重点五题专栏

新增固定题库时，可直接编辑 `data/questions.js`，或在网站内用「导入题库」添加（数据保存在浏览器 localStorage，适合个人使用）。

### 简洁导入格式

```json
[
  {
    "course": "高等数学",
    "type": "single",
    "category": "第一章",
    "stem": "题目内容",
    "options": ["选项A", "选项B", "选项C", "选项D"],
    "answer": "A"
  }
]
```

相同 `course` 的题目会自动归为同一门课程，并出现在首页课程列表里。
