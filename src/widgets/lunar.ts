// 农历换算（1900-2100 标准数据表）
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae4,
  0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x04b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
  0x0d520
];

const LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const LUNAR_DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const JIEQI = ['立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
  '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至',
  '小寒', '大寒'];

function lunarYearDays(y: number): number {
  let sum = 348;
  for (let i = 0x8000; i > 0x8; i >>= 1) sum += (LUNAR_INFO[y - 1900] & i) ? 1 : 0;
  return sum + leapDays(y);
}

function leapMonth(y: number): number {
  return LUNAR_INFO[y - 1900] & 0xf;
}

function leapDays(y: number): number {
  if (leapMonth(y)) return (LUNAR_INFO[y - 1900] & 0x10000) ? 30 : 29;
  return 0;
}

function monthDays(y: number, m: number): number {
  return (LUNAR_INFO[y - 1900] & (0x10000 >> m)) ? 30 : 29;
}

export interface LunarDate {
  year: number;
  month: number;      // 1-12（闰月为负数习惯不采用，闰月标记 leap）
  day: number;
  leap: boolean;
  text: string;       // 农历显示文本（如 "六月初五"、"立春"、"初一" -> 显示年名）
}

// 公历 -> 农历
export function solarToLunar(date: Date): LunarDate {
  let offset = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
    Date.UTC(1900, 0, 31)) / 86400000);
  let year = 1900;
  for (; year < 2101 && offset > 0; year++) {
    const days = lunarYearDays(year);
    offset -= days;
    if (offset < 0) { offset += days; break; }
  }
  const leap = leapMonth(year);
  let isLeap = false;
  let month = 1;
  for (; month < 13 && offset > 0; month++) {
    let ms = 0;
    if (leap > 0 && month === leap + 1 && !isLeap) {
      --month; isLeap = true; ms = leapDays(year);
    } else {
      ms = monthDays(year, month);
    }
    if (isLeap && month === leap + 1) isLeap = false;
    offset -= ms;
    if (offset < 0) { offset += ms; break; }
  }
  const day = offset + 1;
  // 简化闰月标记回退（isLeap 逻辑可能扰动 month）
  const mNames = isLeap ? '闰' + LUNAR_MONTHS[month - 1] : LUNAR_MONTHS[month - 1];
  const dText = LUNAR_DAYS[day - 1];
  return { year, month, day, leap: isLeap, text: mNames + '月' + dText };
}

// 农历月名（短）
export function lunarMonthShort(date: Date): string {
  const l = solarToLunar(date);
  const mNames = l.leap ? '闰' + LUNAR_MONTHS[l.month - 1] : LUNAR_MONTHS[l.month - 1];
  return mNames + '月';
}

// 日历格子里显示的农历文本：节气 > 节日 > 初一(月名) > 日
export function lunarCellText(date: Date): string {
  // 节气
  const jq = solarTerm(date);
  if (jq) return jq;
  // 传统节日
  const l = solarToLunar(date);
  const fest = lunarFestival(l.month, l.day, l.leap);
  if (fest) return fest;
  // 公历节日
  const solarFest = solarFestival(date);
  if (solarFest) return solarFest;
  // 初一显示月名
  if (l.day === 1) return (l.leap ? '闰' : '') + LUNAR_MONTHS[l.month - 1] + '月';
  return LUNAR_DAYS[l.day - 1];
}

export function lunarFestival(m: number, d: number, leap: boolean): string {
  if (leap) return '';
  const map: Record<string, string> = {
    '1-1': '春节', '1-15': '元宵', '5-5': '端午', '7-7': '七夕',
    '7-15': '中元', '8-15': '中秋', '9-9': '重阳', '12-8': '腊八',
  };
  return map[`${m}-${d}`] || (m === 12 && d === 30 ? '除夕' : '');
}

function solarFestival(date: Date): string {
  const m = date.getMonth() + 1, d = date.getDate();
  const map: Record<string, string> = {
    '1-1': '元旦', '5-1': '劳动节', '10-1': '国庆', '12-25': '圣诞',
  };
  return map[`${m}-${d}`] || '';
}

// 节气（通式：D = floor(C + Y*0.2422) - floor((Y-1)/4)，Y 为年份后两位）
function solarTerm(date: Date): string {
  const year = date.getFullYear();
  if (year < 1901 || year > 2099) return '';
  const m = date.getMonth() + 1, d = date.getDate();
  const Y = year % 100;
  // 节气按月分布：1月=小寒/大寒，2月=立春/雨水，…，12月=大雪/冬至
  const idxs = m === 1 ? [22, 23] : [(m - 2) * 2, (m - 2) * 2 + 1];
  for (const i of idxs) {
    const c = TERM_C_21[i];
    const day = Math.floor(Y * 0.2422 + c) - Math.floor((Y - 1) / 4) + (TERM_SPECIAL[`${year}-${i}`] || 0);
    if (day === d) return JIEQI[i];
  }
  return '';
}

// 21 世纪节气通式常数 C（顺序：立春0…大雪20 冬至21 小寒22 大寒23）
const TERM_C_21 = [3.87, 18.73, 5.63, 20.646, 4.81, 20.1, 5.52, 21.04, 5.678, 21.37,
  7.108, 22.83, 7.5, 23.13, 7.646, 23.042, 8.318, 23.438, 7.938, 22.36, 7.18, 21.94,
  5.4055, 20.12];
// 个别年份需要 +1 修正的节气
const TERM_SPECIAL: Record<string, number> = {};

export function zodiacOfLunarYear(y: number): string {
  const z = ['猴', '鸡', '狗', '猪', '鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊'];
  return z[y % 12];
}
