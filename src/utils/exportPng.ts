import { toPng } from 'html-to-image';

let cachedFontEmbedCssPromise: Promise<string> | null = null;

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function inlineCssFontUrls(cssText: string, baseHref?: string): Promise<string> {
  const urlMatches = Array.from(cssText.matchAll(/url\(([^)]+)\)/g));
  if (urlMatches.length === 0) return cssText;

  let result = cssText;
  const seen = new Map<string, string>();

  for (const match of urlMatches) {
    const rawToken = match[1].trim().replace(/^["']|["']$/g, '');
    if (!rawToken || rawToken.startsWith('data:')) continue;

    let resolvedUrl = rawToken;
    try {
      resolvedUrl = baseHref ? new URL(rawToken, baseHref).href : rawToken;
    } catch {
      continue;
    }

    if (seen.has(match[0])) {
      result = result.split(match[0]).join(`url("${seen.get(match[0])}")`);
      continue;
    }

    try {
      const res = await fetch(resolvedUrl, { mode: 'cors' });
      if (!res.ok) continue;
      const blob = await res.blob();
      const dataUrl = await blobToDataUrl(blob);
      seen.set(match[0], dataUrl);
      result = result.split(match[0]).join(`url("${dataUrl}")`);
    } catch {
      // Ignore unreachable external font asset
    }
  }

  return result;
}

async function buildEmbeddedFontCss(): Promise<string> {
  const chunks: string[] = [];

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSFontFaceRule) {
          const inlined = await inlineCssFontUrls(
            rule.cssText,
            sheet.href ?? window.location.href
          );
          chunks.push(inlined);
        }
      }
    } catch {
      if (sheet.href && sheet.href.includes('fonts.googleapis.com')) {
        try {
          const res = await fetch(sheet.href, { mode: 'cors' });
          if (res.ok) {
            const rawCss = await res.text();
            const inlined = await inlineCssFontUrls(rawCss, sheet.href);
            chunks.push(inlined);
          }
        } catch {
          // Ignore network errors
        }
      }
    }
  }

  return chunks.join('\n');
}

function getEmbeddedFontCss(): Promise<string> {
  if (!cachedFontEmbedCssPromise) {
    cachedFontEmbedCssPromise = buildEmbeddedFontCss().then((css) => {
      if (!css) {
        cachedFontEmbedCssPromise = null;
      }
      return css;
    });
  }
  return cachedFontEmbedCssPromise;
}

export async function exportReportAsPng(
  sourceElement: HTMLElement,
  fileName: string
): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const fontEmbedCSS = await getEmbeddedFontCss();

  // Zero-height clipped host at (0, 0) keeps the layout invisible on screen
  // while the inner exportRoot stays at static (0, 0) with width=1400px so toPng captures it at origin.
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '0';
  host.style.top = '0';
  host.style.width = '1400px';
  host.style.height = '0';
  host.style.overflow = 'hidden';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';

  const exportRoot = document.createElement('div');
  exportRoot.style.width = '1400px';
  exportRoot.style.padding = '20px';
  exportRoot.style.backgroundColor = '#F4F7FB';
  exportRoot.style.boxSizing = 'border-box';

  const cloned = sourceElement.cloneNode(true) as HTMLElement;
  cloned.style.width = '100%';

  // Remove hidden-on-export and print-excluded elements completely
  cloned.querySelectorAll('.no-print, .no-png-export').forEach((el) => el.remove());

  // Expand horizontally scrollable wrappers so all table columns appear without clipping
  cloned.querySelectorAll<HTMLElement>('.overflow-x-auto').forEach((el) => {
    el.style.overflow = 'visible';
  });

  exportRoot.appendChild(cloned);
  host.appendChild(exportRoot);
  document.body.appendChild(host);

  try {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    const width = 1400;
    const height = Math.ceil(exportRoot.scrollHeight);
    const maxDim = Math.max(width, height, 1);
    const pixelRatio = maxDim * 2 > 14000 ? 1 : 2;

    const dataUrl = await toPng(exportRoot, {
      width,
      height,
      pixelRatio,
      backgroundColor: '#F4F7FB',
      fontEmbedCSS,
      skipFonts: !fontEmbedCSS,
      style: {
        margin: '0',
        transform: 'none',
      },
    });

    const link = document.createElement('a');
    link.download = fileName;
    link.href = dataUrl;
    link.click();
  } finally {
    document.body.removeChild(host);
  }
}
