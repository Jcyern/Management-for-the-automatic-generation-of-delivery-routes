const PDF_MARGIN_MM = 10;

function withPdfExtension(filename: string): string {
  return filename.toLowerCase().endsWith('.pdf')
    ? filename
    : `${filename}.pdf`;
}

function pdfBackgroundColor(): string {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-surface')
    .trim();

  return value || '#ffffff';
}

/**
 * Captures a rendered report element and downloads it as a paginated PDF.
 *
 * The element is rasterized at high resolution with `html2canvas`, then each
 * page slice is placed into an A4 document with margins and automatic
 * orientation based on the captured width and height.
 *
 * @param elementId Identifier of the report container to capture.
 * @param filename Desired PDF filename. `.pdf` is appended when missing.
 * @returns A promise that resolves after the PDF download starts.
 * @throws Error when the element does not exist or the PDF cannot be prepared.
 */
export async function exportToPdf(
  elementId: string,
  filename: string,
): Promise<void> {
  const element = document.getElementById(elementId);

  if (!element) {
    throw new Error('No se encontró el contenido del reporte para exportar.');
  }

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  const canvas = await html2canvas(element, {
    backgroundColor: pdfBackgroundColor(),
    scale: 2,
    useCORS: true,
    logging: false,
  });

  const pdf = new jsPDF({
    orientation: canvas.width >= canvas.height ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PDF_MARGIN_MM * 2;
  const contentHeight = pageHeight - PDF_MARGIN_MM * 2;
  const pageSliceHeightPx = Math.max(
    1,
    Math.floor((canvas.width * contentHeight) / contentWidth),
  );
  const imageData = canvas.toDataURL('image/png');

  if (canvas.height <= pageSliceHeightPx) {
    const renderedHeight = (canvas.height * contentWidth) / canvas.width;
    pdf.addImage(
      imageData,
      'PNG',
      PDF_MARGIN_MM,
      PDF_MARGIN_MM,
      contentWidth,
      renderedHeight,
    );
  } else {
    let offsetY = 0;
    let pageIndex = 0;

    while (offsetY < canvas.height) {
      const sliceHeight = Math.min(
        pageSliceHeightPx,
        canvas.height - offsetY,
      );
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sliceHeight;

      const context = pageCanvas.getContext('2d');

      if (!context) {
        throw new Error('No se pudo preparar el contenido del PDF.');
      }

      context.drawImage(
        canvas,
        0,
        offsetY,
        canvas.width,
        sliceHeight,
        0,
        0,
        canvas.width,
        sliceHeight,
      );

      if (pageIndex > 0) pdf.addPage();

      pdf.addImage(
        pageCanvas.toDataURL('image/png'),
        'PNG',
        PDF_MARGIN_MM,
        PDF_MARGIN_MM,
        contentWidth,
        (sliceHeight * contentWidth) / canvas.width,
      );

      offsetY += sliceHeight;
      pageIndex += 1;
    }
  }

  pdf.save(withPdfExtension(filename));
}
