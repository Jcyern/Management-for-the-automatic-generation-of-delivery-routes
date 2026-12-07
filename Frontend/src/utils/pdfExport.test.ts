import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exportToPdf } from './pdfExport';

const { addImage, addPage, save, jsPDFMock, html2canvasMock } =
  vi.hoisted(() => {
    const addImage = vi.fn();
    const addPage = vi.fn();
    const save = vi.fn();
    const jsPDFMock = vi.fn(function () {
      return {
        internal: {
          pageSize: {
            getWidth: () => 210,
            getHeight: () => 297,
          },
        },
        addImage,
        addPage,
        save,
      };
    });
    const html2canvasMock = vi.fn();

    return { addImage, addPage, save, jsPDFMock, html2canvasMock };
  });

vi.mock('html2canvas', () => ({ default: html2canvasMock }));
vi.mock('jspdf', () => ({ jsPDF: jsPDFMock }));

function fakeCanvas(width: number, height: number): HTMLCanvasElement {
  return {
    width,
    height,
    toDataURL: vi.fn(() => 'data:image/png;base64,fake'),
  } as unknown as HTMLCanvasElement;
}

describe('exportToPdf', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '<div id="report"></div>';
  });

  it('captures the report element and saves a generated PDF', async () => {
    html2canvasMock.mockResolvedValue(fakeCanvas(800, 400));

    await exportToPdf('report', 'reporte-operacional');

    expect(html2canvasMock).toHaveBeenCalledWith(
      document.getElementById('report'),
      expect.objectContaining({
        scale: 2,
        useCORS: true,
        logging: false,
      }),
    );
    expect(jsPDFMock).toHaveBeenCalledWith({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });
    expect(addImage).toHaveBeenCalledWith(
      'data:image/png;base64,fake',
      'PNG',
      10,
      10,
      190,
      95,
    );
    expect(addPage).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledWith('reporte-operacional.pdf');
  });

  it('rejects when the report element does not exist', async () => {
    await expect(exportToPdf('missing', 'reporte')).rejects.toThrow(
      'No se encontró',
    );
  });
});
