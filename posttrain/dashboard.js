(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const colors = ['#2563eb', '#b64a2c', '#7351be', '#a33362', '#567922', '#8d631b', '#0d9488'];
  const scoreFormat = new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const chartScoreFormat = new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
  const stepFormat = new Intl.NumberFormat('zh-CN');
  const compactStep = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

  const STATUS_TEXT = {
    completed: '已完成',
    pending: '等待调度',
    running: '运行中',
    incomplete: '未完成',
    failed: '校验未通过',
    missing: '未收录',
    todo: '待实现',
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function sourceLink(source) {
    if (!source) return element('span', '', '未知来源');
    if (!source.url) return element('span', '', source.label ?? '');
    const link = element('a', '', source.label);
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function searchable(text) {
    return String(text ?? '').normalize('NFKC').toLowerCase().replaceAll('τ', 'tau');
  }

  function formatTimestamp(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(d);
  }

  function flattenMeasures(benchmarks, categories) {
    const list = [];
    for (const benchmark of benchmarks) {
      if (benchmark.variants) {
        for (const variant of benchmark.variants) {
          list.push({
            id: benchmark.name + '::' + variant.name,
            benchmarkName: benchmark.name,
            variantName: variant.name,
            label: benchmark.name + ' · ' + variant.name,
            category: benchmark.category,
            categoryLabel: categories[benchmark.category] ?? benchmark.category,
            metric: variant.metric ?? benchmark.metric ?? 'score',
            unit: variant.unit ?? benchmark.unit ?? '%',
            note: variant.note ?? benchmark.note ?? '',
            implStatus: variant.impl_status ?? benchmark.impl_status ?? '',
            runs: variant.runs ?? [],
            benchmarkRef: benchmark,
            measureRef: variant,
          });
        }
      } else {
        list.push({
          id: benchmark.name,
          benchmarkName: benchmark.name,
          variantName: undefined,
          label: benchmark.name,
          category: benchmark.category,
          categoryLabel: categories[benchmark.category] ?? benchmark.category,
          metric: benchmark.metric ?? 'score',
          unit: benchmark.unit ?? '%',
          note: benchmark.note ?? '',
          implStatus: benchmark.impl_status ?? '',
          runs: benchmark.runs ?? [],
          benchmarkRef: benchmark,
          measureRef: benchmark,
        });
      }
    }
    return list;
  }

  function parseCheckpointPayload(payload, benchmarksByName) {
    let rows;
    let updatedAt = null;
    if (Array.isArray(payload)) {
      rows = payload;
    } else if (payload && typeof payload === 'object' && Array.isArray(payload.records)) {
      rows = payload.records;
      updatedAt = payload.updated_at ?? null;
    } else {
      throw new Error('JSON 需要是成绩数组，或包含 records 数组的对象。');
    }

    const experiments = new Map();
    const columns = new Map();
    const seen = new Set();

    for (const [index, row] of rows.entries()) {
      const invalid = (reason) => new Error('第 ' + (index + 1) + ' 条记录' + reason + '。');
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw invalid('需要是对象');
      for (const field of ['experiment', 'checkpoint', 'benchmark']) {
        if (typeof row[field] !== 'string' || !row[field].trim()) {
          throw invalid('的 ' + field + ' 需要填写');
        }
      }

      const benchmark = benchmarksByName.get(row.benchmark.trim());
      if (!benchmark) throw invalid('的 benchmark 未收录在看板中：' + row.benchmark);

      const measure = benchmark.variants
        ? benchmark.variants.find(({ name }) => name === row.variant)
        : benchmark;
      if (!measure || (!benchmark.variants && row.variant !== undefined)) {
        throw invalid('的 variant 与 ' + benchmark.name + ' 的评测口径不匹配');
      }
      if (!Number.isSafeInteger(row.step) || row.step < 0) {
        throw invalid('的 step 需要是非负整数');
      }

      const rawStatus = typeof row.status === 'string' && row.status.trim()
        ? row.status.trim().toLowerCase()
        : (row.score === null || row.score === undefined ? 'pending' : 'completed');
      const allowedStatus = new Set(['completed', 'pending', 'running', 'incomplete', 'failed']);
      if (!allowedStatus.has(rawStatus)) {
        throw invalid('的 status 不受支持：' + rawStatus);
      }

      const hasScore = row.score !== null && row.score !== undefined;
      if (hasScore) {
        if (!Number.isFinite(row.score) || row.score < 0 || row.score > 100) {
          throw invalid('的 score 需要是 0–100 的数字');
        }
      } else if (rawStatus === 'completed') {
        throw invalid('标记为 completed 时必须提供 score');
      }

      if (row.samples !== undefined && row.samples !== null && (!Number.isSafeInteger(row.samples) || row.samples < 0)) {
        throw invalid('的 samples 需要是非负整数');
      }
      if (row.protocol !== undefined && row.protocol !== null && typeof row.protocol !== 'string') {
        throw invalid('的 protocol 需要是文本');
      }

      const expName = row.experiment.trim();
      const ckptName = row.checkpoint.trim();
      const measureId = benchmark.variants ? benchmark.name + '::' + measure.name : benchmark.name;
      const key = JSON.stringify([expName, ckptName, measureId]);
      if (seen.has(key)) throw invalid('重复记录了同一 checkpoint 和基准口径');
      seen.add(key);

      if (!experiments.has(expName)) {
        experiments.set(expName, {
          name: expName,
          color: colors[experiments.size % colors.length],
          steps: new Map(),
          results: [],
        });
      }
      const experiment = experiments.get(expName);
      if (experiment.steps.has(ckptName) && experiment.steps.get(ckptName) !== row.step) {
        throw invalid('与同一 checkpoint 的其他记录使用了不同的 step');
      }
      experiment.steps.set(ckptName, row.step);

      const colKey = expName + '::' + ckptName;
      if (!columns.has(colKey)) {
        columns.set(colKey, {
          id: colKey,
          kind: 'checkpoint',
          group: 'ncp',
          experiment: expName,
          checkpoint: ckptName,
          label: expName === ckptName ? ckptName : expName + ' · ' + ckptName,
          shortLabel: ckptName,
          subLabel: expName + ' · step ' + stepFormat.format(row.step),
          step: row.step,
          color: experiment.color,
          cells: new Map(),
        });
      }

      const entry = {
        experiment: expName,
        color: experiment.color,
        checkpoint: ckptName,
        measure,
        measureId,
        step: row.step,
        score: hasScore ? row.score : null,
        status: rawStatus,
        samples: row.samples ?? undefined,
        protocol: row.protocol?.trim() || undefined,
      };
      columns.get(colKey).cells.set(measureId, entry);
      if (hasScore && rawStatus === 'completed') {
        experiment.results.push(entry);
      }
    }

    const orderedColumns = [...columns.values()].sort((a, b) =>
      b.step - a.step || a.experiment.localeCompare(b.experiment, 'zh-CN') || a.checkpoint.localeCompare(b.checkpoint, 'zh-CN'),
    );
    return { experiments, columns: orderedColumns, updatedAt };
  }

  function buildBaselineColumns(modelsMeta, measures, sources) {
    const modelEntries = Object.entries(modelsMeta);
    return modelEntries.map(([modelId, meta]) => {
      const cells = new Map();
      for (const m of measures) {
        const run = m.runs.find((r) => Number.isFinite(r[modelId]));
        if (run) {
          const src = sources[run.source];
          cells.set(m.id, {
            score: run[modelId],
            status: 'completed',
            protocol: run.protocols?.[modelId] ?? run[modelId + '_protocol'] ?? run.protocol,
            sourceLabel: src?.label ?? run.source,
            sourceUrl: src?.url,
          });
        }
      }
      return {
        id: 'baseline::' + modelId,
        modelId,
        kind: 'baseline',
        group: meta.group, // 'self' | 'official'
        label: meta.label,
        shortLabel: meta.short ?? meta.label,
        subLabel: meta.group === 'self' ? '自有自测基线' : '官方模型卡',
        description: meta.description ?? '',
        cells,
      };
    });
  }

  function computeAverage(column, measuresSlice) {
    let sum = 0;
    let count = 0;
    for (const m of measuresSlice) {
      const cell = column.cells.get(m.id);
      if (cell && cell.status === 'completed' && Number.isFinite(cell.score)) {
        sum += cell.score;
        count += 1;
      }
    }
    return { avg: count ? sum / count : null, count, total: measuresSlice.length };
  }

  function selectedCheckpoints(experiments, selected) {
    const results = new Map();
    const steps = new Set();
    for (const name of selected) {
      const exp = experiments.get(name);
      if (!exp) continue;
      for (const result of exp.results) {
        steps.add(result.step);
        if (!results.has(result.measure)) results.set(result.measure, []);
        results.get(result.measure).push(result);
      }
    }
    for (const points of results.values()) points.sort((a, b) => a.step - b.step);

    const ordered = [...steps].sort((a, b) => a - b);
    const first = ordered[0];
    const span = (ordered.at(-1) ?? 0) - (first ?? 0);
    const position = (step) => (span ? ((step - first) / span) * 100 : 50);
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

  function addPoints(area, points, position, unit) {
    if (!points.length) return;
    const tooltip = element('div', 'point-tooltip');
    tooltip.hidden = true;
    tooltip.setAttribute('aria-hidden', 'true');
    area.append(tooltip);
    let current;
    for (const result of points) {
      const marker = element('button', 'checkpoint-point');
      const score = chartScoreFormat.format(result.score) + unit;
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
    addPoints(area, selectedPoints, checkpoint.position, measure.unit ?? '%');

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
    const unit = measure.unit ?? '%';
    const primary = models.map(([modelId, meta]) => ({
      modelId,
      label: meta.label,
      run: (measure.runs ?? []).find((run) => Number.isFinite(run[modelId])),
    }));
    const points = checkpoint.results.get(measure) ?? [];
    chart.append(renderPlot(measure, primary, checkpoint, points));

    const legend = element('ul', 'baseline-legend');
    legend.setAttribute('aria-label', '横向虚线 · 基线对照');
    for (const { modelId, label, run } of primary) {
      const row = element('li', 'baseline-entry model-' + modelId + (run ? '' : ' missing'));
      const key = element('i', 'baseline-key');
      key.setAttribute('aria-hidden', 'true');
      const name = element('span', 'baseline-name');
      name.append(key, element('span', '', label));
      const score = run
        ? element('strong', 'baseline-score', chartScoreFormat.format(run[modelId]) + unit)
        : element('span', '', '未收录');
      const header = element('div', 'baseline-label');
      header.append(name, score);
      row.append(header);
      if (run) {
        const caption = element('p', 'baseline-meta');
        caption.append(sourceLink(sources[run.source]));
        const protocol = run.protocols?.[modelId] ?? run[modelId + '_protocol'] ?? run.protocol;
        if (protocol) caption.append(' · ' + protocol);
        row.append(caption);
      }
      legend.append(row);
    }
    if (primary.length) chart.append(legend);
    if (measure.note) chart.append(element('p', 'protocol', measure.note));
    return chart;
  }

  function hasModelScore(benchmark, modelId) {
    const measures = benchmark.variants ?? [benchmark];
    return measures.some((m) => (m.runs ?? []).some((r) => Number.isFinite(r[modelId])));
  }

  function renderBenchmarkCard(benchmark, models, sources, checkpoint, selectedVariants, term) {
    const card = element('article', 'benchmark');
    card.dataset.benchmarkName = benchmark.name;
    const heading = element('header', 'benchmark-heading');
    heading.append(element('h4', '', benchmark.name));
    card.append(heading);
    const variants = benchmark.variants;
    if (!variants) {
      card.append(renderMeasure(benchmark, models, sources, checkpoint));
      return card;
    }
    const chosen =
      variants.find(({ name }) => name === selectedVariants.get(benchmark.name))
      || (term && !searchable(benchmark.name).includes(term)
        && variants.find(({ name }) => searchable(name).includes(term)))
      || variants.find((variant) => checkpoint.results.has(variant))
      || variants.find((variant) => models.some(([id]) => hasModelScore(variant, id)))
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

  function renderProtocolTab(baselines, measures, sources, categories) {
    const container = byId('protocol-content');
    container.replaceChildren();

    const sourcesCard = element('section', 'panel protocol-card');
    sourcesCard.append(element('h3', '', '1. 官方模型卡与自有基线来源'));
    const intro = element('p', '', '后训练看板对 Qwen3.5-9B 收录两组独立官方对照基线，同时为本工作区自测的 Qwen3.5-9B 与 Qwen3.5-9B-Base 保留独立自有基线列，不与官方基线相互覆写：');
    const table = element('table', 'protocol-table');
    const thead = element('thead');
    const hr = element('tr');
    for (const title of ['系列名称', '分组角色', '覆盖口径数', '数据来源与口径说明']) hr.append(element('th', '', title));
    thead.append(hr);
    const tbody = element('tbody');
    for (const [modelId, meta] of Object.entries(baselines.models)) {
      const covered = measures.filter((m) => (m.runs ?? []).some((r) => Number.isFinite(r[modelId]))).length;
      const tr = element('tr');
      tr.append(
        element('td', '', meta.label),
        element('td', '', meta.group === 'self' ? '自有自测基线' : '官方模型卡'),
        element('td', '', covered + ' / ' + measures.length),
      );
      const tdDesc = element('td', '', meta.description ?? '');
      if (modelId === 'qwen_official') {
        tdDesc.append(' · ', sourceLink(sources.qwen));
      } else if (modelId === 'openbmb_official') {
        tdDesc.append(' · ', sourceLink(sources.openbmb));
      }
      tr.append(tdDesc);
      tbody.append(tr);
    }
    table.append(thead, tbody);
    sourcesCard.append(intro, table);
    container.append(sourcesCard);

    const syncCard = element('section', 'panel protocol-card');
    syncCard.append(element('h3', '', '2. 定期同步与计分口径'));
    const ul = element('ul');
    for (const item of [
      '评测任务提交后，工作区按每 30 分钟周期将已通过校验的增量结果写入 posttrain/checkpoints.json（或自有基线至 posttrain/baselines.json）并推送至远端更新线上看板。',
      '纵轴与矩阵统一使用 0–100 百分制；仅统计完整题集、成功退出并通过校验的结果。运行中（running）或等待调度（pending）保留状态且不填零。',
      '矩阵顶部 Overall Avg 对当前模型全部已完成且有效的主指标等权平均；AIME24/25/26 按 2024/2025/2026 三行拆项展示，HLE 按 AA-HLE-Diamond 与 HLE（无工具）两行拆项展示，共 53 项正式基准（56 个口径）。',
    ]) {
      ul.append(element('li', '', item));
    }
    syncCard.append(ul);
    container.append(syncCard);

    const changesCard = element('section', 'panel protocol-card');
    changesCard.append(element('h3', '', '3. Bench 清单更新与特殊口径备注'));
    const newCode = ['MBPP+', 'HumanEval+', 'BigCodeBench', 'LeetCode'];
    changesCard.append(element('p', '', '本版新增 4 项代码基准（官方模型卡均未收录）：' + newCode.join('、') + '。'));
    if (Array.isArray(baselines.deprecated) && baselines.deprecated.length) {
      const depTitle = element('p', '', '已废弃并从正式矩阵移除的基准（共 ' + baselines.deprecated.length + ' 项）：');
      depTitle.style.marginTop = '8px';
      const depList = element('ul');
      for (const item of baselines.deprecated) {
        const cat = categories[item.category] ?? item.category;
        depList.append(element('li', '', item.name + '（' + cat + '）— ' + item.reason));
      }
      changesCard.append(depTitle, depList);
    }
    const noted = measures.filter((m) => m.note || m.implStatus);
    if (noted.length) {
      const noteTable = element('table', 'protocol-table');
      const nh = element('thead');
      const nhr = element('tr');
      for (const t of ['基准', '状态', '口径说明']) nhr.append(element('th', '', t));
      nh.append(nhr);
      const nb = element('tbody');
      for (const m of noted) {
        const tr = element('tr');
        tr.append(
          element('td', '', m.label),
          element('td', '', m.implStatus || '已实现'),
          element('td', '', m.note || '—'),
        );
        nb.append(tr);
      }
      noteTable.append(nh, nb);
      changesCard.append(noteTable);
    }
    container.append(changesCard);
  }

  function initApp(baselines, onlineCheckpointsPayload) {
    const modelsMeta = baselines.models;
    const modelEntries = Object.entries(modelsMeta);
    const categories = baselines.categories;
    const categoryEntries = Object.entries(categories);
    const benchmarks = baselines.benchmarks;
    const benchmarksByName = new Map(benchmarks.map((b) => [b.name, b]));
    const measures = flattenMeasures(benchmarks, categories);
    const sources = baselines.sources;

    const baselineColumns = buildBaselineColumns(modelsMeta, measures, sources);
    let onlineParsed = parseCheckpointPayload(onlineCheckpointsPayload, benchmarksByName);
    let activeParsed = onlineParsed;
    let isLocalOverride = false;

    const visibleColumns = new Set();
    let activeTab = 'matrix';
    let matrixCategory = '';
    let diffBaselineId = '';
    let importVersion = 0;

    // Trends tab state
    const visibleTrendBaselines = new Set(Object.keys(modelsMeta));
    const selectedExperiments = new Set();
    const selectedVariants = new Map();
    let trendCheckpoints = selectedCheckpoints(activeParsed.experiments, selectedExperiments);

    const searchInput = byId('search');
    const categorySelect = byId('category');
    const availabilitySelect = byId('availability');
    const matrixSearch = byId('matrix-search');
    const matrixModelType = byId('matrix-model-type');
    const matrixStatus = byId('matrix-status');
    const matrixDiffBaseline = byId('matrix-diff-baseline');
    const fileInput = byId('checkpoint-file');

    function resetDefaultVisibleColumns() {
      visibleColumns.clear();
      for (const col of activeParsed.columns) visibleColumns.add(col.id);
      for (const col of baselineColumns) visibleColumns.add(col.id);
    }

    function allColumnsOrdered() {
      return [...activeParsed.columns, ...baselineColumns];
    }

    function updateHeaderAndKpis() {
      byId('kpi-bench-count').textContent = String(benchmarks.length);
      byId('kpi-bench-note').textContent = measures.length + ' 个评测口径 · AIME/HLE 拆项展示';
      byId('kpi-cat-count').textContent = String(categoryEntries.length);
      byId('kpi-baseline-count').textContent = String(baselineColumns.length);

      const cols = allColumnsOrdered();
      let filled = 0;
      for (const col of cols) {
        for (const m of measures) {
          const cell = col.cells.get(m.id);
          if (cell && cell.status === 'completed' && Number.isFinite(cell.score)) filled += 1;
        }
      }
      byId('kpi-filled-count').textContent = String(filled);
      byId('kpi-total-cells').textContent = '/ ' + stepFormat.format(cols.length * measures.length);

      const latestIso = activeParsed.updatedAt || baselines.updated_at;
      byId('data-updated-at').textContent = formatTimestamp(latestIso);
    }

    function renderCategoryPills() {
      const wrap = byId('matrix-categories');
      wrap.replaceChildren();
      const items = [['', '全部领域'], ...categoryEntries];
      for (const [id, label] of items) {
        const btn = element('button', 'pill-btn' + (matrixCategory === id ? ' is-active' : ''), label);
        btn.type = 'button';
        btn.addEventListener('click', () => {
          matrixCategory = id;
          renderCategoryPills();
          renderMatrix();
        });
        wrap.append(btn);
      }
    }

    function renderColumnPicker() {
      const cols = allColumnsOrdered();
      const groupsWrap = byId('column-picker-groups');
      groupsWrap.replaceChildren();

      const groups = [
        { title: 'NCP Checkpoint（线上 / 导入）', items: cols.filter((c) => c.kind === 'checkpoint') },
        { title: '自有自测基线', items: cols.filter((c) => c.kind === 'baseline' && c.group === 'self') },
        { title: '官方模型卡（Qwen3.5-9B）', items: cols.filter((c) => c.kind === 'baseline' && c.group === 'official') },
      ];

      for (const group of groups) {
        if (!group.items.length) continue;
        const box = element('div');
        box.append(element('p', 'column-group-title', group.title));
        const chips = element('div', 'column-chips');
        for (const col of group.items) {
          const label = element('label', 'col-chip');
          const cb = element('input');
          cb.type = 'checkbox';
          cb.checked = visibleColumns.has(col.id);
          cb.addEventListener('change', () => {
            if (cb.checked) visibleColumns.add(col.id);
            else visibleColumns.delete(col.id);
            updateColumnSummaryCount();
            renderMatrix();
          });
          label.append(cb, element('span', '', col.label));
          chips.append(label);
        }
        box.append(chips);
        groupsWrap.append(box);
      }
      updateColumnSummaryCount();
    }

    function updateColumnSummaryCount() {
      const cols = allColumnsOrdered();
      const checkedCount = cols.filter((c) => visibleColumns.has(c.id)).length;
      byId('column-summary-count').textContent = checkedCount + ' / ' + cols.length;
    }

    function renderDiffBaselineOptions() {
      const cols = allColumnsOrdered();
      if (diffBaselineId && !cols.some((c) => c.id === diffBaselineId)) {
        diffBaselineId = '';
      }
      matrixDiffBaseline.replaceChildren();
      const noneOpt = element('option', '', '不对比');
      noneOpt.value = '';
      matrixDiffBaseline.append(noneOpt);

      const groups = [
        { title: '自有自测基线', items: cols.filter((c) => c.kind === 'baseline' && c.group === 'self') },
        { title: '官方模型卡（Qwen3.5-9B）', items: cols.filter((c) => c.kind === 'baseline' && c.group === 'official') },
        { title: 'NCP Checkpoint', items: cols.filter((c) => c.kind === 'checkpoint') },
      ];
      for (const group of groups) {
        if (!group.items.length) continue;
        const optgroup = element('optgroup');
        optgroup.label = group.title;
        for (const col of group.items) {
          const opt = element('option', '', col.label);
          opt.value = col.id;
          optgroup.append(opt);
        }
        matrixDiffBaseline.append(optgroup);
      }
      matrixDiffBaseline.value = diffBaselineId;
    }

    function createDiffBadge(value, baseValue) {
      const delta = Math.round((value - baseValue) * 100) / 100;
      if (delta > 0) {
        return element('span', 'cell-diff is-pos', '+' + scoreFormat.format(delta));
      }
      if (delta < 0) {
        return element('span', 'cell-diff is-neg', '-' + scoreFormat.format(Math.abs(delta)));
      }
      return element('span', 'cell-diff is-zero', '0.00');
    }

    function filterColumnsForMatrix() {
      const type = matrixModelType.value;
      return allColumnsOrdered().filter((col) => {
        if (!visibleColumns.has(col.id)) return false;
        switch (type) {
          case 'ncp_official': return col.kind === 'checkpoint' || col.group === 'official';
          case 'ncp_self': return col.kind === 'checkpoint' || col.group === 'self';
          case 'ncp': return col.kind === 'checkpoint';
          case 'official': return col.group === 'official';
          case 'self': return col.group === 'self';
          default: return true;
        }
      });
    }

    function filterMeasuresForMatrix(columns) {
      const term = searchable(matrixSearch.value.trim());
      const status = matrixStatus.value;
      const ckptCols = columns.filter((c) => c.kind === 'checkpoint');
      const officialCols = columns.filter((c) => c.group === 'official');
      const selfCols = columns.filter((c) => c.group === 'self');

      const hasDone = (col, mId) => {
        const cell = col.cells.get(mId);
        return Boolean(cell && cell.status === 'completed' && Number.isFinite(cell.score));
      };

      return measures.filter((m) => {
        if (matrixCategory && m.category !== matrixCategory) return false;
        if (term && !searchable(m.label + ' ' + m.metric + ' ' + m.categoryLabel).includes(term)) {
          return false;
        }
        switch (status) {
          case 'scored':
            return columns.some((c) => hasDone(c, m.id));
          case 'checkpoint':
            return ckptCols.some((c) => hasDone(c, m.id));
          case 'official':
            return officialCols.some((c) => hasDone(c, m.id));
          case 'self':
            return selfCols.some((c) => hasDone(c, m.id));
          case 'missing':
            return !columns.some((c) => hasDone(c, m.id));
          default:
            return true;
        }
      });
    }

    function jumpToTrendCard(measure) {
      switchTab('trends');
      if (measure.variantName) {
        selectedVariants.set(measure.benchmarkName, measure.variantName);
      }
      searchInput.value = '';
      categorySelect.value = '';
      availabilitySelect.value = '';
      renderTrends();

      requestAnimationFrame(() => {
        const card = [...document.querySelectorAll('#benchmarks .benchmark')].find(
          (node) => node.dataset.benchmarkName === measure.benchmarkName,
        );
        if (!card) return;
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.classList.add('is-highlighted');
        setTimeout(() => card.classList.remove('is-highlighted'), 2200);
      });
    }

    function renderMatrix() {
      const cols = filterColumnsForMatrix();
      const rows = filterMeasuresForMatrix(cols);
      const diffBaseCol = diffBaselineId
        ? allColumnsOrdered().find((c) => c.id === diffBaselineId) ?? null
        : null;

      const thead = byId('matrix-thead');
      const tbody = byId('matrix-tbody');
      thead.replaceChildren();
      tbody.replaceChildren();

      const headRow = element('tr');
      headRow.append(element('th', 'sticky-col', 'Benchmark / 指标'));
      for (const col of cols) {
        const isBaseCol = Boolean(diffBaseCol && col.id === diffBaseCol.id);
        const th = element('th', isBaseCol ? 'is-diff-baseline' : '');
        const completedCount = measures.filter((m) => {
          const cell = col.cells.get(m.id);
          return cell && cell.status === 'completed' && Number.isFinite(cell.score);
        }).length;
        const titleSpan = element('span', 'col-title', col.shortLabel);
        if (isBaseCol) titleSpan.append(element('span', 'baseline-badge', '对比基线'));
        th.append(
          titleSpan,
          element('span', 'col-sub', col.subLabel),
          element('span', 'col-coverage', completedCount + '/' + measures.length + ' 完成'),
        );
        headRow.append(th);
      }
      thead.append(headRow);

      // Overall Avg Row (always across all 56 measures)
      const appendAvgRow = (title, subtitle, scopeMeasures) => {
        const tr = element('tr', 'avg-row');
        const firstTd = element('td', 'sticky-col');
        firstTd.append(element('div', 'avg-title', title), element('div', 'avg-sub', subtitle));
        tr.append(firstTd);
        const baseAvgInfo = diffBaseCol ? computeAverage(diffBaseCol, scopeMeasures) : null;
        for (const col of cols) {
          const isBaseCol = Boolean(diffBaseCol && col.id === diffBaseCol.id);
          const { avg, count, total } = computeAverage(col, scopeMeasures);
          const td = element('td', 'score-cell' + (isBaseCol ? ' is-diff-baseline' : ''));
          if (avg !== null) {
            const wrap = element('div', 'cell-score-wrap');
            wrap.append(element('strong', 'cell-score', scoreFormat.format(avg) + '%'));
            if (diffBaseCol && !isBaseCol && baseAvgInfo && baseAvgInfo.avg !== null) {
              wrap.append(createDiffBadge(avg, baseAvgInfo.avg));
            }
            td.append(
              wrap,
              element('span', 'cell-state ok', '已完成 ' + count + '/' + total),
            );
          } else {
            td.append(
              element('strong', 'cell-score is-empty', '—'),
              element('span', 'cell-state', '暂无完整成绩'),
            );
          }
          tr.append(td);
        }
        tbody.append(tr);
      };

      appendAvgRow('Overall Avg', '全集 ' + measures.length + ' 个评测口径等权平均', measures);
      if (matrixCategory) {
        const catLabel = categories[matrixCategory] ?? matrixCategory;
        const catMeasures = measures.filter((m) => m.category === matrixCategory);
        appendAvgRow(catLabel + ' Avg', '该领域 ' + catMeasures.length + ' 个口径等权平均', catMeasures);
      }

      if (!rows.length) {
        const emptyTr = element('tr', 'empty-matrix-row');
        const td = element('td', '', '没有符合当前筛选条件的 benchmark。');
        td.colSpan = cols.length + 1;
        emptyTr.append(td);
        tbody.append(emptyTr);
      } else {
        for (const m of rows) {
          const tr = element('tr');
          const firstTd = element('td', 'sticky-col');
          const btn = element('button', 'bench-link', m.label + ' ↗');
          btn.type = 'button';
          btn.addEventListener('click', () => jumpToTrendCard(m));
          const sub = element('div', 'bench-sub');
          sub.append(element('span', '', m.metric + ' · ' + m.categoryLabel));
          if (m.implStatus) sub.append(element('span', 'status-pill', m.implStatus));
          firstTd.append(btn, sub);
          tr.append(firstTd);

          const baseCell = diffBaseCol ? diffBaseCol.cells.get(m.id) : null;
          const baseScore = baseCell && baseCell.status === 'completed' && Number.isFinite(baseCell.score)
            ? baseCell.score
            : null;

          for (const col of cols) {
            const isBaseCol = Boolean(diffBaseCol && col.id === diffBaseCol.id);
            const cell = col.cells.get(m.id);
            const td = element('td', 'score-cell' + (isBaseCol ? ' is-diff-baseline' : ''));
            if (cell && cell.status === 'completed' && Number.isFinite(cell.score)) {
              const titleParts = [col.label + ' · ' + m.label + ': ' + scoreFormat.format(cell.score) + '%'];
              const wrap = element('div', 'cell-score-wrap');
              wrap.append(element('strong', 'cell-score', scoreFormat.format(cell.score) + '%'));
              if (diffBaseCol && !isBaseCol && baseScore !== null) {
                const badge = createDiffBadge(cell.score, baseScore);
                wrap.append(badge);
                titleParts.push('对比 ' + diffBaseCol.label + ': ' + badge.textContent);
              }
              if (cell.samples !== undefined) titleParts.push('题数: ' + cell.samples);
              if (cell.sourceLabel) titleParts.push('来源: ' + cell.sourceLabel);
              if (cell.protocol) titleParts.push('口径: ' + cell.protocol);
              td.title = titleParts.join('\n');
              td.append(
                wrap,
                element('span', 'cell-state ok', STATUS_TEXT.completed),
              );
            } else {
              let stateKey = cell?.status ?? 'missing';
              let stateClass = '';
              if (stateKey === 'missing' && m.implStatus === '待实现') {
                stateKey = 'todo';
                stateClass = 'warn';
              } else if (stateKey === 'running') {
                stateClass = 'running';
              } else if (stateKey === 'incomplete' || stateKey === 'failed') {
                stateClass = 'warn';
              }
              if (m.note) td.title = m.note;
              td.append(
                element('strong', 'cell-score is-empty', '—'),
                element('span', ['cell-state', stateClass].filter(Boolean).join(' '), STATUS_TEXT[stateKey] ?? stateKey),
              );
            }
            tr.append(td);
          }
          tbody.append(tr);
        }
      }

      byId('matrix-row-count').textContent =
        rows.length + ' / ' + measures.length + ' 项 · 点击 benchmark 查看趋势、分项与协议';
      byId('matrix-card-meta').textContent = '当前展示 ' + cols.length + ' 列 · ' + rows.length + ' 项口径';
    }

    function renderTrendsSidebar() {
      selectedExperiments.clear();
      const expFilters = byId('experiment-filters');
      expFilters.replaceChildren();
      let ckptCount = 0;
      for (const { name, color, steps } of activeParsed.experiments.values()) {
        ckptCount += steps.size;
        selectedExperiments.add(name);
        expFilters.append(seriesToggle(name, steps.size + ' 个 checkpoint', {
          style: 'point',
          color,
          onChange: (checked) => {
            if (checked) selectedExperiments.add(name);
            else selectedExperiments.delete(name);
            trendCheckpoints = selectedCheckpoints(activeParsed.experiments, selectedExperiments);
            renderTrends();
          },
        }));
      }
      const statusText = ckptCount
        ? (isLocalOverride ? '已导入本地 ' : '线上已同步 ') + activeParsed.experiments.size + ' 个实验，' + ckptCount + ' 个 checkpoint。'
        : '暂无 checkpoint 成绩。';
      const statusEl = byId('trends-checkpoint-status');
      statusEl.classList.remove('error');
      statusEl.textContent = statusText;
      byId('reset-checkpoints').hidden = !isLocalOverride;
      byId('reset-checkpoints-trends').hidden = !isLocalOverride;

      const banner = byId('checkpoint-status');
      if (isLocalOverride) {
        banner.hidden = false;
        banner.classList.remove('error');
        banner.textContent = '当前正在预览本地导入 JSON：' + activeParsed.experiments.size + ' 个实验，' + ckptCount + ' 个 checkpoint（刷新页面或点击「恢复线上数据」可回到线上同步结果）。';
      } else {
        banner.hidden = true;
      }
    }

    function renderTrends() {
      const term = searchable(searchInput.value.trim());
      const activeModels = modelEntries.filter(([id]) => visibleTrendBaselines.has(id));
      const visible = benchmarks.filter((benchmark) => {
        if (categorySelect.value && categorySelect.value !== benchmark.category) return false;
        if (term && ![benchmark, ...(benchmark.variants ?? [])].some(({ name }) =>
          searchable(name).includes(term),
        )) return false;

        const benchMeasures = benchmark.variants ?? [benchmark];
        const hasPoints = benchMeasures.some((m) => trendCheckpoints.results.has(m));
        const hasSelf = modelEntries.some(([id, meta]) => meta.group === 'self' && hasModelScore(benchmark, id));
        const hasOfficial = ['qwen_official', 'openbmb_official'].some((id) => hasModelScore(benchmark, id));
        const bothOfficial = hasModelScore(benchmark, 'qwen_official') && hasModelScore(benchmark, 'openbmb_official');

        switch (availabilitySelect.value) {
          case 'scored': return hasPoints || activeModels.some(([id]) => hasModelScore(benchmark, id));
          case 'checkpoint': return hasPoints;
          case 'self': return hasSelf;
          case 'official': return hasOfficial;
          case 'both_official': return bothOfficial;
          case 'missing': return !hasSelf && !hasOfficial;
          default: return true;
        }
      });

      const fragment = document.createDocumentFragment();
      for (const [id, label] of categoryEntries) {
        const group = visible.filter((b) => b.category === id);
        if (!group.length) continue;
        const section = element('section', 'benchmark-group');
        const grid = element('div', 'grid');
        for (const benchmark of group) {
          grid.append(renderBenchmarkCard(benchmark, activeModels, sources, trendCheckpoints, selectedVariants, term));
        }
        section.append(element('h3', '', label), grid);
        fragment.append(section);
      }
      if (!visible.length) fragment.append(element('p', 'empty panel', '没有符合筛选条件的基准。'));
      byId('benchmarks').replaceChildren(fragment);
      byId('match-count').textContent = '显示 ' + visible.length + ' / ' + benchmarks.length + ' 项基准';
    }

    function renderBaselineSidebarFilters() {
      const selfWrap = byId('self-baseline-filters');
      const officialWrap = byId('official-baseline-filters');
      selfWrap.replaceChildren();
      officialWrap.replaceChildren();

      for (const [id, meta] of modelEntries) {
        const covered = measures.filter((m) => (m.runs ?? []).some((r) => Number.isFinite(r[id]))).length;
        const toggle = seriesToggle(meta.label, covered + ' / ' + measures.length + ' 个口径', {
          style: 'baseline',
          className: 'model-' + id,
          onChange: (checked) => {
            if (checked) visibleTrendBaselines.add(id);
            else visibleTrendBaselines.delete(id);
            renderTrends();
          },
        });
        if (meta.group === 'self') selfWrap.append(toggle);
        else officialWrap.append(toggle);
      }
    }

    function applyParsedCheckpoints(nextParsed, localFlag) {
      activeParsed = nextParsed;
      isLocalOverride = localFlag;
      resetDefaultVisibleColumns();
      updateHeaderAndKpis();
      renderColumnPicker();
      renderDiffBaselineOptions();
      renderMatrix();
      renderTrendsSidebar();
      trendCheckpoints = selectedCheckpoints(activeParsed.experiments, selectedExperiments);
      renderTrends();
    }

    function switchTab(tabName) {
      activeTab = tabName;
      for (const name of ['matrix', 'trends', 'protocol']) {
        const btn = byId('tab-' + name);
        const panel = byId('panel-' + name);
        const isActive = name === tabName;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
        panel.hidden = !isActive;
      }
    }

    function exportCsv() {
      const cols = filterColumnsForMatrix();
      const rows = filterMeasuresForMatrix(cols);
      const escapeCsv = (val) => '"' + String(val ?? '').replaceAll('"', '""') + '"';
      const lines = [];
      lines.push(['Benchmark', '能力领域', '主指标', ...cols.map((c) => c.label)].map(escapeCsv).join(','));

      const overallRow = ['Overall Avg', '全集', 'equal_weight_mean'];
      for (const col of cols) {
        const { avg } = computeAverage(col, measures);
        overallRow.push(avg !== null ? scoreFormat.format(avg) : '');
      }
      lines.push(overallRow.map(escapeCsv).join(','));

      for (const m of rows) {
        const row = [m.label, m.categoryLabel, m.metric];
        for (const col of cols) {
          const cell = col.cells.get(m.id);
          if (cell && cell.status === 'completed' && Number.isFinite(cell.score)) {
            row.push(scoreFormat.format(cell.score));
          } else {
            row.push('');
          }
        }
        lines.push(row.map(escapeCsv).join(','));
      }

      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'posttrain-matrix-' + new Date().toISOString().slice(0, 10) + '.csv';
      document.body.append(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    // Bind navigation & standalone hash fallback
    if (window.frameElement?.id !== 'board') {
      for (const link of document.querySelectorAll('.top-nav a[data-route]')) {
        const route = link.getAttribute('data-route');
        if (route !== '#posttrain') link.setAttribute('href', './' + route);
      }
    }

    for (const name of ['matrix', 'trends', 'protocol']) {
      byId('tab-' + name).addEventListener('click', () => switchTab(name));
    }

    matrixSearch.addEventListener('input', renderMatrix);
    matrixModelType.addEventListener('change', renderMatrix);
    matrixStatus.addEventListener('change', renderMatrix);
    matrixDiffBaseline.addEventListener('change', () => {
      diffBaselineId = matrixDiffBaseline.value;
      renderMatrix();
    });
    byId('export-csv').addEventListener('click', exportCsv);

    byId('cols-select-all').addEventListener('click', () => {
      for (const col of allColumnsOrdered()) visibleColumns.add(col.id);
      renderColumnPicker();
      renderMatrix();
    });
    byId('cols-baselines-only').addEventListener('click', () => {
      visibleColumns.clear();
      for (const col of baselineColumns) visibleColumns.add(col.id);
      renderColumnPicker();
      renderMatrix();
    });
    byId('cols-reset').addEventListener('click', () => {
      resetDefaultVisibleColumns();
      renderColumnPicker();
      renderMatrix();
    });

    const triggerImport = () => fileInput.click();
    const resetToOnline = () => {
      importVersion += 1;
      applyParsedCheckpoints(onlineParsed, false);
    };
    byId('import-checkpoints').addEventListener('click', triggerImport);
    byId('import-checkpoints-trends').addEventListener('click', triggerImport);
    byId('reset-checkpoints').addEventListener('click', resetToOnline);
    byId('reset-checkpoints-trends').addEventListener('click', resetToOnline);

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      const version = ++importVersion;
      try {
        const content = await file.text();
        if (version !== importVersion) return;
        let payload;
        try {
          payload = JSON.parse(content.replace(/^\uFEFF/, ''));
        } catch {
          throw new Error('请选择有效的 JSON 文件。');
        }
        const parsed = parseCheckpointPayload(payload, benchmarksByName);
        applyParsedCheckpoints(parsed, true);
      } catch (error) {
        if (version !== importVersion) return;
        const msg = '导入失败：' + error.message;
        const banner = byId('checkpoint-status');
        banner.hidden = false;
        banner.classList.add('error');
        banner.textContent = msg;
        const tStatus = byId('trends-checkpoint-status');
        tStatus.classList.add('error');
        tStatus.textContent = msg;
      }
    });

    for (const [id, label] of categoryEntries) {
      const option = element('option', '', label);
      option.value = id;
      categorySelect.append(option);
    }
    searchInput.addEventListener('input', renderTrends);
    categorySelect.addEventListener('change', renderTrends);
    availabilitySelect.addEventListener('change', renderTrends);

    renderCategoryPills();
    renderBaselineSidebarFilters();
    renderProtocolTab(baselines, measures, sources, categories);
    applyParsedCheckpoints(onlineParsed, false);

    byId('load-status').hidden = true;
    byId('workspace').hidden = false;
  }

  Promise.all([
    fetch('./posttrain/baselines.json?v=6', { credentials: 'omit', cache: 'no-store' }).then((r) => {
      if (!r.ok) throw new Error('baselines');
      return r.json();
    }),
    fetch('./posttrain/checkpoints.json?v=6', { credentials: 'omit', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { updated_at: null, records: [] }))
      .catch(() => ({ updated_at: null, records: [] })),
  ])
    .then(([baselines, checkpoints]) => initApp(baselines, checkpoints))
    .catch(() => {
      byId('load-status').textContent = '基准数据加载失败，请刷新后重试。';
    });
})();
