# 课程内容数据规范

课程内容**不是** UI 文案，走的是 `renderer/js/catalog.js` 那条先例：数据内联在 JS 里，
由模块直接渲染，不进 i18n 字典。一门课一个文件，放在 `renderer/js/content/courses/`。

## 1. 文件形态

每个文件是一个 IIFE，同时兼容浏览器与 Node（`tools/seed-courses.js` 要 `require` 它入库）：

```js
'use strict';

/**
 * courses/data-structures.js — 数据结构
 * ...
 */

(function (root) {
  const course = {
    /* 见第 2 节 */
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
```

## 2. 课程对象

```js
{
  id: 'data-structures',            // 小写连字符，稳定，入库主键
  title: '数据结构',                 // ≤ 12 字
  subtitle: '把数据组织成可计算的结构',  // 一句话，≤ 30 字
  tagline: '从数组的连续内存讲到图的最短路，每个结论都配一段能跑通的代码。',
  level: '基础',                    // 基础 | 进阶 | 实战
  icon: 'layers',                   // UI.icon 的 key，见第 5 节
  accent: 'indigo',                 // indigo | jade | amber | rose，见第 6 节
  hours: 6,                         // 预计学时（整数）
  chapters: [ /* 第 3 节 */ ],
}
```

## 3. 章节对象

```js
{
  id: 'ds-linear',                  // 课程内唯一
  title: '线性表与复杂度',            // 不带「第一章」前缀，序号由渲染层加
  lead: '导语一句话，说明这一章解决什么问题。',
  blocks: [ /* 第 4 节 */ ],
  takeaways: ['一句话结论', '…'],     // 2–4 条，章末「带走」卡片
}
```

## 4. 块（blocks）

块是**扁平的判别式数组**，`t` 是类型。渲染层只认下面 6 种，**不要发明新类型**。

| `t` | 字段 | 说明 |
| --- | --- | --- |
| `p` | `text` | 正文段落 |
| `h` | `text` | 二级小标题（章内分节） |
| `code` | `lang`, `code`, `title?` | 代码块；`lang` 取 `js` / `python` / `c` / `sql` / `text` |
| `list` | `items`, `ordered?` | 列表，`items` 是字符串数组 |
| `note` | `tone`, `title?`, `text` | 提示块；`tone` 取 `key`（要点）/ `warn`（易错）/ `tip`（经验） |
| `table` | `head`, `rows` | 表格，`rows` 是二维字符串数组 |

### 行内标记（只支持这 3 种，不要嵌套）

| 写法 | 渲染效果 |
| --- | --- |
| `**文字**` | 强调色 + 加粗（视觉重心） |
| `==文字==` | 强调色 + 2px 粗下划线（关键结论、必须记住的名词） |
| `` `文字` `` | 行内代码（等宽、浅底） |

规矩：
- 一个段落里 `**` 与 `==` 合计**不超过 2 处**，否则整段都在喊，等于没重点；
- `==` 只用在**定义、结论、必须背下来的名字**上；
- 代码块里的 `**` / `==` **没有特殊含义**，原样显示，不要在里面用。

## 5. 代码块要求

- 长度 **8–24 行**，超过 24 行要拆成两段并加 `h` 小标题；
- 必须是**能看懂、能跑通意思**的代码，不要伪代码占位（`// TODO` 一律不要）；
- 每段代码前用一句 `p` 说明它在算什么，后面用 `note` 或 `p` 解释关键行；
- 缩进 2 空格（JS/Python）/ 4 空格（C）；
- 中文注释可以，但**注释不要超过代码行数的一半**。

## 6. 篇幅与风格

- 每门课 **5–6 章**，每章 **8–14 个块**，其中**至少 2 个 `code`**；
- 语气：像一个耐心的工程师在讲，不用「本文将」「让我们一起」这类填充句；
- 每个新概念先给动机（为什么需要它），再给定义，再给例子；
- 中文标点，术语第一次出现时给英文原文，如「平摊复杂度（amortized complexity）」。

## 7. 配色与图标（渲染层已实现，数据侧只需填名字）

`accent` 决定课程卡与章节强调色，四选一：`indigo` / `jade` / `amber` / `rose`。

`icon` 必须是 `renderer/js/core/ui.js` 里已有的 key（线框图标，24×24 stroke）。
本批课程固定用：数据结构 `layers`、计算机组成原理 `sliders`、操作系统 `gear`、计算机网络 `globe`。
其它可用的还有 `book` `graduation` `compass` `target` `map` `chart` `timer` `bulb` `medal` `flag` `star`。
填了不存在的 key 会回退成 `sparkle`，不算报错，但请从上面挑。
