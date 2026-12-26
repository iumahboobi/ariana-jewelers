import { dictionary, languages, type Language } from './i18n';
import { price, type Product } from '../shared/catalog';

const labels = {
  en: { title: 'NEW ORDER INQUIRY', greeting: 'Hello Ariana Jewelers! I would like to inquire about the following jewelry:', unit: 'Est. unit price', line: 'Est. item total', pieces: 'Total pieces', purity: 'Gold purity', each: 'per piece', rate: '24K estimate rate', personal: 'Customer estimate', shop: 'Catalog estimate', confirm: 'Please confirm availability, final price and delivery options. Thank you!', preview: 'Preview WhatsApp order', chat: 'Hello Ariana Jewelers! I would like to know more about your jewelry collection.' },
  ps: { title: 'د نوي فرمایش غوښتنه', greeting: 'سلام اریانا جویلرز! د لاندې ګاڼو په اړه معلومات غواړم:', unit: 'د یوې دانې اټکلي بیه', line: 'اټکلي ټول قیمت', pieces: 'ټول شمېر', purity: 'د سرو زرو عیار', each: 'هره دانه', rate: 'د ۲۴ عیار اټکلي نرخ', personal: 'د پېرودونکي اټکل', shop: 'د ټولګې اټکل', confirm: 'مهرباني وکړئ موجودي، وروستۍ بیه او د لېږد لارې تایید کړئ. مننه!', preview: 'د واټساپ فرمایش وګورئ', chat: 'سلام اریانا جویلرز! غواړم ستاسو د ګاڼو په اړه نور معلومات ترلاسه کړم.' },
  fa: { title: 'درخواست سفارش جدید', greeting: 'سلام آریانا جویلرز! می‌خواهم درباره جواهرات زیر معلومات بگیرم:', unit: 'قیمت تخمینی هر عدد', line: 'مجموع تخمینی قلم', pieces: 'تعداد کل', purity: 'عیار طلا', each: 'هر عدد', rate: 'نرخ تخمینی طلای ۲۴ عیار', personal: 'برآورد مشتری', shop: 'برآورد مجموعه', confirm: 'لطفاً موجودی، قیمت نهایی و روش‌های ارسال را تأیید کنید. تشکر!', preview: 'پیش‌نمایش سفارش واتساپ', chat: 'سلام آریانا جویلرز! می‌خواهم درباره مجموعه جواهرات شما بیشتر بدانم.' }
} as const;

export const formatAFN = (n: number) => 'AFN ' + Math.round(n).toLocaleString('en-US');
export function orderLabels(lang: Language) { return labels[lang]; }

export function buildOrderText(rows: {p: Product; q: number}[], rate: number, lang: Language, customRate: boolean): string {
  const l = labels[lang], t = dictionary[lang];
  const separator = '━━━━━━━━━━━━━━━━';
  const total = rows.reduce((n, {p,q}) => n + price(p,rate)*q, 0);
  const pieces = rows.reduce((n, {q}) => n + q, 0);
  const items = rows.map(({p,q}, i) => [
    `*${i+1}. ${p.name[languages.indexOf(lang)]}*`,
    `• ${t.quantity}: ${q}`,
    `• ${l.purity}: ${p.k}K · ${t.weight}: ${p.g} g (${l.each})`,
    `• ${l.unit}: ${formatAFN(price(p,rate))}`,
    `• ${l.line}: *${formatAFN(price(p,rate)*q)}*`,
  ].join('\n'));
  return [
    '💎 *ARIANA JEWELERS*',
    `*${l.title}*`,
    separator,
    l.greeting,
    '',
    items.join('\n\n'),
    '',
    separator,
    `${l.pieces}: ${pieces}`,
    `${l.rate}: ${formatAFN(rate)} / g (${customRate ? l.personal : l.shop})`,
    `*${t.subtotal}: ${formatAFN(total)}*`,
    separator,
    l.confirm,
  ].join('\n');
}
export function whatsappUrl(phone: string, message: string) { return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(message); }
