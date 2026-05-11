const conceptTemplates = [
  ['陪伴叙事', '把角色最有记忆点的动作转译为日常陪伴场景，强调情绪价值。'],
  ['社交出片', '用高识别度图形与大胆留白形成拍照传播点，适合小红书式分享。'],
  ['收藏系列', '把角色设定拆成可连续化的系列元素，方便后续扩展套装。']
];

export function identifyIpFromImage(name) {
  if (process.env.LLM_API_KEY) {
    // TODO: Replace this mock branch with a real server-side LLM call.
  }

  return {
    description: `${name || '该角色'}拥有鲜明轮廓与亲和表情，适合延展成治愈陪伴、礼赠和收藏型周边。`,
    characterFeatures: '大面积圆润造型、清晰面部表情、标志性配饰、适合做图案化重复元素。',
    primaryColors: ['奶油白', '蜜桃粉', '浅紫'],
    styleTags: ['可爱', '治愈', '轻潮流'],
    targetUsers: '年轻女生、亲子家庭、二次元用户',
    fixedPrompt: '保留角色核心轮廓、标志性配饰与主色调，输出干净商业插画风，避免复杂背景抢主体。'
  };
}

export function generateProductDesigns(ip, input) {
  if (process.env.LLM_API_KEY) {
    // TODO: Replace with real LLM generation, keeping the response schema identical to the frontend fields.
  }

  return conceptTemplates.map(([label, concept], index) => {
    const seriesName = ['云朵日常', '高光出街', '惊喜收藏'][index];
    const craft = input.category === '盲盒公仔'
      ? 'PVC 搪胶、局部移印、隐藏款异色涂装'
      : input.category === 'T 恤'
        ? '精梳棉、数码直喷、局部植绒或夜光油墨'
        : input.category === '亚克力立牌'
          ? '双层亚克力、局部镭射、透明底座'
          : '高清 UV、局部滴胶、磨砂或镭射表面';
    const price = input.category === '盲盒公仔'
      ? '79-129 元'
      : input.category === 'T 恤'
        ? '99-169 元'
        : input.category === '抱枕'
          ? '69-119 元'
          : '39-89 元';

    return {
      ipId: ip.id,
      ipName: ip.name,
      category: input.category,
      targetAudience: input.targetAudience,
      style: input.style,
      status: '待筛选',
      productName: `${ip.name}${seriesName}${input.category}`,
      designConcept: `${label}：${concept}${input.extraRequirements ? ` 补充需求融合：${input.extraRequirements}。` : ''}`,
      appearanceDescription: `以 ${ip.primaryColors.join('、')} 为主色，突出 ${ip.characterFeatures}；在${input.category}上采用${input.style}构图，兼顾 ${input.targetAudience} 的审美偏好。`,
      usageScenario: `${input.targetAudience} 的日常通勤、上学上班、礼赠、社交拍照与 IP 收藏场景。`,
      sellingPoints: `高辨识 IP 元素、${input.style}情绪价值、适合系列化复购，可作为投票验证款快速打样。`,
      suggestedCraft: craft,
      suggestedPriceRange: price,
      imagePrompt: `Commercial product render of ${input.category}, featuring IP character ${ip.name}. ${ip.fixedPrompt}. Style: ${input.style}, audience: ${input.targetAudience}, colors: ${ip.primaryColors.join(', ')}, clean modern AI merchandising concept.`
    };
  });
}
