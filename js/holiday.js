// ============================================================
//  節日彩蛋：特別的日子房間會自動裝飾，寵物也會說節日的話
//  只是畫面效果，不會存進資料庫
//    想加節日？在 HOLIDAYS 多加一筆：days 是「月-日」清單（農曆節日每年日期不同，直接列出來）
// ============================================================

// 農曆節日（國曆日期）
const LUNAR_NEW_YEAR = { 2026: "02-17", 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: "02-03", 2031: "01-23", 2032: "02-11" };
const MID_AUTUMN = { 2026: "09-25", 2027: "09-15", 2028: "10-03", 2029: "09-22", 2030: "09-12", 2031: "10-01", 2032: "09-19" };

const md = (d) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const shift = (y, mmdd, n) => { const d = new Date(`${y}-${mmdd}T12:00:00`); d.setDate(d.getDate() + n); return md(d); };
const around = (y, mmdd, before, after) => {
  if (!mmdd) return [];
  const out = [];
  for (let i = -before; i <= after; i++) out.push(shift(y, mmdd, i));
  return out;
};

export const HOLIDAYS = [
  { id: "xmas", name: "聖誕節", days: () => ["12-24", "12-25"], banner: "聖誕快樂",
    flags: ["#ff5d73", "#7cdc8c", "#fff6e6"], fx: "snow", hat: "santa",
    say: ["聖誕快樂！", "聖誕老公公會來嗎？", "叮叮噹～叮叮噹～", "我想要禮物！"] },
  { id: "newyear", name: "跨年", days: () => ["12-31", "01-01"], banner: "新年快樂",
    flags: ["#ffd84d", "#6fc3ff", "#ff8fb1"], fx: "confetti", hat: "party", sky: "fireworks",
    say: ["新年快樂！", "5、4、3、2、1！", "今年也要一起玩喔！", "新年新希望～"] },
  { id: "lunar", name: "農曆新年", days: (y) => around(y, LUNAR_NEW_YEAR[y], 1, 3), banner: "恭喜發財",
    flags: ["#d6455f", "#ffd84d", "#d6455f"], fx: "confetti", sky: "fireworks",
    say: ["新年快樂！", "恭喜發財，紅包拿來！", "吃年夜飯囉～", "過年好～"] },
  { id: "valentine", name: "情人節", days: () => ["02-14"], banner: "情人節快樂",
    flags: ["#ff8fb1", "#ffc4d6", "#ff5d73"], fx: "hearts",
    say: ["最喜歡你了！", "♥ ♥ ♥", "要不要送我巧克力？", "抱抱～"] },
  { id: "halloween", name: "萬聖節", days: () => ["10-31"], banner: "不給糖就搗蛋",
    flags: ["#ff9a3c", "#9b6bd6", "#1a1423"], fx: "bats",
    say: ["不給糖就搗蛋！", "嚇！", "我是小南瓜～", "糖果在哪裡？"] },
  { id: "midautumn", name: "中秋節", days: (y) => around(y, MID_AUTUMN[y], 0, 0), banner: "中秋快樂",
    flags: ["#ffd84d", "#ff9a3c", "#fff3a8"], fx: null, sky: "bigmoon",
    say: ["中秋快樂～", "月亮好圓喔！", "想吃月餅！", "要烤肉嗎？"] },
];

// 寵物生日：房間建立的那一天，每年都過一次
const BIRTHDAY = { id: "birthday", name: "寵物生日", banner: "生日快樂",
  flags: ["#ff8fb1", "#6fc3ff", "#ffd84d", "#7cdc8c"], fx: "confetti", hat: "party",
  say: ["今天是我的生日！", "生日快樂～是我耶！", "謝謝大家陪我長大！", "蛋糕呢？"] };

// 今天是什麼節日？（寵物生日優先，第一年的建立當天不算）
export function holidayToday(room, d = new Date()) {
  const today = md(d), y = d.getFullYear();
  if (room?.createdAt) {
    const born = new Date(room.createdAt);
    if (md(born) === today && born.getFullYear() < y) return { ...BIRTHDAY, age: y - born.getFullYear() };
  }
  return HOLIDAYS.find((h) => h.days(y).includes(today)) || null;
}
