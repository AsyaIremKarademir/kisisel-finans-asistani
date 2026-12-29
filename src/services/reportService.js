import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { getCategory } from '../constants/categories';
import { categoryTotals } from '../utils/summaryStats';
import { formatDay, formatMoney, formatMonth } from '../utils/money';

// Aylık bütçe özetini PDF'e çevirip telefonun paylaşım menüsünü açar.

// A4 boyutu (72 PPI)
const A4_WIDTH = 595;
const A4_HEIGHT = 842;

// Kullanıcının yazdığı metinler HTML içine güvenle yerleşsin diye özel karakterler kaçırılır.
function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function statBox(label, value, color) {
  return `
    <div class="stat">
      <div class="stat-label">${label}</div>
      <div class="stat-value" style="color:${color}">${formatMoney(value)}</div>
    </div>`;
}

function categorySection(summary) {
  const categories = categoryTotals(summary);
  if (categories.length === 0) return '';
  const rows = categories
    .map((c) => {
      const pct = summary.spentTotal ? (c.total / summary.spentTotal) * 100 : 0;
      return `
        <tr>
          <td><span class="dot" style="background:${c.color}"></span>${escapeHtml(c.label)}</td>
          <td class="bar-cell"><div class="bar"><div style="width:${pct.toFixed(1)}%;background:${c.color}"></div></div></td>
          <td class="num">%${Math.round(pct)}</td>
          <td class="num">${formatMoney(c.total)}</td>
        </tr>`;
    })
    .join('');
  return `
    <h2>Kategorilere göre harcama</h2>
    <table>${rows}</table>`;
}

function itemTable(title, items, emptyText, describe) {
  const body =
    items.length === 0
      ? `<tr><td colspan="3" class="muted">${emptyText}</td></tr>`
      : items
          .map((item) => {
            const { name, detail } = describe(item);
            return `
              <tr>
                <td>${escapeHtml(name)}</td>
                <td class="muted">${escapeHtml(detail)}</td>
                <td class="num">${formatMoney(item.amount)}</td>
              </tr>`;
          })
          .join('');
  return `
    <h2>${title}</h2>
    <table class="list">
      <thead><tr><th>Ad</th><th>Detay</th><th class="num">Tutar</th></tr></thead>
      <tbody>${body}</tbody>
    </table>`;
}

export function buildReportHtml(summary, { fullName } = {}) {
  const monthLabel = formatMonth(summary.month);
  const isOver = summary.remaining < 0;
  const createdAt = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<style>
  @page { margin: 32px; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif; color: #1c1c28; font-size: 12px; margin: 0; }
  .header { background: #7C5CFF; color: #fff; border-radius: 14px; padding: 20px 24px; }
  .header h1 { margin: 0; font-size: 22px; }
  .header p { margin: 4px 0 0; opacity: 0.85; }
  .stats { display: flex; gap: 10px; margin: 18px 0 6px; }
  .stat { flex: 1; border: 1px solid #e4e4ee; border-radius: 10px; padding: 10px 12px; }
  .stat-label { color: #6b6b80; font-size: 11px; }
  .stat-value { font-size: 15px; font-weight: 700; margin-top: 4px; }
  .note { margin: 10px 0 0; padding: 10px 12px; border-radius: 10px; background: ${isOver ? '#ffecee' : '#eafaf1'}; }
  h2 { font-size: 15px; margin: 22px 0 8px; }
  table { width: 100%; border-collapse: collapse; }
  td, th { padding: 7px 4px; border-bottom: 1px solid #eeeef4; text-align: left; vertical-align: middle; }
  th { color: #6b6b80; font-size: 11px; font-weight: 600; }
  .list th:first-child { width: 38%; }
  .num { text-align: right; white-space: nowrap; }
  .muted { color: #6b6b80; }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 8px; }
  .bar-cell { width: 40%; }
  .bar { height: 8px; background: #eeeef4; border-radius: 4px; overflow: hidden; }
  .bar div { height: 100%; }
  tr { page-break-inside: avoid; }
  .footer { margin-top: 28px; color: #9a9aae; font-size: 10px; text-align: center; }
</style>
</head>
<body>
  <div class="header">
    <h1>${monthLabel} Bütçe Raporu</h1>
    <p>${fullName ? `${escapeHtml(fullName)} · ` : ''}Oluşturulma: ${createdAt}</p>
  </div>

  <div class="stats">
    ${statBox('Aylık bütçe', summary.income, '#1c1c28')}
    ${statBox('Toplam harcama', summary.spentTotal, '#e0475a')}
    ${statBox('Birikime ayrılan', summary.savedTotal, '#1f9d57')}
    ${statBox('Kalan para', summary.remaining, isOver ? '#e0475a' : '#1f9d57')}
  </div>
  <div class="note">
    ${
      isOver
        ? `Bu ay bütçe <b>${formatMoney(-summary.remaining)}</b> aşıldı.`
        : `Bütçenin <b>%${summary.income > 0 ? Math.round((summary.spentTotal / summary.income) * 100) : 0}</b>'i harcandı.`
    }
  </div>

  ${categorySection(summary)}

  ${itemTable('Sabit giderler', summary.fixed, 'Sabit gider yok.', (f) => ({
    name: f.name,
    detail: f.dueDay ? `Her ayın ${f.dueDay}. günü` : getCategory(f.category).label,
  }))}

  ${
    summary.installments.length > 0
      ? itemTable('Taksitler', summary.installments, '', (t) => ({
          name: t.title,
          detail: `${t.isDownPayment ? 'Peşinat' : `${t.no}/${t.count}. taksit`} · ${getCategory(t.category).label}`,
        }))
      : ''
  }

  ${itemTable('Harcamalar', summary.expenses, 'Bu ay harcama girilmedi.', (e) => ({
    name: e.title,
    detail: `${formatDay(e.spentOn)} · ${getCategory(e.category).label}`,
  }))}

  <div class="footer">Finans Asistanı ile oluşturuldu</div>
</body>
</html>`;
}

// PDF'i oluşturur ve paylaşım menüsünü açar. Paylaşım desteklenmiyorsa hata fırlatır.
export async function shareMonthlyReport(summary, { fullName } = {}) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Bu cihazda paylaşım desteklenmiyor.');
  }
  // expo-print PDF'i paylaşım modülünün okuyamadığı bir klasöre yazabiliyor (Expo Go'da
  // "Not allowed to read file under given URL" hatası). Bu yüzden PDF içeriği base64 olarak
  // alınıp uygulamanın kendi önbellek klasörüne anlamlı bir adla yazılır ve oradan paylaşılır.
  const { base64 } = await Print.printToFileAsync({
    html: buildReportHtml(summary, { fullName }),
    width: A4_WIDTH,
    height: A4_HEIGHT,
    base64: true,
  });
  if (!base64) throw new Error('PDF oluşturulamadı.');

  const report = new File(Paths.cache, `Butce-Raporu-${summary.month}.pdf`);
  if (report.exists) report.delete();
  await report.write(base64, { encoding: 'base64' });

  await Sharing.shareAsync(report.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: `${formatMonth(summary.month)} bütçe raporu`,
  });
}
