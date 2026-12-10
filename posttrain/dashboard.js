(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const search = byId('search');
  const category = byId('category');
  const availability = byId('availability');
  const fileInput = byId('checkpoint-file');
  const colors = ['#2859d6', '#b64a2c', '#7351be', '#a33362', '#567922', '#8d631b', '#267394'];
  const scoreFormat = new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 4,
  });
  const stepFormat = new Intl.NumberFormat('zh-CN');
  const compactStep = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function sourceLink(source) {
    if (!source?.url) return element('span', '', source?.label ?? '');
    const link = element('a', '', source.label);
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function measuresOf(benchmark) {
    return benchmark.variants ?? [benchmark];
  }

  function searchable(text) {
    return text.normalize('NFKC').toLowerCase().replaceAll('τ', 'tau');
  }

  function hasScore(benchmark, modelId) {
    return measuresOf(benchmark).some(({ runs }) =>
      runs.some((run) => Number.isFinite(run[modelId])),
    );
  }

  function parseCheckpoints(rows, benchmarks) {
    if (!Array.isArray(rows)) throw new Error('JSON 最外层需要是成绩记录数组。');
    const experiments = new Map();
    const seen = new Set();
    for (const [index, row] of rows.entries()) {
      const invalid = (reason) => new Error('第 ' + (index + 1) + ' 条记录' + reason + '。');
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw invalid('需要是对象');
      for (const field of ['experiment', 'checkpoint', 'benchmark']) {
        if (typeof row[field] !== 'string' || !row[field].trim()) {
          throw invalid('的 ' + field + ' 需要填写');
        }
      }

      const benchmark = benchmarks.get(row.benchmark.trim());
      if (!benchmark) throw invalid('的 benchmark 未收录在看板中');
      const measure = benchmark.variants
        ? benchmark.variants.find(({ name }) => name === row.variant)
        : benchmark;
      if (!measure || (!benchmark.variants && row.variant !== undefined)) {
        throw invalid('的 variant 与 ' + benchmark.name + ' 的评测口径不匹配');
      }
      if (!Number.isSafeInteger(row.step) || row.step < 0) throw invalid('的 step 需要是非负整数');
      if (!Number.isFinite(row.score) || row.score < 0 || row.score > 100) {
        throw invalid('的 score 需要是 0–100 的数字');
      }
      if (row.samples !== undefined && (!Number.isSafeInteger(row.samples) || row.samples < 0)) {
        throw invalid('的 samples 需要是非负整数');
      }
      if (row.protocol !== undefined && typeof row.protocol !== 'string') {
        throw invalid('的 protocol 需要是文本');
      }

      const name = row.experiment.trim();
      const checkpoint = row.checkpoint.trim();
      const key = JSON.stringify([name, checkpoint, benchmark.name, measure.name]);
      if (seen.has(key)) throw invalid('重复记录了同一 checkpoint 和基准口径');
      seen.add(key);

      if (!experiments.has(name)) {
        experiments.set(name, {
          name,
          color: colors[experiments.size % colors.length],
          steps: new Map(),
          results: [],
        });
      }
      const experiment = experiments.get(name);
      if (experiment.steps.has(checkpoint) && experiment.steps.get(checkpoint) !== row.step) {
        throw invalid('与同一 checkpoint 的其他记录使用了不同的 step');
      }
      experiment.steps.set(checkpoint, row.step);
      experiment.results.push({
        experiment: name,
        color: experiment.color,
        checkpoint,
        measure,
        step: row.step,
        score: row.score,
        samples: row.samples,
        protocol: row.protocol?.trim(),
      });
    }
    return experiments;
  }

  function selectedCheckpoints(experiments, selected) {
    const results = new Map();
    const steps = new Set();
    for (const name of selected) {
      for (const result of experiments.get(name).results) {
        steps.add(result.step);
        if (!results.has(result.measure)) results.set(result.measure, []);
        results.get(result.measure).push(result);
      }
    }
    for (const points of results.values()) points.sort((a, b) => a.step - b.step);

    const ordered = [...steps].sort((a, b) => a - b);
    const first = ordered[0];
    const span = (ordered.at(-1) ?? 0) - (first ?? 0);
    const position = (step) => span ? (step - first) / span * 100 : 50;
    const count = Math.min(5, span + 1);
    const ticks = span
      ? Array.from({ length: count }, (_, i) => first + Math.round((span / (count - 1)) * i))
      : ordered;
    const compactLabels = ticks.map((step) => compactStep.format(step));
    const labels = new Set(compactLabels).size === ticks.length
      ? compactLabels
      : ticks.map((step) => stepFormat.format(step));
    return { results, position, ticks, labels };
  }

  function seriesToggle(label, caption, { style, className, color, onChange }) {
    const row = element('label', ['series-toggle', className].filter(Boolean).join(' '));
    if (color) row.style.setProperty('--series-color', color);
    const input = element('input');
    input.type = 'checkbox';
    input.checked = true;
    input.addEventListener('change', () => onChange(input.checked));
    const text = element('span');
    const heading = element('span', 'series-heading');
    const key = element('i', style + '-key');
    key.setAttribute('aria-hidden', 'true');
    heading.append(key, element('strong', '', label));
    text.append(heading, element('span', 'series-caption', caption));
    row.append(input, text);
    return row;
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
    details.append(element('summary', '', '查看其他官方评测'), items);
    return details;
  }

  function addPoints(area, points, position, unit) {
    if (!points.length) return;
    const tooltip = element('div', 'point-tooltip');
    tooltip.hidden = true;
    tooltip.setAttribute('aria-hidden', 'true');
    area.append(tooltip);
    let current;
    for (const result of points) {
      const marker = element('button', 'checkpoint-point');
      const score = scoreFormat.format(result.score) + unit;
      const fields = [
        ['Checkpoint', result.checkpoint],
        ['后训练 step', stepFormat.format(result.step)],
      ];
      if (result.samples !== undefined) fields.push(['题数', stepFormat.format(result.samples)]);
      if (result.protocol) fields.push(['评测口径', result.protocol]);
      marker.type = 'button';
      marker.setAttribute('aria-label', [
        result.experiment, '分数 ' + score, ...fields.map(([label, value]) => label + ' ' + value),
      ].join('，'));
      marker.style.setProperty('--series-color', result.color);
      marker.style.setProperty('--x', position(result.step) + '%');
      marker.style.setProperty('--y', (100 - result.score) + '%');

      const show = () => {
        const title = element('p');
        title.append(element('strong', '', result.experiment), element('strong', 'tooltip-score', score));
        const metadata = element('dl');
        for (const [label, value] of fields) metadata.append(element('dt', '', label), element('dd', '', value));
        tooltip.replaceChildren(title, metadata);
        tooltip.hidden = false;
        tooltip.style.left = Math.max(0, Math.min(marker.offsetLeft + 10, area.clientWidth - tooltip.offsetWidth)) + 'px';
        const below = marker.offsetTop + 13;
        const above = marker.offsetTop - tooltip.offsetHeight - 13;
        tooltip.style.top = (below + tooltip.offsetHeight <= area.clientHeight || above < 0 ? below : above) + 'px';
        current = marker;
      };
      const hide = () => {
        if (current === marker) tooltip.hidden = true;
      };
      marker.addEventListener('pointerenter', show);
      marker.addEventListener('pointerleave', () => { if (document.activeElement !== marker) hide(); });
      marker.addEventListener('focus', show);
      marker.addEventListener('blur', hide);
      marker.addEventListener('click', show);
      marker.addEventListener('keydown', (event) => { if (event.key === 'Escape') hide(); });
      area.append(marker);
    }
  }

  function renderPlot(measure, primary, checkpoint, selectedPoints) {
    const plot = element('figure', 'plot');
    const heading = element('figcaption', 'plot-heading');
    heading.append(
      element('span', '', measure.unit === '%' ? '分数（%）' : '分数 / 100'),
      element('span', '', selectedPoints.length ? selectedPoints.length + ' 个 checkpoint' : '暂无 checkpoint 成绩'),
    );
    const area = element('div', 'plot-area');
    for (const score of [100, 75, 50, 25, 0]) {
      const line = element('div', 'score-gridline');
      line.style.setProperty('--y', (100 - score) + '%');
      line.setAttribute('aria-hidden', 'true');
      line.append(element('span', 'score-tick', score));
      area.append(line);
    }
    for (const { modelId, run } of primary) {
      if (!run) continue;
      const line = element('div', 'baseline-line model-' + modelId);
      line.style.setProperty('--y', (100 - run[modelId]) + '%');
      line.setAttribute('aria-hidden', 'true');
      area.append(line);
    }
    if (!selectedPoints.length && primary.every(({ run }) => !run)) {
      const empty = element('p', 'plot-empty');
      empty.append(element('span', '', '暂无可显示的成绩'));
      area.append(empty);
    }
    addPoints(area, selectedPoints, checkpoint.position, measure.unit ?? '');

    const axis = element('div', 'step-axis');
    axis.setAttribute('aria-hidden', 'true');
    for (const [index, step] of checkpoint.ticks.entries()) {
      const x = checkpoint.position(step);
      const tick = element('span', 'step-tick', checkpoint.labels[index]);
      tick.style.setProperty('--x', x + '%');
      if (x === 0) tick.classList.add('first');
      if (x === 100) tick.classList.add('last');
      axis.append(tick);
    }
    plot.append(heading, area, axis, element('p', 'step-label', '后训练 step'));
    return plot;
  }

  function renderMeasure(measure, models, sources, checkpoint) {
    const chart = element('div', 'measure');
    const unit = measure.unit ?? '';
    const primary = models.map(([modelId, label]) => ({
      modelId,
      label,
      run: measure.runs.find((run) => Number.isFinite(run[modelId])),
    }));
    const points = checkpoint.results.get(measure) ?? [];
    chart.append(renderPlot(measure, primary, checkpoint, points));
    const legend = element('ul', 'baseline-legend');
    legend.setAttribute('aria-label', '横向虚线 · 基线对比');
    for (const { modelId, label, run } of primary) {
      const row = element('li', 'baseline-entry model-' + modelId + (run ? '' : ' missing'));
      const key = element('i', 'baseline-key');
      key.setAttribute('aria-hidden', 'true');
      const name = element('span', 'baseline-name');
      name.append(key, element('span', '', label));
      const score = run
        ? element('strong', 'baseline-score', scoreFormat.format(run[modelId]) + unit)
        : element('span', '', '暂无分数');
      const header = element('div', 'baseline-label');
      header.append(name, score);
      row.append(header);
      if (run) {
        const caption = element('p', 'baseline-meta');
        caption.append(sourceLink(sources[run.source]));
        if (run.protocol) caption.append(' · ' + run.protocol);
        row.append(caption);
      }
      legend.append(row);
    }
    if (primary.length) chart.append(legend);

    const baseRun = primary.find(({ modelId }) => modelId === 'base')?.run;
    const postRun = primary.find(({ modelId }) => modelId === 'post')?.run;
    if (baseRun && postRun && baseRun !== postRun) {
      chart.append(element('p', 'protocol', '两条官方基线来自不同的评测记录。'));
    }
    if (measure.note) chart.append(element('p', 'protocol', measure.note));
    const alternatives = measure.runs.filter((run) =>
      primary.some(({ modelId, run: main }) =>
        Number.isFinite(run[modelId]) && run !== main,
      ),
    );
    if (alternatives.length) chart.append(renderAlternatives(alternatives, models, sources, unit));
    return chart;
  }

  function renderBenchmark(benchmark, models, sources, checkpoint, selectedVariants, term) {
    const card = element('article', 'benchmark');
    const heading = element('header', 'benchmark-heading');
    heading.append(element('h4', '', benchmark.name));
    card.append(heading);
    const variants = benchmark.variants;
    if (!variants) {
      card.append(renderMeasure(benchmark, models, sources, checkpoint));
      return card;
    }
    const chosen =
      (term && !searchable(benchmark.name).includes(term)
        && variants.find(({ name }) => searchable(name).includes(term)))
      || variants.find(({ name }) => name === selectedVariants.get(benchmark.name))
      || variants.find((variant) => checkpoint.results.has(variant))
      || variants.find((variant) => models.some(([id]) => hasScore(variant, id)))
      || variants[0];
    const control = element('label', 'variant-control');
    const select = element('select');
    for (const { name } of variants) {
      const option = element('option', '', name);
      option.value = name;
      select.append(option);
    }
    select.value = chosen.name;
    control.append(element('span', '', '评测口径'), select);
    const chart = element('div');
    chart.append(renderMeasure(chosen, models, sources, checkpoint));
    select.addEventListener('change', () => {
      const active = variants.find(({ name }) => name === select.value);
      selectedVariants.set(benchmark.name, active.name);
      chart.replaceChildren(renderMeasure(active, models, sources, checkpoint));
    });
    heading.append(control);
    card.append(chart);
    return card;
  }

  function init({ models, modelGroups, categories, sources, benchmarks }, defaultCheckpointRows = []) {
    const modelEntries = Object.entries(models);
    const categoryEntries = Object.entries(categories);
    const benchmarksByName = new Map(benchmarks.map((benchmark) => [benchmark.name, benchmark]));
    const baselineCoverage = new Map(benchmarks.map((bench) => [
      bench,
      Object.fromEntries(modelEntries.map(([id]) => [id, hasScore(bench, id)])),
    ]));
    const visibleBaselines = new Set(Object.keys(models));
    const selectedVariants = new Map();
    const selectedExperiments = new Set();
    let defaultExperiments = new Map();
    try {
      if (Array.isArray(defaultCheckpointRows) && defaultCheckpointRows.length) {
        defaultExperiments = parseCheckpoints(defaultCheckpointRows, benchmarksByName);
      }
    } catch (error) {
      console.error('Failed to parse online checkpoints:', error);
    }
    let isCustomCheckpoints = false;
    let experiments = new Map();
    let checkpoints = selectedCheckpoints(experiments, selectedExperiments);
    let importVersion = 0;

    function renderResults() {
      const term = searchable(search.value.trim());
      const activeModels = modelEntries.filter(([id]) => visibleBaselines.has(id));
      const visible = benchmarks.filter((benchmark) => {
        if (category.value && category.value !== benchmark.category) return false;
        if (term && ![benchmark, ...(benchmark.variants ?? [])].some(({ name }) =>
          searchable(name).includes(term),
        )) return false;
        const coverage = baselineCoverage.get(benchmark);
        const hasPoints = measuresOf(benchmark).some((measure) => checkpoints.results.has(measure));
        switch (availability.value) {
          case 'scored': return hasPoints || activeModels.some(([id]) => coverage[id]);
          case 'checkpoint': return hasPoints;
          case 'self': return Boolean(coverage.self_base || coverage.self_post);
          case 'both': return Boolean(coverage.base && coverage.post);
          case 'base': return Boolean(coverage.base);
          case 'post': return Boolean(coverage.post);
          case 'missing': return !coverage.base && !coverage.post;
          default: return true;
        }
      });

      const fragment = document.createDocumentFragment();
      for (const [id, label] of categoryEntries) {
        const group = visible.filter((benchmark) => benchmark.category === id);
        if (!group.length) continue;
        const section = element('section', 'benchmark-group');
        const grid = element('div', 'grid');
        for (const benchmark of group) {
          grid.append(renderBenchmark(benchmark, activeModels, sources, checkpoints, selectedVariants, term));
        }
        section.append(element('h3', '', label), grid);
        fragment.append(section);
      }
      if (!visible.length) fragment.append(element('p', 'empty panel', '没有符合筛选条件的基准。'));
      byId('benchmarks').replaceChildren(fragment);
      byId('match-count').textContent = '显示 ' + visible.length + ' / ' + benchmarks.length + ' 项基准';
    }

    function refreshCheckpoints() {
      checkpoints = selectedCheckpoints(experiments, selectedExperiments);
      renderResults();
    }

    function updateExperiments(next) {
      experiments = next;
      selectedExperiments.clear();
      const controls = byId('experiment-filters');
      controls.replaceChildren();
      let total = 0;
      for (const { name, color, steps } of experiments.values()) {
        total += steps.size;
        selectedExperiments.add(name);
        controls.append(seriesToggle(name, steps.size + ' 个 checkpoint', {
          style: 'point',
          color,
          onChange: (checked) => {
            if (checked) selectedExperiments.add(name);
            else selectedExperiments.delete(name);
            refreshCheckpoints();
          },
        }));
      }
      const status = byId('checkpoint-status');
      status.classList.remove('error');
      status.textContent = total
        ? (isCustomCheckpoints ? '已导入 ' : '已加载线上 ') + experiments.size + ' 个实验，' + total + ' 个 checkpoint。'
        : '暂无 checkpoint 成绩。';
      const clearBtn = byId('clear-checkpoints');
      clearBtn.textContent = isCustomCheckpoints && defaultExperiments.size ? '恢复默认' : '清空';
      clearBtn.hidden = isCustomCheckpoints ? false : !total;
      refreshCheckpoints();
    }

    const selfIds = new Set(modelGroups?.self ?? ['self_base', 'self_post']);
    const selfContainer = byId('self-baseline-filters');
    const officialContainer = byId('baseline-filters');
    for (const [id, label] of modelEntries) {
      const count = [...baselineCoverage.values()].filter((coverage) => coverage[id]).length;
      const container = (selfIds.has(id) && selfContainer) ? selfContainer : officialContainer;
      container.append(seriesToggle(label, count + ' / ' + benchmarks.length + ' 项基准', {
        style: 'baseline',
        className: 'model-' + id,
        onChange: (checked) => {
          if (checked) visibleBaselines.add(id);
          else visibleBaselines.delete(id);
          renderResults();
        },
      }));
    }
    for (const [id, label] of categoryEntries) {
      const option = element('option', '', label);
      option.value = id;
      category.append(option);
    }

    byId('import-checkpoints').addEventListener('click', () => fileInput.click());
    byId('clear-checkpoints').addEventListener('click', () => {
      importVersion++;
      if (isCustomCheckpoints && defaultExperiments.size) {
        isCustomCheckpoints = false;
        updateExperiments(defaultExperiments);
      } else {
        isCustomCheckpoints = Boolean(defaultExperiments.size);
        updateExperiments(new Map());
      }
    });
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      const version = ++importVersion;
      try {
        const content = await file.text();
        if (version !== importVersion) return;
        let rows;
        try {
          rows = JSON.parse(content.replace(/^\uFEFF/, ''));
        } catch {
          throw new Error('请选择有效的 JSON 文件。');
        }
        const parsed = parseCheckpoints(rows, benchmarksByName);
        isCustomCheckpoints = true;
        updateExperiments(parsed);
      } catch (error) {
        if (version !== importVersion) return;
        const status = byId('checkpoint-status');
        status.classList.add('error');
        status.textContent = '导入失败。' + error.message;
      }
    });

    search.addEventListener('input', renderResults);
    category.addEventListener('change', renderResults);
    availability.addEventListener('change', renderResults);
    if (defaultExperiments.size) {
      updateExperiments(defaultExperiments);
    } else {
      renderResults();
    }
    byId('load-status').hidden = true;
    byId('content').hidden = false;
  }

  if (window.frameElement?.id === 'board') byId('back').setAttribute('href', '#');

  Promise.all([
    fetch('./posttrain/baselines.json?v=4', { credentials: 'omit', cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load the post-training baselines');
        return response.json();
      }),
    fetch('./posttrain/checkpoints.json?v=4', { credentials: 'omit', cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : []))
      .catch(() => []),
  ])
    .then(([baselines, checkpointRows]) => init(baselines, checkpointRows))
    .catch(() => {
      byId('load-status').textContent = '基准数据加载失败，请刷新后重试。';
    });
})();
