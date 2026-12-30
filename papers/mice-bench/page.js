function mount(root, api) {
  const copy = (en, zh) => String(api.lang || '').toLowerCase().startsWith('zh') ? zh : en;
  const tasks = {
    create: {
      count: '1,872 cases · 120 combinations',
      countZh: '1,872 个案例 · 120 种组合',
      title: 'Create a new image from multiple references',
      titleZh: '从多张参考图像创作新图像',
      description: 'Given 2–7 reference images and a text prompt, the model must combine concepts from different references into a single generated image.',
      descriptionZh: '模型接收 2–7 张参考图像和文本提示，需要将来自不同参考图的概念融合到一张生成图像中。',
      points: [['120 concept combinations', '120 种概念组合'], ['2–7 reference images', '2–7 张参考图像'], ['Multi-concept constraint composition', '多概念约束融合']],
      alt: 'Creation: reference montage and seven model outputs',
      altZh: '创作任务：参考图与七种模型输出',
      caption: 'Creation row of the official qualitative comparison: references followed by seven model outputs.',
      captionZh: '官方定性对比图的创作部分：第一列为参考图，后七列为模型输出。'
    },
    edit: {
      count: '1,247 cases · 22 atomic subtasks',
      countZh: '1,247 个案例 · 22 个原子子任务',
      title: 'Edit a target image with multiple references',
      titleZh: '结合多张参考图像编辑目标图像',
      description: 'Given a target image, 1–4 reference images and an editing instruction, the model performs local or global edits while respecting the requested concepts.',
      descriptionZh: '模型接收一张目标图像、1–4 张参考图像和编辑指令，在满足指定概念的同时完成局部或全局编辑。',
      points: [['22 atomic subtasks', '22 个原子子任务'], ['1–4 reference images + target', '目标图像 + 1–4 张参考图像'], ['Local and global editing', '局部与全局编辑']],
      alt: 'Editing: original target, three references and seven edited outputs',
      altZh: '编辑任务：目标图、三张参考图与七种模型输出',
      caption: 'Editing row of the official qualitative comparison: target and reference inputs followed by seven edited outputs.',
      captionZh: '官方定性对比图的编辑部分：第一列包含目标图和参考图，后七列为编辑结果。'
    }
  };

  const tabButtons = Array.from(root.querySelectorAll('.mb-tab'));
  const panel = root.querySelector('#mb-task-panel');
  const count = root.querySelector('#mb-task-count');
  const title = root.querySelector('#mb-task-title');
  const description = root.querySelector('#mb-task-description');
  const points = root.querySelector('#mb-task-points');
  const image = root.querySelector('#mb-task-image');
  const caption = root.querySelector('#mb-task-caption');
  const original = root.querySelector('#mb-task-original');
  const comparisonAsset = 'assets/create_results.png';
  const comparisonUrl = typeof api.asset === 'function'
    ? api.asset(comparisonAsset)
    : image?.src;

  function selectTask(key, focusPanel) {
    const item = tasks[key];
    if (!item || !panel) return;
    tabButtons.forEach(button => {
      const active = button.dataset.task === key;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    count.textContent = copy(item.count, item.countZh);
    title.textContent = copy(item.title, item.titleZh);
    description.textContent = copy(item.description, item.descriptionZh);
    points.replaceChildren(...item.points.map(([en, zh]) => {
      const li = document.createElement('li');
      li.textContent = copy(en, zh);
      return li;
    }));
    panel.dataset.task = key;
    panel.setAttribute('aria-labelledby', 'mb-tab-' + key);
    image.onerror = () => {
      image.classList.add('is-unavailable');
      caption.textContent = copy(
        'Image could not be loaded. Run “python atlas.py check mice-bench” and confirm this asset is listed.',
        '图片加载失败。请运行 “python atlas.py check mice-bench” 并确认该图片出现在资源列表中。'
      );
    };
    image.onload = () => image.classList.remove('is-unavailable');
    image.alt = copy(item.alt, item.altZh);
    // Both tabs display distinct rows of one registered official comparison image.
    // Preserve Atlas URL resolution; switch only the CSS crop, not the asset.
    caption.textContent = copy(item.caption, item.captionZh);
    if (comparisonUrl && image.src !== new URL(comparisonUrl, document.baseURI).href) {
      image.src = comparisonUrl;
    }
    if (original && comparisonUrl) original.href = comparisonUrl;
    if (image.complete && image.naturalWidth === 0 && image.getAttribute('src')) image.onerror();
    if (focusPanel) panel.focus({ preventScroll: true });
  }

  tabButtons.forEach((button, index) => {
    button.addEventListener('click', () => selectTask(button.dataset.task, false), { signal: api.signal });
    button.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + tabButtons.length) % tabButtons.length;
      tabButtons[next].focus();
      selectTask(tabButtons[next].dataset.task, false);
    }, { signal: api.signal });
  });
  selectTask('create', false);
  // Static image URLs have already been rewritten by Atlas. Open the same
  // original at full resolution instead of creating new cropped image files.
  const originalLinks = Array.from(root.querySelectorAll('.mb-readable')).map(figure => {
    const img = figure.querySelector('img');
    const link = document.createElement('a');
    link.className = 'mb-original';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.href = img.src;
    link.textContent = copy('View original figure ↗', '查看原图 ↗');
    figure.append(link);
    return link;
  });

  const citationButton = root.querySelector('#mb-copy-citation');
  const citation = root.querySelector('#mb-bibtex');
  const status = root.querySelector('#mb-copy-status');
  if (citationButton && citation) {
    citationButton.addEventListener('click', async () => {
      const value = citation.textContent;
      try {
        await navigator.clipboard.writeText(value);
        if (status) status.textContent = copy('BibTeX copied to clipboard.', 'BibTeX 已复制到剪贴板。');
      } catch (error) {
        if (status) status.textContent = copy('Clipboard access is unavailable. Select the BibTeX text above to copy it.', '当前无法访问剪贴板，请手动选中上方 BibTeX 文本进行复制。');
      }
    }, { signal: api.signal });
  }

  return {
    sync() {
      originalLinks.forEach(link => { link.textContent = copy('View original figure ↗', '查看原图 ↗'); });
      const selected = panel?.dataset.task || 'create';
      selectTask(selected, false);
      if (status) {
        status.textContent = copy('Copy this BibTeX entry to cite the work.', '可复制此 BibTeX 条目引用本文。');
      }
    },
    destroy() {
      // Event listeners are tied to api.signal and are removed by the host.
    }
  };
}
