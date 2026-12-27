'use strict';
const words = {
  en: {
    heading: 'Build campaign links', hint: 'One campaign, many destinations. Paste one web address per line.',
    offline: 'Runs locally', demo: 'Load example', clear: 'Clear', targets: 'Destinations',
    safe: 'Public HTTP(S) links only. Leave out signed URLs and personal data.',
    tags: 'Tracking tags', labels: ['Source', 'Medium', 'Campaign', 'Content', 'Term'],
    overwrite: 'Replace conflicting tags on all links', optional: 'optional',
    output: 'Preview', copyAll: 'Copy all', copied: 'Copied', copy: 'Copy link',
    footer: 'Only ready links are copied or exported. Blank optional fields keep existing tags.',
    ready: 'ready', skipped: 'skipped', updated: 'Replaced', line: 'Line',
    required: 'Fill in source, medium and campaign to see your links.',
    overflow: 'Split your list into groups of up to 500 links.',
    longTag: 'Keep each tag within 120 characters.',
    long: 'URL exceeds 8,192 characters.', privateUrl: 'Possible credentials or signature. Use a public link.',
    invalid: 'Check the address. Include https:// and encode spaces as %20.',
    duplicate: 'Same result as line', conflict: 'Existing tags would change',
    empty: 'Add your first destination or load an example.',
    manual: 'Clipboard unavailable. Copy the selected text below.',
    confirm: 'Replace your current entries?', reset: 'Clear all entries?'
  },
  ru: {
    heading: 'Ссылки для кампании', hint: 'Одна кампания, разные страницы. Вставьте каждый адрес с новой строки.',
    offline: 'Всё локально', demo: 'Открыть пример', clear: 'Очистить', targets: 'Адреса страниц',
    safe: 'Только публичные HTTP(S) ссылки без подписи и личных данных.',
    tags: 'UTM-метки', labels: ['Источник', 'Канал', 'Кампания', 'Объявление', 'Ключевое слово'],
    overwrite: 'Заменить конфликтующие метки во всех ссылках', optional: 'необязательно',
    output: 'Результат', copyAll: 'Копировать все', copied: 'Скопировано', copy: 'Скопировать ссылку',
    footer: 'В копию и CSV попадут только готовые ссылки. Пустые поля сохранят прежние метки.',
    ready: 'готово', skipped: 'пропущено', updated: 'Заменено', line: 'Строка',
    required: 'Укажите источник, канал и кампанию, чтобы увидеть ссылки.',
    overflow: 'Разделите список на части до 500 ссылок.',
    longTag: 'Сократите каждую метку до 120 символов.',
    long: 'В адресе больше 8 192 символов.', privateUrl: 'Возможен пароль или подпись. Вставьте публичную ссылку.',
    invalid: 'Проверьте адрес. Добавьте https:// и замените пробелы на %20.',
    duplicate: 'Результат совпадает со строкой', conflict: 'Изменятся текущие метки',
    empty: 'Вставьте адрес первой страницы или откройте пример.',
    manual: 'Буфер обмена недоступен. Скопируйте выделенный текст.',
    confirm: 'Заменить текущие данные примером?', reset: 'Очистить все поля?'
  }
};

const $ = id => document.getElementById(id);
function el(type, text, cls) {
  const node = document.createElement(type);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
let lang, t, ready = [], timer;
const placeholders = ['newsletter', 'email', 'spring_launch', 'hero', ''];
Studio.fields.forEach((k, i) => {
  const label = el('label', '');
  const input = el('input', '');
  input.placeholder = placeholders[i];
  input.id = k;
  input.spellcheck = false;
  input.autocomplete = 'off';
  input.required = i < 3;
  label.append(el('span', ''), el('small', ''), input);
  $('tags').append(label);
});
function localize(code) {
  lang = document.documentElement.lang = code;
  t = words[code];
  document.querySelectorAll('[data-t]').forEach(n => n.textContent = t[n.dataset.t]);
  for (const key of Object.keys(words)) $(key).setAttribute('aria-pressed', String(lang === key));
  Studio.fields.forEach((k, i) => {
    const label = $(k).parentNode;
    label.querySelector('span').textContent = t.labels[i];
    label.querySelector('small').textContent = i > 2 ? t.optional : 'utm_' + k;
    $(k).placeholder = i > 2 ? 'utm_' + k : placeholders[i];
  });
  render();
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    $('message').textContent = t.copied;
    clearTimeout(timer);
    timer = setTimeout(() => $('message').textContent = '', 1800);
  } catch {
    $('fallback').hidden = false;
    $('manual').value = text;
    $('manual').focus();
    $('manual').select();
  }
}

function render() {
  $('fallback').hidden = true;
  $('manual').value = '';
  const input = $('urls').value;
  const values = Object.fromEntries(Studio.fields.map(k => [k, $(k).value]));
  const { rows, error } = Studio.build(input, values, $('overwrite').checked);
  ready = rows.filter(r => r.final);
  $('count').textContent = input.split(/\n/).filter(x => x.trim()).length + ' / ' + Studio.limit;
  $('all').disabled = $('csv').disabled = !ready.length;
  const stats = $('stats'), out = $('results');
  stats.replaceChildren();
  out.replaceChildren();
  if (!rows.length) {
    out.append(el('p', t[error || 'empty'], error ? 'warn' : 'empty'));
    return;
  }
  stats.append(el('span', ready.length + ' ' + t.ready, 'good'));
  if (rows.length !== ready.length)
    stats.append(el('span', (rows.length - ready.length) + ' ' + t.skipped, 'bad'));
  for (const row of rows) {
    const line = el('div', '', 'row');
    const index = el('span', String(row.n).padStart(2, '0'), 'idx');
    index.setAttribute('aria-label', t.line + ' ' + row.n);
    const body = el('div', '');
    line.append(index, body);
    if (row.final) {
      const link = el('code', '');
      const start = row.final.indexOf('?');
      link.append(el('strong', row.final.slice(0, start)), row.final.slice(start));
      const button = el('button', '', 'single');
      button.append($('all').querySelector('svg').cloneNode(true));
      button.setAttribute('aria-label', t.copy + ' ' + row.n);
      button.title = t.copy;
      button.onclick = () => copy(row.final);
      line.append(button);
      body.append(link);
      if (row.changed.length) body.append(el('small', t.updated + ' · ' + row.changed.join(', '), 'warn'));
    } else {
      const details = row.changed ? ' · ' + row.changed.join(', ') : row.first ? ' ' + row.first : '';
      body.append(el('span', t[row.error] + details, 'warn'));
    }
    out.append(line);
  }
}
$('all').onclick = () => copy(ready.map(r => r.final).join('\n'));
$('csv').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([Studio.csv(ready)], {type:'text/csv;charset=utf-8'}));
  link.download = 'campaign-links.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
};
function fill(demo) {
  if (['urls', ...Studio.fields].some(k => $(k).value) && !confirm(demo ? t.confirm : t.reset)) return;
  $('urls').value = demo ? ['https://example.com/collection','https://example.com/shop?size=M#blue','https://example.com/shop?utm_source=social','https://example.com/collection','https://example.com/lookbook'].join('\n') : '';
  Studio.fields.forEach((k, i) => $(k).value = demo ? placeholders[i] : '');
  $('overwrite').checked = false;
  render();
}
$('demo').onclick = () => fill(true);
$('clear').onclick = () => fill(false);
$('ru').onclick = () => localize('ru');
$('en').onclick = () => localize('en');
document.querySelector('.grid').addEventListener('input', render);
localize(navigator.language.startsWith('ru') ? 'ru' : 'en');
