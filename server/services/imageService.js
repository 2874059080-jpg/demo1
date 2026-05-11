const imageTypeHints = {
  白底商品图: 'clean white background product render',
  生活方式场景图: 'lifestyle scene with contextual props',
  包装图: 'premium retail package mockup',
  细节图: 'macro close-up details',
  投票封面图: 'campaign voting cover image'
};

export async function generateProductImage(design, imageType) {
  const prompt = `${design.imagePrompt}. Image type: ${imageTypeHints[imageType]}. Show product name: ${design.productName}.`;

  if (process.env.IMAGE_API_KEY) {
    // TODO: Call the real server-side image generation API here.
    // Keep IMAGE_API_KEY on the server only; never return it to the client.
  }

  const encodedTitle = encodeURIComponent(`${imageType}\n${design.productName}`);
  const color = imageType === '白底商品图' ? 'ffffff' : imageType === '生活方式场景图' ? 'eef2ff' : imageType === '包装图' ? 'fff7ed' : imageType === '细节图' ? 'f5f3ff' : 'fdf2f8';
  return {
    url: `https://placehold.co/900x680/${color}/312e81?text=${encodedTitle}`,
    prompt
  };
}
