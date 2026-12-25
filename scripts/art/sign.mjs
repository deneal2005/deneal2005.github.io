// The markings stencilled on the wall: its number and its name, 第一防衛線, "first line of defence".
import { readFileSync } from 'node:fs';

const font = (path) => `data:font/woff2;base64,${readFileSync(new URL(`../../${path}`, import.meta.url)).toString('base64')}`;

export const SIGN = {
  width: 976,
  height: 1464,
  draw: `
    const latin = new FontFace('Archivo', 'url(${font('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')})', { weight: '100 900', stretch: '62% 125%' });
    const kanji = new FontFace('Noto', 'url(${font('src/assets/fonts/noto-sans-jp-900.woff2')})');
    for (const face of [latin, kanji]) document.fonts.add(await face.load());
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '800 condensed 1010px Archivo';
    ctx.fillText('01', w / 2, 800);
    ctx.fillRect(96, 872, w - 192, 20);
    ctx.font = '900 142px Noto';
    [...'第一防衛線'].forEach((c, i) => ctx.fillText(c, 96 + 71 + i * ((w - 192 - 142) / 4), 1056));
    // the bridges that hold a stencil together
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillRect(246, 0, 30, 860);
  `,
};
