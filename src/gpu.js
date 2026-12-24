// What a WebGL renderer name says about the graphics chip behind it.
// weak: too slow for the full picture. integrated: part of the processor, so a PC may have a faster card as well.
export const identify = (raw) => {
  const software = /SwiftShader|Basic Render|llvmpipe|softpipe/i.test(raw);
  const weak = software || /Intel.*\bU?HD Graphics/i.test(raw) || /Radeon(\(TM\))? (610M|Vega \d+ (Mobile )?Graphics|Graphics)/i.test(raw);
  const integrated = weak || /Radeon(\(TM\))? \d{3}M\b/i.test(raw) || (/Intel/i.test(raw) && !/Arc(\(TM\))? [AB]\d/i.test(raw));
  // "ANGLE (AMD, AMD Radeon(TM) 610M (0x000013C0) Direct3D11 vs_5_0 ps_5_0, D3D11)" -> "AMD Radeon 610M"
  const name = (/^ANGLE \([^,]*, (.*)/.exec(raw)?.[1] ?? raw).replace(/\((TM|R)\)/gi, '').replace(/ ?(\(0x|Direct3D|\(|,).*$/, '').trim();
  return { name, software, weak, integrated };
};

// Advice for a Windows PC that is not using its best graphics, as [text, address to open, text].
export const advice = (gpu, agent) => {
  if (!/Windows/.test(agent) || !gpu.integrated) return null;
  if (gpu.software) return ['This browser is drawing without the graphics card, which is very slow. Turn on graphics acceleration in the browser settings, under System, and restart the browser.'];
  const why = `This browser is using the slower graphics built into the processor (${gpu.name}). If this PC also has a graphics card, `;
  const app = /Edg\//.test(agent) ? 'edge' : /Chrome\//.test(agent) ? 'chrome' : null;
  return app ? [`${why}open `, `${app}://flags/#force-high-performance-gpu`, ' in a new tab, choose Enabled and restart the browser.']
    : [`${why}open Windows Settings, System, Display, Graphics, set this browser to High performance and restart it.`];
};
