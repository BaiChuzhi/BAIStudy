/* global window, document */
import { progress, quests, ranks } from './progress.mjs';
import portals from './portals.json';

export function handbook({ host, tr, labels, stops, title, enter, warp, close, signal }) {
  const S = window.Store;
  const chapters = tr(
    ['今日委托', '学园图鉴', '知识档案', '快捷传送', '个人档案', '随身笔记'],
    ['Daily quests', 'Island guide', 'Study record', 'Fast travel', 'Profile', 'Notebook'],
  );
  const ids = Object.keys(portals),
    label = (id) => labels[stops.indexOf(id)];
  const d = document.createElement('dialog');
  d.className = 'academy-tome';
  d.setAttribute('aria-label', tr('学园之书', 'Academy journal'));
  host.append(d);
  const el = (parent, tag, text, cls) => {
    const x = document.createElement(tag);
    if (text != null) x.textContent = text;
    if (cls) x.className = cls;
    parent.append(x);
    return x;
  };
  const btn = (parent, text, fn) => {
    const x = el(parent, 'button', text);
    x.type = 'button';
    x.onclick = fn;
    return x;
  };
  const spine = el(d, 'div', null, 'tome-index');
  el(spine, 'div', 'BAI  /  ACADEMY', 'tome-kicker');
  el(spine, 'h2', tr('学园之书', 'Academy journal'));
  const tabs = chapters.map((c, i) => {
    const b = btn(spine, `${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}  ·  ${c}`, () => show(i));
    b.dataset.chapter = i + 1;
    return b;
  });
  const sheet = el(d, 'section', null, 'tome-sheet');
  const top = el(sheet, 'div', null, 'tome-top');
  const heading = el(top, 'h2');
  const exit = btn(top, tr('合书 · Esc', 'Close · Esc'), close);
  exit.dataset.tomeClose = '';
  const body = el(sheet, 'div', null, 'tome-body');
  const foot = el(sheet, 'div', null, 'tome-foot');
  const prev = btn(foot, tr('← 上一章', '← Previous'), () => show(page - 1)),
    num = el(foot, 'span'),
    next = btn(foot, tr('下一章 →', 'Next →'), () => show(page + 1));
  let page = 0,
    revision = 0,
    dirty = false,
    notice;
  function save(force = false) {
    if (S.writeBlocked) return;
    host.dataset.homeChanged = 'true';
    const rev = ++revision;
    dirty = true;
    if (notice) notice.textContent = tr('保存中…', 'Saving…');
    Promise.resolve(S.save(force))
      .catch(() => false)
      .then((ok) => {
        if (rev !== revision) return;
        dirty = !ok;
        if (notice)
          notice.textContent = ok
            ? tr('已保存', 'Saved')
            : tr('未写入磁盘，请重试', 'Save failed. Retry.');
      });
  }
  const flush = () => {
    if (dirty) save(true);
  };
  function row(a, b) {
    const r = el(body, 'div', null, 'tome-line');
    el(r, 'span', a);
    el(r, 'b', b);
    return r;
  }
  const home = window.Luma.get('home').daily;
  function route(parent, id, text = title(id), params) {
    const b = btn(parent, text, () => {
      close();
      enter(id, params, page + 1);
    });
    b.dataset.tomeRoute = id;
    b.disabled = !window.Luma.get(id);
    return b;
  }
  function notes(day) {
    const blocked = S.writeBlocked;
    const caption = el(body, 'label', day + ' · ' + tr('与首页共享', 'Shared with Home'));
    const note = el(caption, 'textarea');
    note.dataset.tomeNote = '';
    note.maxLength = 600;
    note.value = S.data.notes[day] || '';
    note.readOnly = blocked;
    note.placeholder = tr('记下今天的收获或疑问…', 'What did you learn today?');
    note.oninput = () => {
      if (blocked) return;
      home.note(day, note.value);
      save();
    };
    const bar = el(body, 'div', null, 'tome-line');
    notice = el(
      bar,
      'span',
      blocked ? tr('存档受保护，只读', 'Protected save · read only') : tr('自动保存', 'Autosave'),
    );
    notice.setAttribute('role', 'status');
    btn(bar, tr('保存', 'Save'), () => save(true)).disabled = blocked;
    el(body, 'h3', tr('待办事项', 'To-do list'));
    const form = el(body, 'form');
    const task = el(form, 'input');
    task.placeholder = tr('添加待办…', 'New task…');
    task.maxLength = 60;
    task.disabled = blocked;
    task.setAttribute('aria-label', task.placeholder);
    el(form, 'button', tr('添加', 'Add')).disabled = blocked;
    const list = el(body, 'div');
    function refresh() {
      list.replaceChildren();
      for (const g of S.data.goals) {
        if (!g) continue;
        const line = el(list, 'label', null, 'tome-goal'),
          check = el(line, 'input');
        check.type = 'checkbox';
        check.checked = !!g.done;
        check.disabled = blocked;
        el(line, 'span', home.goalText(g));
        check.onchange = () => {
          if (blocked) return;
          home.check(g, check.checked);
          save(true);
        };
      }
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      if (blocked || !task.value.trim()) return;
      home.add(task.value);
      task.value = '';
      refresh();
      save(true);
      task.focus();
    };
    refresh();
    route(body, 'home', tr('在首页继续编辑 →', 'Continue on Home →'));
  }
  function show(i) {
    if (i < 0 || i >= 6) return;
    flush();
    notice = null;
    page = i;
    d.dataset.page = i + 1;
    heading.textContent = chapters[i];
    num.textContent = `0${i + 1}  /  06`;
    prev.disabled = !i;
    next.disabled = i === 5;
    tabs.forEach((t, j) => t.setAttribute('aria-current', String(i === j)));
    if (d.open) tabs[i].focus();
    body.replaceChildren();
    body.scrollTop = 0;
    const day = S.dayKey(),
      p = progress(S.data, day),
      week = S.weekStats(),
      levels = ranks(p.islands);
    if (i === 0) {
      const plan = home.plan(),
        weekly = home.weeklyProgress();
      const tasks = quests(p, week, weekly.target);
      tasks[2].done = weekly.done;
      const quick = el(body, 'div', null, 'tome-routes');
      const pending = S.data.goals.filter((g) => g && !g.done);
      route(quick, 'home', tr('今日首页', 'Home'));
      route(
        quick,
        'study',
        plan.due
          ? tr(`复习到期 ${plan.due} 张`, `Review ${plan.due} due`)
          : tr('浏览卡组', 'Study decks'),
        home.review(plan.dueByDeck),
      );
      if (plan.newCardIds.length)
        route(
          quick,
          'micro',
          tr(`新学 ${plan.newCardIds.length} 张`, `Learn ${plan.newCardIds.length}`),
          home.micro(plan.newCardIds),
        );
      route(quick, 'focus', tr('开始专注', 'Start focus'), { start: true });
      btn(
        body,
        tr(`首页待办 · ${pending.length} 项未完成 →`, `${pending.length} open tasks →`),
        () => show(5),
      ).className = 'tome-todo';
      el(body, 'p', day + ' · ' + tr(`累计开花 ${p.flowers} 朵`, `${p.flowers} blooms`));
      el(
        body,
        'p',
        tr(
          '每日两项委托各奖励 10 学园币。按 P 打开小屋装修兑换家具。',
          'Each daily quest earns 10 coins. Close the book and press P for furnishings.',
        ),
      );
      tasks.forEach((q, j) => {
        const r = row(
          tr(
            ['今日复习 · 次', '今日专注 · 分钟', '近七天专注 · 分钟'],
            ['Reviews today', 'Focus today · min', '7-day focus · min'],
          )[j],
          `${q.done} / ${q.goal}`,
        );
        if (q.complete) el(r, 'span', tr('已达成', 'Done'));
        else
          route(
            r,
            q.route,
            tr('前往 →', 'Go →'),
            j === 0 ? home.review(plan.dueByDeck) : undefined,
          );
      });
      if (plan.dueByDeck.length) {
        el(body, 'h3', tr('按卡组复习', 'Review by deck'));
        for (const group of plan.dueByDeck) {
          const r = row(
            S.deckTitle(group.deck),
            window.t('study.due', { n: group.cardIds.length }),
          );
          route(r, 'study', tr('复习', 'Review'), home.review([group]));
        }
      }
    }
    if (i === 1) {
      el(
        body,
        'p',
        tr('晶灯 → 彩旗 → 门廊 → 金檐 → 星冠', 'Lights → Banners → Arch → Eaves → Crown'),
      );
      Object.entries(levels).forEach(([id, l], j) => {
        row(
          label(id) + ' · Lv.' + l.level,
          tr(
            ['课时', '复习', '分钟', '勋章', '对局', '通关'],
            ['Lessons', 'Reviews', 'Min', 'Medals', 'Games', 'Levels'],
          )[j] +
            ' ' +
            p.islands[id] +
            ' / ' +
            (l.next ?? 'MAX'),
        );
      });
    }
    if (i === 2) {
      row(tr('知识树', 'Knowledge tree') + ' · Lv.' + p.level, `${p.score} / ${p.next ?? 'MAX'}`);
      row(tr('累计复习', 'Total reviews'), p.islands.garden);
      row(tr('累计专注 · 分钟', 'Total focus · min'), p.islands.court);
      el(body, 'h3', tr('近七天 · 复习 / 专注分钟', 'Last 7 days · reviews / min'));
      week.forEach((w) => row(w.key, `${w.reviewed} / ${w.focusMin}`));
      route(body, 'stats');
    }
    if (i === 3) {
      el(
        body,
        'p',
        tr('选择落脚点，或直接打开学习模块。', 'Travel to an entrance or open a module.'),
      );
      const others = window.Luma.list({ surface: 'nav' }).filter(
        (m) => !ids.some((id) => portals[id].routes.includes(m.id)) && m.status === 'live',
      );
      for (const id of ids) {
        const group = el(body, 'div', null, 'tome-routes');
        const b = btn(group, label(id) + ' ↗', () => {
          close();
          warp(id);
        });
        b.dataset.warp = id;
        for (const dest of portals[id].routes) route(group, dest);
      }
      if (others.length) {
        el(body, 'h3', tr('经典大厅 · 其他模块', 'Other modules'));
        const more = el(body, 'div', null, 'tome-routes');
        for (const m of others) route(more, m.id);
      }
    }
    if (i === 4) {
      row(tr('学员', 'Student'), S.data.profile.name || '—');
      const formal = host.dataset.outfit === 'suit';
      const outfit = row(
        tr('当前服装', 'Outfit'),
        formal ? tr('学院正装', 'Suit') : tr('学院常服', 'Casual'),
      );
      btn(outfit, tr('换装', 'Change'), () => {
        host.querySelector('[data-outfit]').click();
        show(4);
      }).dataset.tomeSuit = '';
      const medals = window.Medals.LIST;
      el(body, 'h3', tr('勋章与成就', 'Medals'));
      for (const m of medals)
        row(
          window.t('medal.' + m.id + '.name'),
          window.Medals.earned(m.id) ? tr('已获得', 'Earned') : tr('未获得', 'Locked'),
        );
      route(body, 'profile');
    }
    if (i === 5) notes(day);
    if (d.open && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      body.animate(
        [
          { opacity: 0.3, transform: 'perspective(800px) rotateY(-12deg)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 240 },
      );
  }
  d.addEventListener('keydown', (e) => e.stopPropagation());
  d.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  signal.addEventListener(
    'abort',
    () => {
      flush();
      d.close();
      d.remove();
    },
    { once: true },
  );
  return {
    open() {
      const index = Number(host.dataset.resumeChapter || 1) - 1;
      delete host.dataset.resumeChapter;
      show(tabs[index] ? index : 0);
      d.showModal();
      tabs[page].focus();
    },
    hide() {
      if (d.open) {
        flush();
        d.close();
      }
    },
    key(e) {
      if (!d.open) return false;
      if (e.isComposing || e.target.matches?.('input,textarea')) {
        if (e.key === 'Escape' && !e.isComposing) {
          e.preventDefault();
          close();
        }
        return true;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        show(page + (e.key === 'ArrowLeft' ? -1 : 1));
        return true;
      }
      return !['Escape', 'KeyB'].includes(e.code) && e.key !== 'Escape';
    },
  };
}
