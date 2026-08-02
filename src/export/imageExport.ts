import html2canvas from 'html2canvas';

export async function captureElementCanvas(element: HTMLElement, background: string): Promise<HTMLCanvasElement> {
  return html2canvas(element, {
    backgroundColor: background,
    scale: 2,
    useCORS: true,
    logging: false,
  });
}

function downloadCanvas(canvas: HTMLCanvasElement, fileName: string, mime: 'image/png' | 'image/jpeg') {
  const url = canvas.toDataURL(mime, 0.95);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function exportElementAsImage(
  element: HTMLElement,
  fileName: string,
  format: 'png' | 'jpg',
  isDark: boolean
) {
  const canvas = await captureElementCanvas(element, isDark ? '#0C1D26' : '#F7F9F9');
  downloadCanvas(canvas, fileName, format === 'png' ? 'image/png' : 'image/jpeg');
}
