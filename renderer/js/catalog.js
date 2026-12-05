'use strict';

/**
 * catalog.js — the capability catalog. Single source of truth for every
 * learning capability BAIStudy has or plans, grouped the way the product thinks
 * about them. Drives the Learning Hub, the Home module strip and the nav.
 *
 * This is *content data*, not UI chrome, so each entry carries its own
 * bilingual copy instead of i18n keys (keys are reserved for interface
 * strings that repeat across surfaces).
 *
 * status: 'live'  → shipped, click goes straight to the module
 *         'beta'  → usable today, clearly labelled as an early version
 *         'soon'  → not built yet; the hub shows the roadmap instead
 * module: registry id that implements it (only for live/beta)
 * hubParent: 从指定能力的卡片进入；自身仍是可检索、可直达的能力。
 * phase:  1 = this release · 2 = next · 3 = later
 */
(function () {
  const categories = [
    { id: 'ai', icon: 'sparkle', zh: 'AI 与技术驱动', en: 'AI & Tech-Driven' },
    { id: 'model', icon: 'map', zh: '模式与证书', en: 'Formats & Credentials' },
    { id: 'method', icon: 'compass', zh: '方法与能力', en: 'Methods & Skills' },
    { id: 'eco', icon: 'globe', zh: '理念与生态', en: 'Philosophy & Ecosystem' },
  ];

  const entries = [
    /* ------------------------- AI & tech-driven ------------------------- */
    {
      id: 'ai-companion',
      cat: 'ai',
      icon: 'sparkle',
      module: 'companion',
      status: 'beta',
      phase: 1,
      zh: {
        t: 'AI 学伴',
        d: '基于你的学习数据生成今日计划，随时检索卡片释义；接入大模型后开启对话式辅导。',
        plan: [
          '接入大模型，从"检索"升级为真对话辅导',
          '基于错题记录自动生成个性化讲解',
          '情绪感知：疲惫时自动切换到轻量任务',
        ],
      },
      en: {
        t: 'AI Companion',
        d: 'Builds your daily plan from real study data and looks up cards on demand; full conversational tutoring arrives with a model backend.',
        plan: [
          'Plug in an LLM to upgrade lookup into real dialogue',
          'Personal explanations generated from your mistakes',
          'Mood-aware: ease off automatically when tired',
        ],
      },
    },
    {
      id: 'ai-classroom',
      cat: 'ai',
      icon: 'graduation',
      module: 'live',
      status: 'beta',
      phase: 3,
      zh: {
        t: '全 AI 守护课堂',
        d: '一节会开课的本地课堂：实时白板、随堂测、答疑与自动课堂笔记。',
        plan: ['接入大模型主持，讲解与追问真正对答', '同学角色一起讨论', '课堂回放与逐字稿导出'],
      },
      en: {
        t: 'AI Guardian Classroom',
        d: 'A class that actually runs: live whiteboard, a poll in the middle, Q&A and automatic notes.',
        plan: [
          'Plug in a model to host and follow up',
          'A classmate voice to discuss with',
          'Session replay and transcript export',
        ],
      },
    },
    {
      id: 'micro',
      cat: 'ai',
      icon: 'timer',
      module: 'micro',
      status: 'live',
      phase: 1,
      zh: {
        t: '微学习 / 短格式学习',
        d: '3 / 5 / 10 分钟各抽一组词：先记、再选词、最后拼写，学完给出本轮词表。',
        plan: [
          '3 分钟 5 词 · 5 分钟 8 词 · 10 分钟 15 词',
          '抽中的词下一组不再重复',
          '语音朗读的"听一眼"模式',
        ],
      },
      en: {
        t: 'Micro Learning',
        d: 'A burst of new words per slot: meet them, choose them, spell them — then see what you learned.',
        plan: [
          '5 words in 3 min · 8 in 5 min · 15 in 10 min',
          'Words drawn once are not drawn again',
          'A "listen-only" mode with speech',
        ],
      },
    },
    {
      id: 'scenario',
      cat: 'ai',
      icon: 'bulb',
      module: 'scenario',
      status: 'live',
      phase: 2,
      zh: {
        t: '模拟 / 情境学习',
        d: '咖啡店、机场、面试与诊所，在连贯对话的完整回答中填好一个词。',
        plan: [
          '选择图片场景，完成四轮英文对话',
          '根据语境填写缺词，查看正确整句后继续',
          '回顾成绩与作答，已有同词卡同步更新复习进度',
        ],
      },
      en: {
        t: 'Scenario & Simulation',
        d: 'Complete replies one word at a time in café, airport, interview and clinic conversations.',
        plan: [
          'Choose a photo scene and follow four English exchanges',
          'Fill the missing word and read the complete reply before continuing',
          'Review your results; existing matching cards receive an SRS update',
        ],
      },
    },
    {
      id: 'video',
      cat: 'ai',
      icon: 'image',
      module: 'lesson',
      status: 'live',
      phase: 3,
      zh: {
        t: '视频演示课',
        d: '用 ffmpeg 现场合成真实 MP4：单词或课程章节都能出片，带配音、进度条与历史记录。',
        plan: ['单词卡组与课程章节两种片源', '渲染进度可见、可取消，成品可直接观看或下载', '检查点与时间轴笔记仍在大纲模式里'],
      },
      en: {
        t: 'Video Lessons',
        d: 'Renders a real MP4 with ffmpeg: a deck or a course chapter, narrated, with a progress bar and a history.',
        plan: [
          'Two sources: word decks and course chapters',
          'Visible, cancellable renders — watch or download the result',
          'Checkpoints and timeline notes stay in outline mode',
        ],
      },
    },
    {
      id: 'dictation',
      cat: 'ai',
      icon: 'mic',
      module: 'dictation',
      status: 'live',
      phase: 3,
      zh: {
        t: '听写与跟读',
        d: '只出声不显示：听到什么写什么，逐字比对，接近的写法也标出来。',
        plan: ['麦克风跟读与发音评分', '按错词生成专项听写', '生词本与个人语速档案'],
      },
      en: {
        t: 'Dictation & Shadowing',
        d: 'Audio only: type what you hear, graded character by character, near misses shown.',
        plan: [
          'Microphone shadowing with pronunciation scoring',
          'Targeted dictation built from your misses',
          'A personal speed profile',
        ],
      },
    },
    {
      id: 'media',
      cat: 'ai',
      icon: 'mic',
      module: 'media',
      status: 'live',
      phase: 2,
      zh: {
        t: '播客 / 视频学习',
        d: '把卡组读成播客，或做成自动翻页的卡片影像——通勤路上也能过一遍。',
        plan: ['卡片内容的自动播客合成', '重点卡片的讲解短视频', '倍速与断点续听'],
      },
      en: {
        t: 'Podcast & Video',
        d: 'Turns a deck into a spoken playlist or an auto-advancing card film — learn on the commute.',
        plan: [
          'Text-to-speech podcast per deck',
          'Short explainer videos for key cards',
          'Playback speed and resume',
        ],
      },
    },
    {
      id: 'immersive',
      cat: 'ai',
      icon: 'vr',
      module: null,
      status: 'soon',
      phase: 3,
      zh: {
        t: '沉浸式学习（VR/AR/XR）',
        d: '词语长在你房间里的 AR 花园，与 VR 记忆宫殿。',
        plan: ['WebXR 记忆宫殿原型', 'AR 桌面词语花园', '空间音频提示'],
      },
      en: {
        t: 'Immersive (VR/AR/XR)',
        d: 'An AR garden growing on your desk and a VR memory palace.',
        plan: ['WebXR memory palace prototype', 'AR desk garden', 'Spatial audio cues'],
      },
    },
    {
      id: 'game',
      cat: 'ai',
      icon: 'sword',
      module: 'battle',
      status: 'live',
      phase: 1,
      zh: {
        t: '游戏化学习',
        d: '一行之差：补上缺少的那一行代码，答对就出手、答错掉一颗心——五座岛，五个敌人。',
        plan: ['更多题目与语言', '连击与道具', '每关的首领战'],
      },
      en: {
        t: 'Game-Based Learning',
        d: 'One Line Apart: fill in the missing line, strike when you are right — five islands, five enemies.',
        plan: [
          'More questions and languages',
          'A long-term "vine" collection grown from missed words',
        ],
      },
    },

    /* ----------------------- formats & credentials ---------------------- */
    {
      id: 'blended',
      cat: 'model',
      icon: 'layers',
      module: 'blended',
      status: 'live',
      phase: 2,
      zh: {
        t: '学习计划',
        d: '今天：按待复习卡片安排复习和专注时段，生成混合式学习日程。',
        plan: ['复习 + 专注的自动交替排程', '导入线下课程表', '线上线下进度统一结算'],
      },
      en: {
        t: 'Learning plan',
        d: 'Today: alternate card reviews with focus blocks in a blended learning schedule.',
        plan: [
          'Auto-alternating review + focus plan',
          'Import an offline timetable',
          'Unified progress across both',
        ],
      },
    },
    {
      id: 'flipped',
      cat: 'model',
      icon: 'refresh',
      module: 'flipped',
      status: 'live',
      phase: 2,
      zh: {
        t: '翻转课堂',
        d: '先看材料、带着问题来复习，把答疑留给"课堂时间"。',
        plan: ['课前材料包 + 预习检查题', '问题清单自动汇总', '课后错题回流复习队列'],
      },
      en: {
        t: 'Flipped Classroom',
        d: 'Study the material first, bring questions to class time.',
        plan: [
          'Pre-class packs with warm-up checks',
          'Auto-collected question lists',
          'Post-class mistakes flow back to review',
        ],
      },
    },
    {
      id: 'credential',
      cat: 'model',
      icon: 'medal',
      module: 'credential',
      status: 'live',
      phase: 2,
      zh: {
        t: '微证书 / 纳米证书',
        d: '卡片组掌握度达标即颁发可分享的微证书。',
        plan: ['掌握度 ≥ 90% 自动颁发', '可导出的证书卡片（PNG/PDF）', '证书墙与时间线'],
      },
      en: {
        t: 'Micro-credentials',
        d: 'Reach mastery on a deck and earn a shareable nano-certificate.',
        plan: [
          'Auto-issued at 90% mastery',
          'Exportable certificate cards',
          'A certificate wall and timeline',
        ],
      },
    },
    {
      id: 'bootcamp',
      hubParent: 'blended',
      cat: 'model',
      icon: 'flag',
      module: 'bootcamp',
      status: 'live',
      phase: 2,
      zh: {
        t: '长期目标',
        d: '在 7、14 或 30 天的训练营里，用每天的专注分钟数打卡。',
        plan: ['按考试日期倒排的冲刺计划', '每日打卡与中断补救', '结营报告'],
      },
      en: {
        t: 'Long-term goals',
        d: 'Work toward a daily focus target in a 7-, 14- or 30-day bootcamp.',
        plan: [
          'Countdown plans pinned to an exam date',
          'Daily check-ins with catch-up days',
          'A graduation report',
        ],
      },
    },
    {
      id: 'import',
      cat: 'model',
      icon: 'download',
      module: 'import',
      status: 'live',
      phase: 3,
      zh: {
        t: '自定义课堂内容导入',
        d: '把讲义、大纲、词表导入进来，自动拆成卡片与课时；也能再导出成文件分享。',
        plan: ['PDF 与 Word 解析', '讲义结构识别与课时切分', '多人共享与版本合并'],
      },
      en: {
        t: 'Import Your Own Material',
        d: 'Bring notes, syllabi or vocabulary lists in and let the parser split them into cards and lessons — and export them again.',
        plan: [
          'PDF and Word parsing',
          'Outline detection and lesson splitting',
          'Sharing and version merging',
        ],
      },
    },
    {
      id: 'mooc',
      cat: 'model',
      icon: 'graduation',
      module: null,
      status: 'soon',
      phase: 3,
      zh: {
        t: 'MOOC',
        d: '聚合公开课资源，把课程知识点自动拆成复习卡片。',
        plan: ['公开课目录与进度同步', '字幕/讲义自动抽卡', '课程完结自动生成证书路径'],
      },
      en: {
        t: 'MOOC',
        d: 'Aggregates open courses and turns their key points into review cards.',
        plan: [
          'Course catalogue with progress sync',
          'Auto card extraction from subtitles',
          'Certificate path on completion',
        ],
      },
    },

    /* -------------------------- methods & skills ------------------------ */
    {
      id: 'pbl',
      cat: 'method',
      icon: 'bulb',
      module: 'pbl',
      status: 'live',
      phase: 2,
      zh: {
        t: '项目式学习',
        d: '以项目为主线，把要学的知识拆成可交付的里程碑。',
        plan: ['项目模板库', '里程碑 ↔ 卡片组自动关联', '项目复盘模板'],
      },
      en: {
        t: 'Project-Based Learning',
        d: 'Organises learning around a project with deliverable milestones.',
        plan: [
          'A project template library',
          'Milestones linked to decks',
          'Retrospective templates',
        ],
      },
    },
    {
      id: 'challenge',
      cat: 'method',
      icon: 'target',
      module: 'challenge',
      status: 'live',
      phase: 2,
      zh: {
        t: '基于挑战的学习',
        d: '每周一个挑战任务，用限时闯关检验真实掌握度。',
        plan: ['每周挑战自动出题', '限时闯关排行榜（本地）', '挑战徽章'],
      },
      en: {
        t: 'Challenge-Based Learning',
        d: 'One weekly challenge that tests real mastery under a timer.',
        plan: ['Auto-generated weekly challenges', 'Local timed leaderboards', 'Challenge badges'],
      },
    },
    {
      id: 'inquiry',
      cat: 'method',
      icon: 'compass',
      module: null,
      status: 'soon',
      phase: 3,
      zh: {
        t: '探究式学习',
        d: '从问题出发：提问 → 检索 → 验证 → 沉淀为卡片。',
        plan: ['问题链工作台', '检索来源的引用与核对', '结论一键成卡'],
      },
      en: {
        t: 'Inquiry-Based Learning',
        d: 'Starts from a question: ask, search, verify, distil into cards.',
        plan: [
          'A question-chain workbench',
          'Cited sources you can verify',
          'One-tap card from a conclusion',
        ],
      },
    },
    {
      id: 'contrast',
      hubParent: 'dictation',
      cat: 'method',
      icon: 'layers',
      module: 'contrast',
      status: 'live',
      phase: 3,
      zh: {
        t: '对比辨析',
        d: '两个相近的意思、两个词一起出现：哪个对哪个，比"这个词什么意思"更难。',
        plan: ['从错题自动生成易混词对', '同义替换与语境题', '易混本复习队列'],
      },
      en: {
        t: 'Contrast Drill',
        d: 'Two similar meanings and two words side by side: which is which? Harder than "what does this word mean".',
        plan: [
          'Auto-generated pairs from your mistakes',
          'Synonym and context questions',
          'A confusion book that drives reviews',
        ],
      },
    },
    {
      id: 'competency',
      cat: 'method',
      icon: 'chart',
      module: 'competency',
      status: 'live',
      phase: 2,
      zh: {
        t: '技能本位学习',
        d: '以技能图谱替代课时进度，掌握即晋级。',
        plan: ['技能图谱编辑器', '技能 ↔ 卡片组映射', '技能雷达图'],
      },
      en: {
        t: 'Competency-Based Learning',
        d: 'A skill graph replaces seat time; mastery is the only promotion rule.',
        plan: ['Skill graph editor', 'Skills mapped to decks', 'A competency radar'],
      },
    },
    {
      id: 'community',
      cat: 'method',
      icon: 'users',
      module: null,
      status: 'soon',
      phase: 3,
      zh: {
        t: '社群驱动学习',
        d: '小组共学、互相出题与打卡排行（需要云端账号体系）。',
        plan: ['共建卡片组', '好友对战（词语花园联机）', '小组打卡圈'],
      },
      en: {
        t: 'Community-Driven',
        d: 'Study groups, shared quizzes and streak circles (needs cloud accounts).',
        plan: ['Co-built decks', 'Word Garden versus mode', 'Group check-in circles'],
      },
    },
    {
      id: 'mentor',
      cat: 'method',
      icon: 'users',
      module: null,
      status: 'soon',
      phase: 3,
      zh: {
        t: '导师制 / 辅导',
        d: '把学习档案分享给导师或 AI 导师，获得针对性指导。',
        plan: ['可分享的学习档案（脱敏）', 'AI 导师的周复盘', '导师批注与建议流'],
      },
      en: {
        t: 'Mentorship',
        d: 'Share your study record with a mentor (human or AI) for tailored guidance.',
        plan: [
          'A shareable, privacy-safe study dossier',
          'AI mentor weekly retrospectives',
          'Mentor annotations',
        ],
      },
    },
    {
      id: 'fragmented',
      cat: 'method',
      icon: 'timer',
      module: 'micro',
      status: 'live',
      phase: 1,
      zh: {
        t: '碎片化学习',
        d: '与微学习同一引擎：任何一分钟的空闲都能推进一张卡。',
        plan: ['系统托盘的一分钟速刷', '跨设备接力'],
      },
      en: {
        t: 'Fragmented Learning',
        d: 'Same engine as micro learning: any spare minute moves a card forward.',
        plan: ['One-minute sprints from the system tray', 'Hand-off across devices'],
      },
    },
    {
      id: 'ondemand',
      cat: 'method',
      icon: 'bulb',
      module: 'companion',
      status: 'beta',
      phase: 1,
      zh: {
        t: '按需学习',
        d: '想到什么就问什么，学伴即时从你的卡片库里检索答案。',
        plan: ['自然语言检索（同义/拼写容错）', '答案附带出处卡片与复习按钮'],
      },
      en: {
        t: 'On-Demand Learning',
        d: 'Ask whatever crosses your mind; the companion searches your decks instantly.',
        plan: [
          'Natural-language search with fuzzy matching',
          'Answers link back to the source card',
        ],
      },
    },

    /* ----------------------- philosophy & ecosystem --------------------- */
    {
      id: 'lifelong',
      cat: 'eco',
      icon: 'map',
      module: null,
      status: 'soon',
      phase: 3,
      zh: {
        t: '终身成长型学习',
        d: '跨年度的成长档案，看到知识如何在岁月里复利。',
        plan: ['年度学习年报', '知识树的长期可视化', '旧卡片的重逢提醒'],
      },
      en: {
        t: 'Lifelong Growth',
        d: 'A multi-year growth archive — watch knowledge compound.',
        plan: [
          'An annual learning report',
          'A long-range knowledge tree',
          '"On this day" card reunions',
        ],
      },
    },
    {
      id: 'informal',
      cat: 'eco',
      icon: 'edit',
      module: null,
      status: 'soon',
      phase: 3,
      zh: {
        t: '非正式学习',
        d: '随手记下的笔记与心情，悄悄变成学习素材。',
        plan: ['日记关键词自动抽卡', '剪藏与截图入卡', '灵感收件箱'],
      },
      en: {
        t: 'Informal Learning',
        d: 'Casual notes and journal entries quietly become study material.',
        plan: [
          'Cards mined from journal keywords',
          'Clip and screenshot to card',
          'An inspiration inbox',
        ],
      },
    },
    {
      id: 'cloud-school',
      cat: 'eco',
      icon: 'globe',
      module: null,
      status: 'soon',
      phase: 3,
      zh: {
        t: '云端学校 / 未来学习中心',
        d: 'BAIStudy 的终局形态：一个人人可建校、可上学的学习生态。',
        plan: ['个人学习中心主页', '自建"学校"与课程目录', '开放卡组市场'],
      },
      en: {
        t: 'Cloud School / Future Learning Center',
        d: 'The endgame: an ecosystem where anyone can run a school.',
        plan: [
          'A personal learning-center home',
          'Self-run schools and course catalogues',
          'An open deck marketplace',
        ],
      },
    },
  ];

  function byId(id) {
    return entries.find((e) => e.id === id) || null;
  }

  function byModule(moduleId) {
    return entries.filter((e) => e.module === moduleId);
  }

  function stats() {
    return {
      live: entries.filter((e) => e.status === 'live').length,
      beta: entries.filter((e) => e.status === 'beta').length,
      soon: entries.filter((e) => e.status === 'soon').length,
      total: entries.length,
    };
  }

  /** Localized copy of one entry, resolved by current language. */
  function localize(entry, lang) {
    const l = lang || (window.I18N && window.I18N.lang) || 'en';
    return entry[l === 'zh' ? 'zh' : 'en'];
  }

  window.Catalog = { categories, entries, byId, byModule, stats, localize };
})();
