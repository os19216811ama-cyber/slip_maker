import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'

const ink = '2A2634'
const muted = '777180'
const purple = '7045D6'
const light = 'EEEAF8'
const border = 'E5E1EC'

function paragraph(text, { run = {}, ...options } = {}) {
  return new Paragraph({
    spacing: { before: 0, after: 0 },
    ...options,
    children: [new TextRun({ text, ...run })],
  })
}

function line(label, value, width = 9000) {
  return new TableRow({
    children: [
      new TableCell({
        width: { size: 2450, type: WidthType.DXA },
        margins: { top: 100, bottom: 100, left: 140, right: 100 },
        children: [paragraph(label.toUpperCase(), { run: { bold: true, color: muted, size: 16 } })],
      }),
      new TableCell({
        width: { size: width - 2450, type: WidthType.DXA },
        margins: { top: 100, bottom: 100, left: 100, right: 140 },
        children: [paragraph(value, { run: { color: ink, size: 19 } })],
      }),
    ],
  })
}

export async function createSlipDocument(slip) {
  const monthLabel = new Date(`${slip.maintenance_month}T12:00:00Z`).toLocaleDateString('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const dateLabel = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  })
  const serialLabel = `S-${String(slip.serial_no).padStart(5, '0')}`
  const tableBorders = {
    top: { style: BorderStyle.SINGLE, size: 2, color: border },
    bottom: { style: BorderStyle.SINGLE, size: 2, color: border },
    left: { style: BorderStyle.SINGLE, size: 2, color: border },
    right: { style: BorderStyle.SINGLE, size: 2, color: border },
    insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: border },
    insideVertical: { style: BorderStyle.NONE, size: 0, color: border },
  }

  const details = new Table({
    width: { size: 9000, type: WidthType.DXA },
    columnWidths: [2450, 6550],
    borders: tableBorders,
    rows: [
      line('Received from', slip.resident_name),
      line('Flat number', slip.flat_number),
      line('Maintenance month', monthLabel),
    ],
  })

  const serviceRows = slip.items.map((item, index) => new TableRow({
    children: [
      new TableCell({
        width: { size: 750, type: WidthType.DXA },
        margins: { top: 85, bottom: 85, left: 140, right: 80 },
        children: [paragraph(String(index + 1).padStart(2, '0'), { run: { color: purple, bold: true, size: 16 } })],
      }),
      new TableCell({
        width: { size: 8250, type: WidthType.DXA },
        margins: { top: 85, bottom: 85, left: 100, right: 140 },
        children: [paragraph(item, { run: { color: ink, size: 18 } })],
      }),
    ],
  }))
  const services = new Table({
    width: { size: 9000, type: WidthType.DXA },
    columnWidths: [750, 8250],
    borders: tableBorders,
    rows: serviceRows,
  })

  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 55 },
      children: [new TextRun({ text: 'Falak Arcade Resident Association', bold: true, size: 34, color: ink, font: 'Arial' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 170 },
      children: [new TextRun({ text: '90/1A, Depot Line, M.A. Jinnah Road, Karachi', size: 17, color: muted, font: 'Arial' })],
    }),
    new Table({
      width: { size: 9000, type: WidthType.DXA },
      columnWidths: [4500, 4500],
      borders: {
        top: { style: BorderStyle.NONE, size: 0, color: border },
        bottom: { style: BorderStyle.NONE, size: 0, color: border },
        left: { style: BorderStyle.NONE, size: 0, color: border },
        right: { style: BorderStyle.NONE, size: 0, color: border },
        insideHorizontal: { style: BorderStyle.NONE, size: 0, color: border },
        insideVertical: { style: BorderStyle.NONE, size: 0, color: border },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 4500, type: WidthType.DXA },
              shading: { fill: light },
              margins: { top: 80, bottom: 80, left: 130, right: 80 },
              children: [paragraph(`RECEIPT  ${serialLabel}`, { run: { bold: true, color: purple, size: 17 } })],
            }),
            new TableCell({
              width: { size: 4500, type: WidthType.DXA },
              shading: { fill: light },
              margins: { top: 80, bottom: 80, left: 80, right: 130 },
              children: [new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 0, after: 0 },
                children: [new TextRun({ text: `DATE  ${dateLabel}`, bold: true, color: purple, size: 17 })],
              })],
            }),
          ],
        }),
      ],
    }),
    paragraph('', { spacing: { after: 120 } }),
    details,
    paragraph('MAINTENANCE COMPLETED', {
      spacing: { before: 190, after: 85 },
      run: { bold: true, color: purple, size: 16 },
    }),
    services,
  ]

  if (slip.amount !== null) {
    children.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 145, after: 0 },
      children: [
        new TextRun({ text: 'AMOUNT RECEIVED   ', bold: true, color: muted, size: 16 }),
        new TextRun({ text: `Rs. ${Number(slip.amount).toLocaleString('en-PK', { minimumFractionDigits: 2 })}`, bold: true, color: ink, size: 21 }),
      ],
    }))
  }

  children.push(
    paragraph('Received with thanks for the maintenance listed above.', {
      spacing: { before: 170, after: 120 },
      run: { italics: true, color: muted, size: 16 },
    }),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 90, after: 0 },
      children: [
        new TextRun({ text: '________________________\n', color: muted, size: 18 }),
        new TextRun({ text: 'Administrator', color: muted, size: 15 }),
      ],
    }),
  )

  const document = new Document({
    creator: 'Maintenance Slip Maker',
    title: `Maintenance receipt ${serialLabel}`,
    description: 'Maintenance receipt generated by Maintenance Slip Maker.',
    sections: [{
      properties: {
        page: {
          size: { width: 10800, height: 10080 },
          margin: { top: 520, right: 900, bottom: 520, left: 900 },
        },
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: `Maintenance Slip Maker  ·  ${serialLabel}`, size: 14, color: 'AAA5B3' })],
          })],
        }),
      },
      children,
    }],
  })

  return Packer.toBuffer(document)
}
