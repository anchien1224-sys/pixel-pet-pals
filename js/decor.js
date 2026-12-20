// ============================================================
//  壁紙與地板目錄
//  bg 是 CSS 的 background 寫法；price 0 代表一開始就有
//  season 跟家具一樣，可以設成季節限定；prize: "gacha" 是扭蛋機才轉得到的
// ============================================================

export const WALLS = [
  { id: "wall-default", name: "紫色條紋", price: 0,
    bg: "repeating-linear-gradient(0deg, #3a2f63 0 6px, #352a5b 6px 12px)" },
  { id: "wall-wood", name: "木板牆", price: 40,
    bg: "repeating-linear-gradient(90deg, #6b4a32 0 18px, #5c3f2a 18px 20px, #74513a 20px 38px, #5c3f2a 38px 40px)" },
  { id: "wall-pink", name: "粉紅格紋", price: 50,
    bg: "repeating-conic-gradient(#d97a98 0 25%, #e892ad 0 50%) 0 0 / 24px 24px" },
  { id: "wall-mint", name: "薄荷點點", price: 50,
    bg: "radial-gradient(#ffffff55 2px, transparent 2.5px) 0 0 / 16px 16px, #3f8f7f" },
  { id: "wall-stars", name: "星空", price: 60,
    bg: "radial-gradient(#ffd84d 1.5px, transparent 2px) 6px 8px / 40px 34px, radial-gradient(#ffffff 1px, transparent 1.5px) 26px 22px / 40px 34px, #141235" },
  { id: "wall-snow", name: "雪夜", price: 70, season: { from: "12-01", to: "02-28", label: "冬季" },
    bg: "radial-gradient(#ffffffdd 1.5px, transparent 2px) 0 0 / 22px 22px, radial-gradient(#ffffff88 1px, transparent 1.5px) 11px 11px / 22px 22px, #22305a" },
  { id: "wall-sakura", name: "櫻花飄落", price: 70, season: { from: "03-01", to: "04-30", label: "春天" },
    bg: "radial-gradient(#ffc4d6 2px, transparent 2.5px) 0 0 / 26px 26px, radial-gradient(#ff8fb1 1.5px, transparent 2px) 13px 13px / 26px 26px, #4a2f52" },
  // 扭蛋機超稀有獎品（商店不賣）
  { id: "wall-rainbow", name: "彩虹壁紙", price: 0, prize: "gacha", rarity: "super",
    bg: "repeating-linear-gradient(180deg, #ff5d73 0 12px, #ff9a3c 12px 24px, #ffd84d 24px 36px, #7cdc8c 36px 48px, #6fc3ff 48px 60px, #c79bff 60px 72px)" },
];

export const FLOORS = [
  { id: "floor-default", name: "木地板", price: 0,
    bg: "repeating-linear-gradient(90deg, #5a3d2b 0 24px, #4d3425 24px 48px)" },
  { id: "floor-carpet", name: "藍色地毯", price: 40,
    bg: "radial-gradient(#ffffff22 1.5px, transparent 2px) 0 0 / 10px 10px, #3d5fa8" },
  { id: "floor-grass", name: "草地", price: 50,
    bg: "repeating-linear-gradient(90deg, #4f9a4b 0 6px, #5aa856 6px 12px)" },
  { id: "floor-tile", name: "黑白磁磚", price: 50,
    bg: "repeating-conic-gradient(#e8e4f0 0 25%, #2b2740 0 50%) 0 0 / 28px 28px" },
  { id: "floor-tatami", name: "榻榻米", price: 60,
    bg: "linear-gradient(90deg, #0000 49%, #4a6a35 49% 51%, #0000 51%), repeating-linear-gradient(0deg, #c2bd73 0 3px, #b0ab62 3px 6px)" },
  { id: "floor-snow", name: "雪地", price: 70, season: { from: "12-01", to: "02-28", label: "冬季" },
    bg: "radial-gradient(#cfe3ff 2px, transparent 2.5px) 0 0 / 18px 18px, #f2f6ff" },
  { id: "floor-candy", name: "糖果地板", price: 0, prize: "gacha", rarity: "super",
    bg: "repeating-linear-gradient(45deg, #ff8fb1 0 10px, #fff6e6 10px 20px, #6fc3ff 20px 30px, #fff6e6 30px 40px)" },
];

export const DECOR = [...WALLS.map((d) => ({ ...d, kind: "wall" })), ...FLOORS.map((d) => ({ ...d, kind: "floor" }))];
export const DECOR_BY_ID = Object.fromEntries(DECOR.map((d) => [d.id, d]));
export const DEFAULT_WALL = "wall-default";
export const DEFAULT_FLOOR = "floor-default";
