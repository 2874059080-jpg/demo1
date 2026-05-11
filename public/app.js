import { imageTypes, ipTypes, productCategories, productStatuses, productStyles, targetAudiences } from '/shared/catalog.js';

const state = {
  page: 'dashboard',
  ips: [],
  designs: [],
  polls: [],
  stats: null,
  message: '',
  loading: false,
  ipForm: {
    name: '',
    type: '原创角色',
    imageUrl: '',
    description: '',
    characterFeatures: '',
    primaryColors: '奶油白、蜜桃粉、浅紫',
    styleTags: '可爱、治愈',
    targetUsers: '',
    fixedPrompt: ''
  },
  workspace: {
    ipId: '',
    category: productCategories[0],
    targetAudience: targetAudiences[0],
    style: productStyles[0],
    extraRequirements: '',
    generatedIds: [],
    selectedDesignId: '',
    imageType: imageTypes[0]
  },
  filters: { ipId: '', category: '', status: '' },
  pollForm: { title: '新品周边投票验证', selected: [], activePollId: '', voteDesignId: '', acceptablePrice: '', reason: '', hasPreorderIntent: true }
};

const navItems = [
  ['dashboard', '首页数据看板', '✦'],
  ['ips', 'IP 角色库', '◎'],
  ['workspace', '商品生成工作台', '⌘'],
  ['library', '款式库', '▣'],
  ['polls', '投票管理', '◐']
];

const app = document.querySelector('#app');
const escapeHtml = (value = '') => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
const splitTags = (value) => value.split(/[、,，]/).map((item) => item.trim()).filter(Boolean);
const latestImage = (design) => design?.images?.[0]?.url ?? 'https://placehold.co/640x480/f8fafc/64748b?text=Generate+Image';
const findDesign = (id) => state.designs.find((design) => design.id === id);

async function request(path, options = {}) {
  const response = await fetch(path, { headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) }, ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message ?? '请求失败');
  return data;
}

async function refreshAll() {
  const [ips, designs, polls, stats] = await Promise.all([
    request('/api/ips'),
    request('/api/designs'),
    request('/api/polls'),
    request('/api/dashboard')
  ]);
  state.ips = ips;
  state.designs = designs;
  state.polls = polls;
  state.stats = stats;
  if (!state.workspace.ipId && ips[0]) state.workspace.ipId = ips[0].id;
  if (!state.pollForm.activePollId && polls[0]) state.pollForm.activePollId = polls[0].id;
  if (!state.pollForm.selected.length) state.pollForm.selected = designs.slice(0, 2).map((design) => design.id);
}

async function runAction(successMessage, action) {
  state.loading = true;
  state.message = '';
  render();
  try {
    await action();
    await refreshAll();
    state.message = successMessage;
  } catch (error) {
    state.message = error.message;
  } finally {
    state.loading = false;
    render();
  }
}

function optionList(items, selected = '') {
  return items.map((item) => `<option value="${escapeHtml(item)}" ${item === selected ? 'selected' : ''}>${escapeHtml(item)}</option>`).join('');
}

function renderShell(content) {
  const nav = navItems.map(([key, label, icon]) => `<button class="${state.page === key ? 'active' : ''}" data-nav="${key}"><span>${icon}</span>${label}</button>`).join('');
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><div class="brand-mark">AI</div><div><strong>IP 衍生品设计</strong><span>MVP Workspace</span></div></div>
        <nav>${nav}</nav>
        <div class="sidebar-card"><b>Mock AI Services</b><p>LLM 与生图服务已在服务端封装，可通过环境变量接入真实 API。</p></div>
      </aside>
      <main class="main">
        <header class="topbar"><div><p class="eyebrow">AI Product Lab</p><h1>${navItems.find(([key]) => key === state.page)?.[1]}</h1></div><div class="status-pill">${state.loading ? 'AI 处理中…' : '演示环境已就绪'}</div></header>
        ${state.message ? `<div class="toast">${escapeHtml(state.message)}</div>` : ''}
        ${content}
      </main>
    </div>`;
}

function dashboardPage() {
  const stats = state.stats ?? { ipCount: 0, designCount: 0, votingDesignCount: 0, samplingDesignCount: 0, topDesigns: [] };
  const cards = [['IP 总数', stats.ipCount], ['商品方案总数', stats.designCount], ['投票中方案数', stats.votingDesignCount], ['待打样方案数', stats.samplingDesignCount]];
  return `
    <section class="page-grid">
      <div class="metric-grid">${cards.map(([label, value]) => `<div class="metric-card"><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>
      <div class="panel wide"><div class="section-title"><h2>投票 Top 5 商品方案</h2><p>按累计投票数排序，辅助判断首批打样优先级。</p></div>
        <div class="rank-list">${stats.topDesigns.map((design, index) => `<article class="rank-item"><span class="rank">#${index + 1}</span><img src="${latestImage(design)}" alt=""><div><b>${escapeHtml(design.productName)}</b><p>${escapeHtml(design.sellingPoints)}</p></div><strong>${design.votes} 票</strong></article>`).join('')}</div>
      </div>
    </section>`;
}

function ipLibraryPage() {
  const form = state.ipForm;
  return `
    <section class="two-column">
      <div class="panel"><div class="section-title"><h2>新增 IP 角色</h2><p>上传图片后可一键 mock AI 识别，也可手动补全字段。</p></div>
        <div class="form-grid">
          <label>IP 名称<input data-field="ipForm.name" value="${escapeHtml(form.name)}" placeholder="例如：毛毛星球 Momo" /></label>
          <label>IP 类型<select data-field="ipForm.type">${optionList(ipTypes, form.type)}</select></label>
          <label class="full">上传 IP 图片<input id="ip-file" type="file" accept="image/*" /></label>
          ${form.imageUrl ? `<img class="preview" src="${form.imageUrl}" alt="IP preview" />` : ''}
          <label class="full">角色描述<textarea data-field="ipForm.description">${escapeHtml(form.description)}</textarea></label>
          <label class="full">角色特征<textarea data-field="ipForm.characterFeatures">${escapeHtml(form.characterFeatures)}</textarea></label>
          <label>主色调<input data-field="ipForm.primaryColors" value="${escapeHtml(form.primaryColors)}" /></label>
          <label>风格标签<input data-field="ipForm.styleTags" value="${escapeHtml(form.styleTags)}" /></label>
          <label class="full">目标用户<input data-field="ipForm.targetUsers" value="${escapeHtml(form.targetUsers)}" /></label>
          <label class="full">固定 Prompt<textarea data-field="ipForm.fixedPrompt">${escapeHtml(form.fixedPrompt)}</textarea></label>
        </div>
        <div class="actions"><button class="secondary" id="identify-ip">AI 识别 / 填充</button><button id="save-ip">保存 IP</button></div>
      </div>
      <div class="card-list">${state.ips.map((ip) => `<article class="ip-card"><img src="${ip.imageUrl}" alt=""><div><span>${escapeHtml(ip.type)}</span><h3>${escapeHtml(ip.name)}</h3><p>${escapeHtml(ip.description)}</p><small>${escapeHtml(ip.styleTags.join(' · '))}</small></div></article>`).join('')}</div>
    </section>`;
}

function designCard(design, selected = false) {
  return `<article class="design-card ${selected ? 'selected' : ''}" data-select-design="${design.id}">
    <div class="badge-row"><span>${escapeHtml(design.category)}</span><span>${escapeHtml(design.status)}</span></div><h3>${escapeHtml(design.productName)}</h3><p>${escapeHtml(design.designConcept)}</p>
    <ul><li><b>外观：</b>${escapeHtml(design.appearanceDescription)}</li><li><b>场景：</b>${escapeHtml(design.usageScenario)}</li><li><b>卖点：</b>${escapeHtml(design.sellingPoints)}</li><li><b>工艺：</b>${escapeHtml(design.suggestedCraft)}</li><li><b>价格：</b>${escapeHtml(design.suggestedPriceRange)}</li></ul>
    <small>Prompt: ${escapeHtml(design.imagePrompt)}</small></article>`;
}

function workspacePage() {
  const workspace = state.workspace;
  const shownDesigns = workspace.generatedIds.length ? workspace.generatedIds.map(findDesign).filter(Boolean) : state.designs.slice(0, 3);
  const selectedDesign = findDesign(workspace.selectedDesignId) ?? shownDesigns[0];
  return `
    <section class="page-grid">
      <div class="panel"><div class="section-title"><h2>生成条件</h2><p>选择 IP、品类、人群与风格，输出 3 个设计方案。</p></div>
        <div class="form-grid">
          <label>选择 IP<select data-field="workspace.ipId">${state.ips.map((ip) => `<option value="${ip.id}" ${ip.id === workspace.ipId ? 'selected' : ''}>${escapeHtml(ip.name)}</option>`).join('')}</select></label>
          <label>商品品类<select data-field="workspace.category">${optionList(productCategories, workspace.category)}</select></label>
          <label>目标人群<select data-field="workspace.targetAudience">${optionList(targetAudiences, workspace.targetAudience)}</select></label>
          <label>商品风格<select data-field="workspace.style">${optionList(productStyles, workspace.style)}</select></label>
          <label class="full">补充需求<textarea data-field="workspace.extraRequirements" placeholder="例如：适合七夕限定、希望有镭射效果">${escapeHtml(workspace.extraRequirements)}</textarea></label>
        </div><button id="generate-designs">生成商品方案</button>
      </div>
      <div class="design-grid">${shownDesigns.map((design) => designCard(design, selectedDesign?.id === design.id)).join('')}</div>
      <div class="panel wide"><div class="section-title"><h2>商品效果图生成</h2><p>当前为 mock 占位图，后端已预留真实生图服务接入点。</p></div>
        <div class="image-lab"><select data-field="workspace.imageType">${optionList(imageTypes, workspace.imageType)}</select><button id="generate-image" ${selectedDesign ? '' : 'disabled'}>生成图片</button>${selectedDesign ? `<img src="${latestImage(selectedDesign)}" alt="">` : ''}</div>
      </div>
    </section>`;
}

function libraryPage() {
  const filters = state.filters;
  const visible = state.designs.filter((design) => (!filters.ipId || design.ipId === filters.ipId) && (!filters.category || design.category === filters.category) && (!filters.status || design.status === filters.status));
  return `
    <section class="page-grid"><div class="panel filter-bar">
      <select data-field="filters.ipId"><option value="">全部 IP</option>${state.ips.map((ip) => `<option value="${ip.id}" ${ip.id === filters.ipId ? 'selected' : ''}>${escapeHtml(ip.name)}</option>`).join('')}</select>
      <select data-field="filters.category"><option value="">全部品类</option>${optionList(productCategories, filters.category)}</select>
      <select data-field="filters.status"><option value="">全部状态</option>${optionList(productStatuses, filters.status)}</select>
    </div><div class="library-list">${visible.map((design) => `<article class="library-item"><img src="${latestImage(design)}" alt=""><div class="form-grid compact">
      <label>商品名称<input data-edit="${design.id}.productName" value="${escapeHtml(design.productName)}" /></label>
      <label>价格区间<input data-edit="${design.id}.suggestedPriceRange" value="${escapeHtml(design.suggestedPriceRange)}" /></label>
      <label class="full">卖点<textarea data-edit="${design.id}.sellingPoints">${escapeHtml(design.sellingPoints)}</textarea></label>
      <label>状态<select data-edit="${design.id}.status">${optionList(productStatuses, design.status)}</select></label>
      <div class="actions"><button data-save-design="${design.id}">保存编辑</button><button class="secondary" data-regenerate="${design.id}">重新生成</button></div></div></article>`).join('')}</div></section>`;
}

function pollsPage() {
  const form = state.pollForm;
  const activePoll = state.polls.find((poll) => poll.id === form.activePollId) ?? state.polls[0];
  const pollDesigns = activePoll ? activePoll.designIds.map(findDesign).filter(Boolean) : [];
  return `
    <section class="two-column"><div class="panel"><div class="section-title"><h2>创建投票</h2><p>选择多个商品方案，自动生成投票页。</p></div>
      <label>投票标题<input data-field="pollForm.title" value="${escapeHtml(form.title)}" /></label>
      <div class="check-list">${state.designs.map((design) => `<label><input type="checkbox" data-poll-check="${design.id}" ${form.selected.includes(design.id) ? 'checked' : ''} />${escapeHtml(design.productName)}<span>${escapeHtml(design.suggestedPriceRange)}</span></label>`).join('')}</div>
      <button id="create-poll">创建投票页</button><div class="section-title spaced"><h2>后台统计</h2></div>
      ${state.polls.map((poll) => `<div class="poll-stat"><b>${escapeHtml(poll.title)}</b>${poll.options.map((option) => `<p>${escapeHtml(findDesign(option.designId)?.productName ?? '未知方案')}：${option.votes} 票 / ${option.preorderIntentCount} 个预购意向</p>`).join('')}</div>`).join('')}
    </div><div class="panel poll-page"><div class="section-title"><h2>${escapeHtml(activePoll?.title ?? '投票页预览')}</h2><p>用户选择“最想买的一款”，并填写价格和理由。</p></div>
      <select data-field="pollForm.activePollId">${state.polls.map((poll) => `<option value="${poll.id}" ${poll.id === activePoll?.id ? 'selected' : ''}>${escapeHtml(poll.title)}</option>`).join('')}</select>
      <div class="poll-options">${pollDesigns.map((design) => `<label class="poll-option"><input type="radio" name="vote" data-vote-design="${design.id}" ${form.voteDesignId === design.id ? 'checked' : ''} /><img src="${latestImage(design)}" alt=""><b>${escapeHtml(design.productName)}</b><p>${escapeHtml(design.sellingPoints)}</p><span>${escapeHtml(design.suggestedPriceRange)}</span></label>`).join('')}</div>
      <label>可接受价格<input data-field="pollForm.acceptablePrice" value="${escapeHtml(form.acceptablePrice)}" placeholder="例如：69 元以内" /></label>
      <label>购买理由<textarea data-field="pollForm.reason">${escapeHtml(form.reason)}</textarea></label>
      <label class="inline"><input type="checkbox" data-field="pollForm.hasPreorderIntent" ${form.hasPreorderIntent ? 'checked' : ''} />有预购意向</label>
      <button id="submit-vote" ${activePoll && form.voteDesignId ? '' : 'disabled'}>提交投票</button>
    </div></section>`;
}

function render() {
  const pages = { dashboard: dashboardPage, ips: ipLibraryPage, workspace: workspacePage, library: libraryPage, polls: pollsPage };
  renderShell(pages[state.page]());
}

function setNested(path, value) {
  const [group, key] = path.split('.');
  state[group][key] = value;
}

document.addEventListener('input', (event) => {
  const target = event.target;
  if (target.matches('[data-field]')) setNested(target.dataset.field, target.type === 'checkbox' ? target.checked : target.value);
  if (target.matches('[data-edit]')) {
    const [id, field] = target.dataset.edit.split('.');
    const design = findDesign(id);
    if (design) design[field] = target.value;
  }
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (target.matches('[data-field]')) {
    setNested(target.dataset.field, target.type === 'checkbox' ? target.checked : target.value);
    render();
  }
  if (target.id === 'ip-file' && target.files?.[0]) {
    const reader = new FileReader();
    reader.onload = () => { state.ipForm.imageUrl = String(reader.result); render(); };
    reader.readAsDataURL(target.files[0]);
  }
  if (target.matches('[data-edit]')) {
    const [id, field] = target.dataset.edit.split('.');
    const design = findDesign(id);
    if (design) design[field] = target.value;
  }
  if (target.matches('[data-poll-check]')) {
    const id = target.dataset.pollCheck;
    state.pollForm.selected = target.checked ? [...state.pollForm.selected, id] : state.pollForm.selected.filter((item) => item !== id);
  }
  if (target.matches('[data-vote-design]')) {
    state.pollForm.voteDesignId = target.dataset.voteDesign;
    render();
  }
});

document.addEventListener('click', (event) => {
  const target = event.target.closest('button, [data-select-design]');
  if (!target) return;
  if (target.dataset.nav) { state.page = target.dataset.nav; render(); return; }
  if (target.dataset.selectDesign) { state.workspace.selectedDesignId = target.dataset.selectDesign; render(); return; }
  if (target.id === 'identify-ip') runAction('AI 已识别角色特征', async () => {
    const identified = await request('/api/ips/identify', { method: 'POST', body: JSON.stringify({ name: state.ipForm.name, imageDataUrl: state.ipForm.imageUrl }) });
    state.ipForm = { ...state.ipForm, ...identified, primaryColors: identified.primaryColors?.join('、') ?? state.ipForm.primaryColors, styleTags: identified.styleTags?.join('、') ?? state.ipForm.styleTags };
  });
  if (target.id === 'save-ip') runAction('IP 已保存到角色库', async () => {
    await request('/api/ips', { method: 'POST', body: JSON.stringify({ ...state.ipForm, primaryColors: splitTags(state.ipForm.primaryColors), styleTags: splitTags(state.ipForm.styleTags) }) });
    state.ipForm = { name: '', type: '原创角色', imageUrl: '', description: '', characterFeatures: '', primaryColors: '奶油白、蜜桃粉、浅紫', styleTags: '可爱、治愈', targetUsers: '', fixedPrompt: '' };
  });
  if (target.id === 'generate-designs') runAction('已生成 3 个商品设计方案并保存到款式库', async () => {
    const result = await request('/api/designs/generate', { method: 'POST', body: JSON.stringify(state.workspace) });
    state.workspace.generatedIds = result.map((design) => design.id);
    state.workspace.selectedDesignId = result[0]?.id ?? '';
  });
  if (target.id === 'generate-image') runAction('商品效果图已生成并保存', async () => {
    const id = state.workspace.selectedDesignId || state.workspace.generatedIds[0] || state.designs[0]?.id;
    await request(`/api/designs/${id}/images`, { method: 'POST', body: JSON.stringify({ imageType: state.workspace.imageType }) });
  });
  if (target.dataset.saveDesign) runAction('款式信息已更新', async () => {
    const design = findDesign(target.dataset.saveDesign);
    await request(`/api/designs/${design.id}`, { method: 'PATCH', body: JSON.stringify({ productName: design.productName, sellingPoints: design.sellingPoints, suggestedPriceRange: design.suggestedPriceRange, status: design.status }) });
  });
  if (target.dataset.regenerate) runAction('已重新生成方案', async () => request(`/api/designs/${target.dataset.regenerate}/regenerate`, { method: 'POST' }));
  if (target.id === 'create-poll') runAction('投票页已创建', async () => {
    const poll = await request('/api/polls', { method: 'POST', body: JSON.stringify({ title: state.pollForm.title, designIds: state.pollForm.selected }) });
    state.pollForm.activePollId = poll.id;
  });
  if (target.id === 'submit-vote') runAction('投票已提交，统计已更新', async () => {
    await request(`/api/polls/${state.pollForm.activePollId}/vote`, { method: 'POST', body: JSON.stringify({ designId: state.pollForm.voteDesignId, acceptablePrice: state.pollForm.acceptablePrice, reason: state.pollForm.reason, hasPreorderIntent: state.pollForm.hasPreorderIntent }) });
  });
});

await refreshAll();
render();
