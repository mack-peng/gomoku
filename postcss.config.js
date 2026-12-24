import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const gridGapFallback = () => ({
  postcssPlugin: 'grid-gap-fallback',
  Declaration(decl) {
    if (decl.prop === 'gap') decl.cloneBefore({ prop: 'grid-gap' });
    else if (decl.prop === 'column-gap') decl.cloneBefore({ prop: 'grid-column-gap' });
    else if (decl.prop === 'row-gap') decl.cloneBefore({ prop: 'grid-row-gap' });
  },
});
gridGapFallback.postcss = true;

const legacyRgb = () => ({
  postcssPlugin: 'legacy-rgb',
  Declaration(decl) {
    if (!decl.value.includes('rgb(')) return;
    const next = decl.value.replace(
      /rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\/\s*(var\([^)]*\)|[^)]+)\)/g,
      (_, r, g, b, a) => `rgba(${r}, ${g}, ${b}, ${String(a).trim()})`
    );
    if (next !== decl.value) decl.value = next;
  },
});
legacyRgb.postcss = true;

export default {
  plugins: [tailwindcss(), gridGapFallback(), legacyRgb(), autoprefixer()],
};
