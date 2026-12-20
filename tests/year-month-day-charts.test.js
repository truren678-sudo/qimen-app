import { describe, expect, it } from 'vitest';
import { calculateQimen, getDayQimenInfo } from '../src/qimen';
import { checkAuspiciousDirection } from '../src/qimenCalendar';

// 對照資料：子奇門（TZCHIMEN）排盤截圖、《九宮奇門2》圖 75–108、四階 4-2 與 2027 新年講座的奇門曆畫面

function rows(result) {
  return Object.fromEntries(result.palaces.filter(p => p.num !== 5).map(p => [
    p.num,
    `${p.shen} ${p.star} ${p.door} ${p.tianGan}${p.tianGanExtra}/${p.diGan}${p.diGanExtra}`,
  ]));
}

/** 奇門曆列出的吉門與方位，例：{ 2: '開門' } */
function listed(chartType, year, month, day) {
  const result = calculateQimen(year, month, day, 12, 0, { chartType });
  return Object.fromEntries(result.palaces
    .filter(p => p.num !== 5 && checkAuspiciousDirection(p, result).isAuspicious)
    .map(p => [p.num, p.door]));
}

describe('月家奇門', () => {
  it('2027/02/05 丁未年壬寅月：陰七局，全盤與截圖一致', () => {
    const r = calculateQimen(2027, 2, 5, 1, 0, { chartType: '月家奇門' });
    expect([r.yinYang, r.juNum, r.xunShou, r.kongWang, r.fuTou, r.yiMa, r.zhiFuXing, r.zhiShiMen])
      .toEqual(['陰', 7, '甲午旬', '辰巳', '辛', '申', '天輔', '杜門']);
    expect(rows(r)).toEqual({
      4: '九天 天英 生門 丙/辛', 9: '九地 天芮 傷門 癸庚/丙', 2: '玄武 天柱 杜門 戊/癸庚',
      3: '值符 天輔 休門 辛/壬', 7: '白虎 天心 景門 己/戊',
      8: '騰蛇 天沖 開門 壬/乙', 1: '太陰 天任 驚門 乙/丁', 6: '六合 天蓬 死門 丁/己',
    });
    expect(r.palaces.every(p => p.yinGan === '')).toBe(true);
  });

  it('以年柱符頭分元，五年一局', () => {
    const ju = year => calculateQimen(year, 6, 15, 12, 0, { chartType: '月家奇門' }).juNum;
    expect([2019, 2023].map(ju)).toEqual([4, 4]); // 己亥～癸卯
    expect([2024, 2026, 2028].map(ju)).toEqual([7, 7, 7]); // 甲辰～戊申
    expect([2029, 2033].map(ju)).toEqual([1, 1]); // 己酉～癸丑
  });

  it('與奇門曆的月盤一致', () => {
    expect(listed('月家奇門', 2026, 12, 8)).toEqual({ 9: '生門' });
    expect(listed('月家奇門', 2022, 5, 18)[7]).toBe('生門');
    expect(listed('月家奇門', 2022, 7, 15)[9]).toBe('生門');
    expect(listed('月家奇門', 2022, 8, 15)).toMatchObject({ 1: '開門', 2: '景門' });
    expect(listed('月家奇門', 2027, 2, 8)[3]).toBe('休門');
  });
});

describe('日家奇門', () => {
  it('2023/03/09 丙寅日：陽九局，全盤與截圖一致', () => {
    const r = calculateQimen(2023, 3, 9, 9, 0, { chartType: '日家奇門' });
    expect([r.yinYang, r.juNum, r.xunShou, r.kongWang, r.fuTou, r.yiMa, r.zhiFuXing, r.zhiShiMen])
      .toEqual(['陽', 9, '甲子旬', '戌亥', '戊', '申', '天英', '景門']);
    expect(rows(r)).toEqual({
      4: '玄武 天任 傷門 乙/壬', 9: '九地 天沖 杜門 辛/戊', 2: '九天 天輔 景門 壬/庚癸',
      3: '白虎 天蓬 生門 己/辛', 7: '值符 天英 死門 戊/丙',
      8: '六合 天心 休門 丁/乙', 1: '太陰 天柱 開門 丙/己', 6: '騰蛇 天芮 驚門 庚癸/丁',
    });
  });

  it('與奇門曆的日盤一致（含沒有列出的日子）', () => {
    expect(listed('日家奇門', 2026, 12, 8)).toEqual({ 2: '開門', 7: '休門', 6: '生門', 3: '景門' });
    expect(listed('日家奇門', 2026, 12, 9)).toEqual({});
    expect(listed('日家奇門', 2020, 11, 21)[2]).toBe('景門');

    const days = (year, month, from, to, palace, door) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
      .filter(d => { const g = listed('日家奇門', year, month, d)[palace]; return door ? g === door : g; });
    expect(days(2022, 5, 16, 20, 7)).toEqual([18]); // 西方，全部吉門
    expect(days(2022, 7, 10, 16, 8, '景門')).toEqual([11, 16]); // 東北景門
    expect(days(2022, 7, 10, 15, 7, '生門')).toEqual([11]); // 西方生門
    expect(days(2022, 7, 13, 19, 9, '生門')).toEqual([13, 14]); // 南方生門
    expect(days(2026, 2, 14, 22, 7, '休門')).toEqual([]);
    expect(days(2027, 2, 5, 10, 3)).toEqual([]); // 東方，全部吉門
  });

  it('自最接近二至的甲子日換遁，並於 23:00 換日', () => {
    const at = (...t) => { const r = calculateQimen(...t, { chartType: '日家奇門' }); return r.yinYang + r.juNum; };
    expect(at(2026, 6, 18, 22, 59)).toBe('陽9'); // 癸亥
    expect(at(2026, 6, 18, 23, 0)).toBe('陰9'); // 甲子，夏至前二日
    expect(at(2023, 1, 5, 22, 59)).toBe('陰1'); // 癸亥，冬至後甲子未到
    expect(at(2023, 1, 5, 23, 0)).toBe('陽1');
    expect(at(2026, 12, 15, 23, 0)).toBe('陽1'); // 甲子，冬至前六日
  });

  it('任何日期皆為一日一局，跨年不跳號', () => {
    const jiaZi = Date.UTC(2026, 5, 19); // 2026/06/19 為甲子日
    let prev = null;
    let switches = 0;
    for (let t = Date.UTC(1950, 0, 1); t < Date.UTC(2050, 0, 1); t += 86400000) {
      const d = new Date(t);
      const info = getDayQimenInfo({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
      let expected = null;
      if (prev && prev.isYin === info.isYin) {
        expected = info.isYin ? (prev.juNum + 7) % 9 + 1 : prev.juNum % 9 + 1;
      } else if (prev) {
        switches += 1;
        expected = info.isYin ? 9 : 1;
        if ((t - jiaZi) / 86400000 % 60 !== 0) throw new Error(`${d.toISOString()} 換遁日不是甲子`);
      }
      if (expected !== null && info.juNum !== expected) {
        throw new Error(`${d.toISOString()} 局數 ${info.juNum}，應為 ${expected}`);
      }
      prev = info;
    }
    expect(switches).toBe(200);
  });
});

describe('年家奇門', () => {
  const chart = (...t) => calculateQimen(...t, { chartType: '年家奇門' });
  const header = r => [r.yinYang, r.juNum, r.xunShou, r.kongWang, r.fuTou, r.yiMa, r.zhiFuXing, r.zhiShiMen];

  it('2027 丁未年全盤與截圖一致', () => {
    const r = chart(2027, 2, 5, 1, 0);
    expect(header(r)).toEqual(['陰', 7, '甲辰旬', '寅卯', '壬', '巳', '天沖', '傷門']);
    expect(rows(r)).toEqual({
      4: '玄武 天芮 生門 癸庚/辛', 9: '白虎 天柱 傷門 戊/丙', 2: '六合 天心 杜門 己/癸庚',
      3: '九地 天英 休門 丙/壬', 7: '太陰 天蓬 景門 丁/戊',
      8: '九天 天輔 開門 辛/乙', 1: '值符 天沖 驚門 壬/丁', 6: '騰蛇 天任 死門 乙/己',
    });
  });

  it('2026 丙午年全盤與截圖一致', () => {
    const r = chart(2026, 2, 4, 4, 5);
    expect(header(r)).toEqual(['陰', 7, '甲辰旬', '寅卯', '壬', '申', '天沖', '傷門']);
    expect(rows(r)).toEqual({
      4: '騰蛇 天任 死門 乙/辛', 9: '值符 天沖 驚門 壬/丙', 2: '九天 天輔 開門 辛/癸庚',
      3: '太陰 天蓬 景門 丁/壬', 7: '九地 天英 休門 丙/戊',
      8: '六合 天心 杜門 己/乙', 1: '白虎 天柱 傷門 戊/丁', 6: '玄武 天芮 生門 癸庚/己',
    });
    expect(listed('年家奇門', 2026, 12, 8)).toEqual({ 2: '開門', 7: '休門', 6: '生門' });
  });

  it('2025 乙巳年全盤與截圖一致', () => {
    const r = chart(2025, 2, 4, 22, 11);
    expect(header(r)).toEqual(['陰', 7, '甲辰旬', '寅卯', '壬', '亥', '天沖', '傷門']);
    expect(rows(r)).toEqual({
      4: '九地 天英 休門 丙/辛', 9: '玄武 天芮 生門 癸庚/丙', 2: '白虎 天柱 傷門 戊/癸庚',
      3: '九天 天輔 開門 辛/壬', 7: '六合 天心 杜門 己/戊',
      8: '值符 天沖 驚門 壬/乙', 1: '騰蛇 天任 死門 乙/丁', 6: '太陰 天蓬 景門 丁/己',
    });
  });

  it('2022 壬寅年與《九宮奇門2》的年盤一致', () => {
    expect(listed('年家奇門', 2022, 7, 15)).toMatchObject({ 8: '開門', 3: '休門' });
  });

  it('六十年一元，於立春換元', () => {
    const ju = (...t) => { const r = chart(...t); return `${r.yuanName}${r.juNum}`; };
    expect([1910, 1923].map(y => ju(y, 6, 15, 12, 0))).toEqual(['上元1', '上元1']);
    expect([1924, 1983].map(y => ju(y, 6, 15, 12, 0))).toEqual(['中元4', '中元4']);
    expect([1984, 2004, 2023, 2043].map(y => ju(y, 6, 15, 12, 0))).toEqual(Array(4).fill('下元7'));
    expect(ju(1984, 1, 15, 12, 0)).toBe('中元4');
    expect(ju(2044, 6, 15, 12, 0)).toBe('上元1');
  });
});
