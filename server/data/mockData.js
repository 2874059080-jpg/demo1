import { productStatuses } from '../../shared/catalog.js';

const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();

export const ipCharacters = [
  {
    id: 'ip-momo',
    name: '毛毛星球 Momo',
    type: '品牌吉祥物',
    imageUrl: 'https://placehold.co/560x420/ffe7f2/7c3aed?text=Momo+IP',
    description: '圆滚滚的粉色治愈系星球兔，性格温暖、好奇，适合做陪伴型周边。',
    characterFeatures: '长耳朵、星星腮红、软萌圆形身体、小背包、爱收集云朵。',
    primaryColors: ['蜜桃粉', '奶油白', '星云紫'],
    styleTags: ['可爱', '治愈', '少女感'],
    targetUsers: '年轻女生、亲子家庭、办公人群',
    fixedPrompt: '保持粉色星球兔轮廓、星星腮红、温柔治愈表情，避免改变核心角色识别点。',
    createdAt: now()
  }
];

export const designs = [
  {
    id: 'design-momo-case',
    ipId: 'ip-momo',
    ipName: '毛毛星球 Momo',
    category: '手机壳',
    targetAudience: '年轻女生',
    style: '治愈',
    status: '投票中',
    productName: 'Momo 云朵拥抱手机壳',
    designConcept: '把 Momo 抱着云朵入睡的画面做成每日陪伴感手机壳。',
    appearanceDescription: '半透明奶油白壳体，中央为 Momo 浮雕，四角点缀星星与云朵。',
    usageScenario: '通勤、上课、办公室桌面拍照与礼物赠送。',
    sellingPoints: '软萌治愈、高辨识 IP、镜面自拍友好、适合社交分享。',
    suggestedCraft: 'TPU 半透壳、局部 UV、微浮雕滴胶。',
    suggestedPriceRange: '59-89 元',
    imagePrompt: 'A cute translucent phone case featuring a pink bunny planet mascot hugging clouds, soft studio lighting, premium product render.',
    images: [
      {
        id: 'img-momo-case-cover',
        type: '投票封面图',
        url: 'https://placehold.co/720x540/fff1f7/7c3aed?text=Momo+Phone+Case',
        prompt: '投票封面图：Momo 云朵拥抱手机壳，柔和粉白背景，突出商品正面。',
        createdAt: now()
      }
    ],
    createdAt: now(),
    updatedAt: now()
  }
];

export const polls = [
  {
    id: 'poll-momo-launch',
    title: 'Momo 首批周边你最想买哪款？',
    designIds: ['design-momo-case'],
    options: [
      { designId: 'design-momo-case', votes: 18, preorderIntentCount: 11, feedback: ['颜色很治愈，价格在 69 元以内会买', '希望出 MagSafe 版本'] }
    ],
    createdAt: now()
  }
];

export function addIpCharacter(payload) {
  const character = { ...payload, id: id(), createdAt: now() };
  ipCharacters.unshift(character);
  return character;
}

export function addDesigns(generatedDesigns) {
  const created = generatedDesigns.map((design) => ({ ...design, id: id(), images: [], createdAt: now(), updatedAt: now() }));
  designs.unshift(...created);
  return created;
}

export function updateDesign(designId, patch) {
  const design = designs.find((item) => item.id === designId);
  if (!design) return undefined;
  Object.assign(design, patch, { updatedAt: now() });
  return design;
}

export function addProductImage(designId, type, url, prompt) {
  const design = designs.find((item) => item.id === designId);
  if (!design) return undefined;
  const image = { id: id(), type, url, prompt, createdAt: now() };
  design.images.unshift(image);
  design.updatedAt = now();
  return image;
}

export function createPoll(title, designIds) {
  const poll = {
    id: id(),
    title,
    designIds,
    options: designIds.map((designId) => ({ designId, votes: 0, preorderIntentCount: 0, feedback: [] })),
    createdAt: now()
  };
  polls.unshift(poll);
  designs.forEach((design) => {
    if (designIds.includes(design.id)) {
      design.status = '投票中';
      design.updatedAt = now();
    }
  });
  return poll;
}

export function submitVote(pollId, vote) {
  const poll = polls.find((item) => item.id === pollId);
  if (!poll) return undefined;
  const option = poll.options.find((item) => item.designId === vote.designId);
  if (!option) return undefined;
  option.votes += 1;
  if (vote.hasPreorderIntent) option.preorderIntentCount += 1;
  const feedback = [vote.acceptablePrice && `可接受价格：${vote.acceptablePrice}`, vote.reason && `理由：${vote.reason}`].filter(Boolean).join('；');
  if (feedback) option.feedback.unshift(feedback);
  return poll;
}

export function getDashboardStats() {
  const voteMap = new Map();
  polls.forEach((poll) => {
    poll.options.forEach((option) => {
      const previous = voteMap.get(option.designId) ?? { votes: 0, preorderIntentCount: 0 };
      voteMap.set(option.designId, { votes: previous.votes + option.votes, preorderIntentCount: previous.preorderIntentCount + option.preorderIntentCount });
    });
  });

  return {
    ipCount: ipCharacters.length,
    designCount: designs.length,
    votingDesignCount: designs.filter((design) => design.status === '投票中').length,
    samplingDesignCount: designs.filter((design) => design.status === '待打样').length,
    topDesigns: designs
      .map((design) => ({ ...design, ...(voteMap.get(design.id) ?? { votes: 0, preorderIntentCount: 0 }) }))
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 5)
  };
}

export function replaceDesign(designId, replacement) {
  const index = designs.findIndex((design) => design.id === designId);
  if (index < 0) return undefined;
  designs[index] = replacement;
  return replacement;
}

export function normalizeStatus(value) {
  return productStatuses.find((status) => status === value);
}
