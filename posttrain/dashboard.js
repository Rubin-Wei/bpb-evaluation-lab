(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const search = byId('search');
  const category = byId('category');
  const availability = byId('availability');
  const scoreFormat = new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function sourceLink(source) {
    const link = element('a', '', source.label);
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function measuresOf(benchmark) {
    return benchmark.variants ?? [benchmark];
  }

  function hasScore(benchmark, modelId) {
    return measuresOf(benchmark).some(({ runs }) =>
      runs.some((run) => Number.isFinite(run[modelId])),
    );
  }

  function searchable(text) {
    return text.normalize('NFKC').toLowerCase().replaceAll('τ', 'tau');
  }

  function renderAlternatives(runs, models, sources, unit) {
    const details = element('details', 'alternatives');
    const items = element('ul');
    for (const run of runs) {
      const scores = models
        .filter(([modelId]) => Number.isFinite(run[modelId]))
        .map(([modelId, label]) => label + ' ' + scoreFormat.format(run[modelId]) + unit);
      const item = element('li');
      item.append(scores.join(' / ') + ' · ', sourceLink(sources[run.source]));
      if (run.protocol) item.append(' · ' + run.protocol);
      items.append(item);
    }
    details.append(element('summary', '', '查看其他公开评测'), items);
    return details;
  }

  function renderMeasure(measure, models, sources, showTitle) {
    const chart = element('div', 'measure');
    const unit = measure.unit ?? '';
    const primaryRuns = models.map(([modelId]) =>
      measure.runs.find((run) => Number.isFinite(run[modelId])),
    );
    if (showTitle) chart.append(element('h4', '', measure.name));
    if (primaryRuns.some(Boolean)) {
      const axis = element('div', 'axis');
      axis.setAttribute('aria-hidden', 'true');
      for (const tick of ['0', '50', '100']) axis.append(element('span', '', tick));
      chart.append(axis);
    }

    models.forEach(([modelId, label], index) => {
      const run = primaryRuns[index];
      const score = run?.[modelId];
      const row = element('div', 'series model-' + modelId);
      const heading = element('div', 'series-label');
      const track = element('div', run ? 'track' : 'track missing');
      track.setAttribute('aria-hidden', 'true');
      heading.append(
        element('span', '', label),
        run
          ? element('strong', 'score', scoreFormat.format(score) + unit)
          : element('span', 'score missing', '暂无核验分数'),
      );
      row.append(heading, track);
      if (run) {
        const fill = element('span', 'fill');
        fill.style.width = score + '%';
        track.append(fill);
        const caption = element('div', 'source-link');
        caption.append(sourceLink(sources[run.source]));
        if (run.protocol) caption.append(' · ' + run.protocol);
        row.append(caption);
      }
      chart.append(row);
    });

    if (primaryRuns.every(Boolean) && primaryRuns[0] !== primaryRuns[1]) {
      chart.append(element('p', 'protocol', '两款分数来自不同的评测记录。'));
    }
    if (measure.note) chart.append(element('p', 'protocol', measure.note));
    const alternatives = measure.runs.filter((run) =>
      models.some(([modelId], index) =>
        Number.isFinite(run[modelId]) && run !== primaryRuns[index],
      ),
    );
    if (alternatives.length) chart.append(renderAlternatives(alternatives, models, sources, unit));
    return chart;
  }

  function renderBenchmark(benchmark, models, sources) {
    const card = element('article', 'benchmark');
    card.append(element('h3', '', benchmark.name));
    for (const measure of measuresOf(benchmark)) {
      card.append(renderMeasure(measure, models, sources, Boolean(benchmark.variants)));
    }
    return card;
  }

  function init({ models, categories, sources, benchmarks }) {
    const modelEntries = Object.entries(models);
    const categoryEntries = Object.entries(categories);
    const total = benchmarks.length;
    const coverage = byId('coverage');
    const counts = [
      ['基准总数', total, ''],
      ...modelEntries.map(([modelId, label]) => [
        label,
        benchmarks.filter((benchmark) => hasScore(benchmark, modelId)).length + ' / ' + total,
        'model-' + modelId,
      ]),
    ];
    for (const [label, count, className] of counts) {
      const stat = element('div', className);
      stat.append(element('dt', '', label), element('dd', '', count));
      coverage.append(stat);
    }
    for (const [id, label] of categoryEntries) {
      const option = element('option', '', label);
      option.value = id;
      category.append(option);
    }

    function renderResults() {
      const term = searchable(search.value.trim());
      const visible = benchmarks.filter((benchmark) => {
        if (category.value && category.value !== benchmark.category) return false;
        if (term && ![benchmark, ...(benchmark.variants ?? [])].some(({ name }) =>
          searchable(name).includes(term),
        )) return false;
        const base = hasScore(benchmark, 'base');
        const post = hasScore(benchmark, 'post');
        switch (availability.value) {
          case 'both': return base && post;
          case 'base': return base;
          case 'post': return post;
          case 'missing': return !base && !post;
          default: return true;
        }
      });

      const fragment = document.createDocumentFragment();
      for (const [id, label] of categoryEntries) {
        const group = visible.filter((benchmark) => benchmark.category === id);
        if (!group.length) continue;
        const section = element('section', 'benchmark-group');
        const grid = element('div', 'grid');
        for (const benchmark of group) grid.append(renderBenchmark(benchmark, modelEntries, sources));
        section.append(element('h2', '', label), grid);
        fragment.append(section);
      }
      if (!visible.length) fragment.append(element('p', 'empty panel', '没有符合筛选条件的基准。'));
      byId('benchmarks').replaceChildren(fragment);
      byId('match-count').textContent = '显示 ' + visible.length + ' / ' + total + ' 项基准';
    }

    search.addEventListener('input', renderResults);
    category.addEventListener('change', renderResults);
    availability.addEventListener('change', renderResults);
    renderResults();
    byId('load-status').hidden = true;
    byId('content').hidden = false;
  }

  if (window.frameElement?.id === 'board') byId('back').setAttribute('href', '#');

  fetch('./posttrain/baselines.json', { credentials: 'omit' })
    .then((response) => {
      if (!response.ok) throw new Error('Could not load the post-training baselines');
      return response.json();
    })
    .then(init)
    .catch(() => {
      byId('load-status').textContent = '基准数据加载失败，请刷新后重试。';
    });
})();
