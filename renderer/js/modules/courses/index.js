'use strict';

/**
 * Courses — a small built-in library of CS fundamentals.
 *
 * The text itself is data, not UI: it lives in `renderer/js/content/courses/*.js`
 * (one file per course, see docs/courses-content-schema.md) and is registered on
 * `window.CourseData`. This module owns presentation only — the library grid and
 * the chapter reader.
 *
 * Two views, no router: `state.courseId === null` means the grid, otherwise the
 * reader. State is module-level so a detour to another tab comes back to the
 * chapter you were reading.
 *
 * Reading comfort is the whole point of this screen, so the reader is deliberately
 * not built from the app's `.card` primitives: 17.5px body copy, 1.85 leading,
 * a sticky table of contents, and three inline emphasis levels (bold, accent
 * underline, inline code) that survive the dark theme.
 */
(function () {
  const t = (key, vars) => window.t(key, vars);
  const esc = window.Luma.esc;
  const icon = window.UI.icon;

  const state = {
    // what the reader is showing right now
    courseId: null,
    chapterId: null,
    // where the reader left off — survives `back`, so the grid can offer
    // "continue" even after you have returned to the library
    last: null,
    el: null,
    seen: new Set(),
  };

  /* ------------------------------------------------------------------ data */

  /**
   * Courses ordered for the language the UI is showing.
   *
   * A course may be packaged for one language (`lang: 'en'`, absent = Chinese).
   * Editions in the current language come first — that is the shelf the user
   * asked for — but an edition that only exists in the other language is still
   * listed, with a language badge, rather than disappearing from the library.
   */
  function allCourses() {
    const bag = window.CourseData;
    return bag && Array.isArray(bag.courses) ? bag.courses : [];
  }

  function uiLang() {
    return (window.I18N && window.I18N.lang) || 'zh';
  }

  function courses() {
    const lang = uiLang();
    const all = allCourses();
    const here = all.filter((c) => (c.lang || 'zh') === lang);
    const elsewhere = all.filter((c) => (c.lang || 'zh') !== lang);
    return here.concat(elsewhere);
  }

  function byId(id) {
    return allCourses().find((c) => c.id === id) || null;
  }

  function chapterOf(course, id) {
    if (!course) return null;
    return course.chapters.find((ch) => ch.id === id) || null;
  }

  function totals() {
    const list = courses();
    return list.reduce(
      (acc, c) => ({
        courses: acc.courses + 1,
        chapters: acc.chapters + c.chapters.length,
        hours: acc.hours + (c.hours || 0),
        codes:
          acc.codes +
          c.chapters.reduce((n, ch) => n + ch.blocks.filter((b) => b.t === 'code').length, 0),
      }),
      { courses: 0, chapters: 0, hours: 0, codes: 0 },
    );
  }

  /* -------------------------------------------------------- inline markup */

  /**
   * The content dialect has exactly three inline markers (`**bold**`, `==mark==`,
   * `` `code` ``) — see docs/courses-content-schema.md. Code spans are pulled out
   * first so a `**` inside one can never be mistaken for emphasis.
   */
  function inline(text) {
    const spans = [];
    let out = esc(text).replace(/`([^`]+)`/g, (_m, code) => {
      spans.push(code);
      // private-use sentinels: invisible, and never present in course text
      return '\uE000' + (spans.length - 1) + '\uE001';
    });
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong class="co-strong">$1</strong>');
    out = out.replace(/==([^=]+)==/g, '<mark class="co-mark">$1</mark>');
    return out.replace(/\uE000(\d+)\uE001/g, (_m, i) => `<code class="co-k">${spans[i]}</code>`);
  }

  /* ---------------------------------------------------- code highlighting */

  const KEYWORDS = {
    js: 'const let var function return if else for while do of in new class extends await async try catch throw typeof instanceof null true false undefined this import export default break continue switch case delete void yield static super',
    python:
      'def return if elif else for while in not and or is None True False class import from as try except finally raise with lambda yield global nonlocal assert pass break continue del async await',
    c: 'int char float double long short unsigned signed void struct union enum typedef static const if else for while do switch case break continue return goto sizeof extern inline register volatile NULL uint8_t uint32_t',
    sql: 'select from where join left right inner group by order having limit insert into values update set delete create table primary key references not null default',
  };

  const LANG_LABEL = { js: 'JavaScript', python: 'Python', c: 'C', sql: 'SQL', text: 'Text' };

  /**
   * A deliberately small tokenizer: comments / strings / numbers / keywords.
   * No third-party highlighter — the app ships without a bundler and offline.
   */
  function highlight(code, lang) {
    const words = new Set((KEYWORDS[lang] || '').split(' ').filter(Boolean));
    const comment = lang === 'python' ? '#[^\\n]*' : lang === 'sql' ? '--[^\\n]*' : '\\/\\/[^\\n]*';
    const block = lang === 'js' || lang === 'c' ? '\\/\\*[\\s\\S]*?\\*\\/' : null;
    const pattern = [
      block,
      comment,
      "'(?:\\\\.|[^'\\\\])*'",
      '"(?:\\\\.|[^"\\\\])*"',
      '`(?:\\\\.|[^`\\\\])*`',
      '\\b\\d+(?:\\.\\d+)?\\b',
      '[A-Za-z_$][\\w$]*',
    ]
      .filter(Boolean)
      .join('|');

    const re = new RegExp(pattern, 'g');
    let out = '';
    let last = 0;
    let m = re.exec(code);

    while (m) {
      const tok = m[0];
      out += esc(code.slice(last, m.index));
      let cls = '';
      if (/^(\/\/|#|--|\/\*)/.test(tok)) cls = 'c';
      else if (/^['"`]/.test(tok)) cls = 's';
      else if (/^\d/.test(tok)) cls = 'n';
      else if (words.has(tok)) cls = 'k';
      out += cls ? `<span class="co-tk co-tk-${cls}">${esc(tok)}</span>` : esc(tok);
      last = m.index + tok.length;
      m = re.exec(code);
    }

    return out + esc(code.slice(last));
  }

  /* -------------------------------------------------------------- blocks */

  function blockHtml(block, accent) {
    switch (block.t) {
      case 'h':
        return `<h3 class="co-h">${inline(block.text)}</h3>`;

      case 'code': {
        const lang = block.lang || 'text';
        return `
          <figure class="co-code" data-accent="${esc(accent)}">
            <figcaption class="co-code__bar">
              <span class="co-code__lang">${esc(LANG_LABEL[lang] || lang)}</span>
              ${block.title ? `<span class="co-code__title">${esc(block.title)}</span>` : ''}
              <button class="co-copy" data-act="copy" type="button">${t('courses.copy')}</button>
            </figcaption>
            <pre class="co-pre"><code>${highlight(block.code, lang)}</code></pre>
          </figure>`;
      }

      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul';
        const items = (block.items || []).map((it) => `<li>${inline(it)}</li>`).join('');
        return `<${tag} class="co-list${block.ordered ? ' co-list--ol' : ''}">${items}</${tag}>`;
      }

      case 'note': {
        const tone = block.tone || 'key';
        const mark = tone === 'warn' ? '!' : tone === 'tip' ? 'i' : '·';
        return `
          <aside class="co-note co-note--${esc(tone)}">
            <span class="co-note__mark" aria-hidden="true">${mark}</span>
            <div>
              ${block.title ? `<div class="co-note__title">${inline(block.title)}</div>` : ''}
              <p>${inline(block.text)}</p>
            </div>
          </aside>`;
      }

      case 'table': {
        const head = (block.head || []).map((h) => `<th>${inline(h)}</th>`).join('');
        const rows = (block.rows || [])
          .map((r) => `<tr>${r.map((cell) => `<td>${inline(cell)}</td>`).join('')}</tr>`)
          .join('');
        return `<div class="co-table"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
      }

      default:
        return `<p>${inline(block.text || '')}</p>`;
    }
  }

  /* --------------------------------------------------------------- views */

  function gridHtml() {
    const n = totals();
    const list = courses();
    const resume = state.last ? byId(state.last.courseId) : null;
    const resumeCh = resume ? chapterOf(resume, state.last.chapterId) : null;

    const cards = list
      .map((c) => {
        const codes = c.chapters.reduce(
          (sum, ch) => sum + ch.blocks.filter((b) => b.t === 'code').length,
          0,
        );
        return `
          <button class="co-card" type="button" data-course="${esc(c.id)}" data-accent="${esc(c.accent || 'indigo')}">
            <span class="co-card__glyph">${icon(c.icon || 'book', 22)}</span>
            <span class="co-card__level">${esc(c.level || '')}</span>
            ${
              (c.lang || 'zh') !== uiLang()
                ? `<span class="co-card__lang">${esc(c.lang === 'en' ? 'EN' : '中文')}</span>`
                : ''
            }
            <span class="co-card__title">${esc(c.title)}</span>
            <span class="co-card__sub">${esc(c.subtitle || '')}</span>
            <span class="co-card__tag">${esc(c.tagline || '')}</span>
            <span class="co-card__meta">
              <span>${t('courses.chapters', { n: c.chapters.length })}</span>
              <span>${t('courses.hours', { n: c.hours || 0 })}</span>
              <span>${t('courses.codes', { n: codes })}</span>
            </span>
          </button>`;
      })
      .join('');

    return `
      <div class="page-head">
        <div>
          <h1>${t('courses.title')}</h1>
          <div class="sub">${t('courses.subtitle', {
            courses: n.courses,
            chapters: n.chapters,
            hours: n.hours,
          })}</div>
        </div>
        ${
          resumeCh
            ? `<button class="chip co-resume" type="button" data-act="resume" data-course="${esc(resume.id)}" data-ch="${esc(resumeCh.id)}">
                 ${icon('book', 15)} ${t('courses.resume', { course: esc(resume.title), chapter: esc(resumeCh.title) })}
               </button>`
            : ''
        }
      </div>
      <div class="co-grid">${cards}</div>
    `;
  }

  function readerHtml(course, chapter) {
    const index = course.chapters.indexOf(chapter);
    const total = course.chapters.length;
    const prev = index > 0 ? course.chapters[index - 1] : null;
    const next = index < total - 1 ? course.chapters[index + 1] : null;
    const accent = course.accent || 'indigo';

    const toc = course.chapters
      .map((ch, i) => {
        const active = ch.id === chapter.id;
        const seen = state.seen.has(course.id + '/' + ch.id);
        return `
          <li>
            <button class="co-toc__item${active ? ' is-active' : ''}${seen ? ' is-seen' : ''}"
                    type="button" data-ch="${esc(ch.id)}">
              <span class="co-toc__num">${String(i + 1).padStart(2, '0')}</span>
              <span class="co-toc__label">${esc(ch.title)}</span>
            </button>
          </li>`;
      })
      .join('');

    const body = chapter.blocks.map((b) => blockHtml(b, accent)).join('');
    const takeaways = (chapter.takeaways || []).map((item) => `<li>${inline(item)}</li>`).join('');

    return `
      <div class="co-shell" data-accent="${esc(accent)}">
        <aside class="co-toc">
          <button class="co-back" type="button" data-act="back">
            ${icon('arrowLeft', 15)} ${t('courses.back')}
          </button>
          <div class="co-toc__head">
            <span class="co-toc__course">${esc(course.title)}</span>
            <span class="co-toc__count">${t('courses.chapterCount', { n: total })}</span>
          </div>
          <ol class="co-toc__list">${toc}</ol>
        </aside>

        <article class="co-article">
          <header class="co-article__head">
            <div class="co-kicker">${t('courses.chapterOf', { n: index + 1, total })}</div>
            <h2 class="co-article__title">${esc(chapter.title)}</h2>
            ${chapter.lead ? `<p class="co-lead">${inline(chapter.lead)}</p>` : ''}
          </header>

          <div class="co-body">${body}</div>

          ${
            takeaways
              ? `<aside class="co-takeaways">
                   <div class="co-takeaways__title">${t('courses.takeaways')}</div>
                   <ul>${takeaways}</ul>
                 </aside>`
              : ''
          }

          <nav class="co-pager">
            ${
              prev
                ? `<button class="co-pager__btn" type="button" data-ch="${esc(prev.id)}">
                     <span class="co-pager__dir">${t('courses.prev')}</span>
                     <span class="co-pager__title">${esc(prev.title)}</span>
                   </button>`
                : '<span></span>'
            }
            ${
              next
                ? `<button class="co-pager__btn co-pager__btn--next" type="button" data-ch="${esc(next.id)}">
                     <span class="co-pager__dir">${t('courses.next')}</span>
                     <span class="co-pager__title">${esc(next.title)}</span>
                   </button>`
                : `<button class="co-pager__btn co-pager__btn--next" type="button" data-act="back">
                     <span class="co-pager__dir">${t('courses.next')}</span>
                     <span class="co-pager__title">${t('courses.allCourses')}</span>
                   </button>`
            }
          </nav>
        </article>
      </div>`;
  }

  function render() {
    const el = state.el;
    if (!el) return;

    const course = byId(state.courseId);
    const chapter = chapterOf(course, state.chapterId);

    if (!course || !chapter) {
      state.courseId = null;
      state.chapterId = null;
      el.innerHTML = gridHtml();
      return;
    }

    state.seen.add(course.id + '/' + chapter.id);
    el.innerHTML = readerHtml(course, chapter);
  }

  function open(courseId, chapterId) {
    const course = byId(courseId);
    if (!course || !course.chapters.length) return;
    state.courseId = course.id;
    state.chapterId = chapterOf(course, chapterId) ? chapterId : course.chapters[0].id;
    state.last = { courseId: state.courseId, chapterId: state.chapterId };
    render();
    scrollToTop();
  }

  function jump(chapterId) {
    state.chapterId = chapterId;
    state.last = { courseId: state.courseId, chapterId };
    render();
    scrollToTop();
  }

  function scrollToTop() {
    const main = document.getElementById('main');
    if (main) main.scrollTop = 0;
  }

  /* ------------------------------------------------------------- events */

  /**
   * `navigator.clipboard` rejects when the window is not focused (which is the
   * normal state right after Alt-Tabbing back), so the execCommand path is not
   * a legacy nicety here — it is the one that usually runs.
   */
  function copyText(text) {
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (err) {
        ok = false;
      }
      document.body.removeChild(ta);
      return ok;
    };

    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      return Promise.resolve(fallback());
    }
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallback());
  }

  function onClick(e) {
    const copy = e.target.closest('[data-act="copy"]');
    if (copy) {
      const code = copy.closest('.co-code').querySelector('code');
      const text = code ? code.textContent : '';
      if (!text) return;
      copyText(text).then((ok) => {
        window.UI.toast(ok ? t('courses.copied') : t('courses.copyFailed'), ok ? '' : 'warn');
      });
      return;
    }

    const card = e.target.closest('[data-course]');
    if (card && !card.dataset.act) {
      open(card.dataset.course, null);
      return;
    }

    const ch = e.target.closest('[data-ch]');
    if (ch && !ch.dataset.act) {
      jump(ch.dataset.ch);
      return;
    }

    const act = e.target.closest('[data-act]');
    if (!act) return;
    if (act.dataset.act === 'back') {
      state.courseId = null;
      state.chapterId = null;
      render();
      scrollToTop();
    } else if (act.dataset.act === 'resume') {
      open(act.dataset.course, act.dataset.ch);
    }
  }

  /* -------------------------------------------------------------- module */

  window.Luma.define({
    id: 'courses',
    group: 'learn',
    surface: 'nav',
    icon: 'graduation',
    order: 15,
    status: 'live',
    phase: 1,
    homeCard: true,
    capabilities: [],
    mount(el) {
      state.el = el;
      render();
      el.addEventListener('click', onClick);
    },
    unmount() {
      if (state.el) state.el.removeEventListener('click', onClick);
      state.el = null;
    },
  });
})();
