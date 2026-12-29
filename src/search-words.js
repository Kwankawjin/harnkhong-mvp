// Words that mean the same product, in Thai and English, so "jeans" finds "กางเกงยีนส์" and
// "หูฟังไร้สาย" finds "หูฟังบลูทูธ". To teach the search a new word, add it to a line below.
//
// id: [name used for store searches, parent id, words]. A parent is the wider kind of product:
// searching the parent finds its children; searching a child shows the parent as "close".
// Thai words match anywhere, so leave out short ones that hide inside others (ลิป is in คลิป).
const PRODUCTS = {
  headphone: ["หูฟัง", "", "หูฟัง หุฟัง เฮดโฟน เอียร์โฟน สมอลทอล์ค headphone headset earphone"],
  speaker: ["ลำโพง", "", "ลำโพง speaker"],
  powerbank: ["พาวเวอร์แบงค์", "", "พาวเวอร์แบงค์ พาวเวอร์แบงก์ พาวเวอร์แบ้ง แบตสำรอง แบตเตอรี่สำรอง powerbank power_bank"],
  cable: ["สายชาร์จ", "", "สายชาร์จ charging_cable charger_cable usb_cable"],
  charger: ["ที่ชาร์จ", "", "ที่ชาร์จ หัวชาร์จ แท่นชาร์จ อะแดปเตอร์ charger adapter"],
  phone: ["โทรศัพท์มือถือ", "", "โทรศัพท์มือถือ โทรศัพท์ มือถือ สมาร์ทโฟน smartphone mobile_phone phone"],
  notebook: ["โน้ตบุ๊ก", "", "โน้ตบุ๊ก โน้ตบุ๊ค โน๊ตบุ๊ก โน๊ตบุ๊ค แล็ปท็อป แลปท็อป laptop"],
  mouse: ["เมาส์", "", "เมาส์ เม้าส์ mouse"],
  keyboard: ["คีย์บอร์ด", "", "คีย์บอร์ด แป้นพิมพ์ keyboard"],
  watch: ["นาฬิกา", "", "นาฬิกา watch"],
  smartwatch: ["สมาร์ทวอทช์", "watch", "สมาร์ทวอทช์ สมาร์ทวอช นาฬิกาอัจฉริยะ smartwatch smart_watch"],
  clothes: ["เสื้อผ้า", "", "เสื้อผ้า clothes clothing apparel"],
  shirt: ["เสื้อ", "clothes", "เสื้อ shirt"],
  tshirt: ["เสื้อยืด", "shirt", "เสื้อยืด ทีเชิ้ต t-shirt tshirt t_shirt tee"],
  dressshirt: ["เสื้อเชิ้ต", "shirt", "เสื้อเชิ้ต เชิ้ต dress_shirt"],
  polo: ["เสื้อโปโล", "shirt", "เสื้อโปโล polo_shirt polo"],
  hoodie: ["เสื้อฮู้ด", "shirt", "เสื้อฮู้ด เสื้อฮูด ฮู้ดดี้ ฮูดดี้ hoodie"],
  jacket: ["เสื้อแจ็คเก็ต", "shirt", "เสื้อแจ็คเก็ต เสื้อแจ็กเก็ต แจ็คเก็ต แจ็กเก็ต แจคเก็ต jacket"],
  sweater: ["เสื้อกันหนาว", "shirt", "เสื้อกันหนาว เสื้อหนาว สเวตเตอร์ sweater coat"],
  pants: ["กางเกง", "clothes", "กางเกง กางเกงง pants trouser"],
  jeans: ["กางเกงยีนส์", "pants", "กางเกงยีนส์ กางเกงยีน กางเกงยีนต์ ยีนส์ ยีนต์ jeans jean denim"],
  shorts: ["กางเกงขาสั้น", "pants", "กางเกงขาสั้น กางเกงสั้น ขาสั้น shorts short short_pants"],
  longpants: ["กางเกงขายาว", "pants", "กางเกงขายาว ขายาว กางเกงสแล็ค สแล็ค slacks long_pants"],
  sportpants: ["กางเกงวอร์ม", "pants", "กางเกงวอร์ม กางเกงกีฬา sweatpants jogger"],
  leggings: ["เลกกิ้ง", "pants", "เลกกิ้ง กางเกงเลกกิ้ง legging"],
  skirt: ["กระโปรง", "clothes", "กระโปรง skirt"],
  dress: ["ชุดเดรส", "clothes", "ชุดเดรส เดรส dress dresses"],
  socks: ["ถุงเท้า", "", "ถุงเท้า sock"],
  shoes: ["รองเท้า", "", "รองเท้า shoe"],
  sneakers: ["รองเท้าผ้าใบ", "shoes", "รองเท้าผ้าใบ สนีกเกอร์ sneaker"],
  sandals: ["รองเท้าแตะ", "shoes", "รองเท้าแตะ sandal slipper"],
  bag: ["กระเป๋า", "", "กระเป๋า bag handbag"],
  backpack: ["กระเป๋าเป้", "bag", "กระเป๋าเป้ เป้สะพายหลัง backpack"],
  wallet: ["กระเป๋าสตางค์", "bag", "กระเป๋าสตางค์ กระเป๋าตังค์ กระเป๋าตัง กระเป๋าเงิน wallet purse"],
  hat: ["หมวก", "", "หมวก hat cap"],
  glasses: ["แว่นตา", "", "แว่นตา แว่น glasses eyeglasses"],
  sunglasses: ["แว่นกันแดด", "glasses", "แว่นกันแดด แว่นตากันแดด sunglasses"],
  sunscreen: ["ครีมกันแดด", "", "ครีมกันแดด กันแดด sunscreen sunblock sun_cream"],
  lip: ["ลิป", "", "ลิป lip"],
  lipstick: ["ลิปสติก", "lip", "ลิปสติก ลิปสติค lipstick"],
  lipgloss: ["ลิปกลอส", "lip", "ลิปกลอส lip_gloss lipgloss"],
  liptint: ["ลิปทินท์", "lip", "ลิปทินท์ ลิปทินต์ ลิปทิ้นท์ lip_tint"],
  lipbalm: ["ลิปบาล์ม", "lip", "ลิปบาล์ม ลิปมัน lip_balm"],
  serum: ["เซรั่ม", "", "เซรั่ม เซรัม serum"],
  perfume: ["น้ำหอม", "", "น้ำหอม perfume"],
  shampoo: ["แชมพู", "", "แชมพู ยาสระผม shampoo"],
  toothpaste: ["ยาสีฟัน", "", "ยาสีฟัน toothpaste"],
  toothbrush: ["แปรงสีฟัน", "", "แปรงสีฟัน toothbrush toothbrushes"],
  detergent: ["น้ำยาซักผ้า", "", "น้ำยาซักผ้า detergent"],
  washpowder: ["ผงซักฟอก", "", "ผงซักฟอก ผงซักผ้า washing_powder laundry_powder"],
  tissue: ["ทิชชู่", "", "กระดาษทิชชู่ กระดาษทิชชู ทิชชู่ ทิชชู กระดาษชำระ tissue"],
  coffee: ["กาแฟ", "", "กาแฟ coffee"],
  snack: ["ขนม", "", "ขนม snack"],
  bottle: ["กระบอกน้ำ", "", "กระบอกน้ำ ขวดน้ำ แก้วเก็บความเย็น แก้วเก็บเย็น water_bottle tumbler"],
  fan: ["พัดลม", "", "พัดลม electric_fan"],
  airfryer: ["หม้อทอดไร้น้ำมัน", "", "หม้อทอดไร้น้ำมัน หม้อทอด air_fryer airfryer"],
  vacuum: ["เครื่องดูดฝุ่น", "", "เครื่องดูดฝุ่น vacuum_cleaner vacuum"],
  pillow: ["หมอน", "", "หมอน pillow"],
  bedsheet: ["ผ้าปูที่นอน", "", "ผ้าปูที่นอน ผ้าปูเตียง bedsheet bed_sheet"],
  towel: ["ผ้าเช็ดตัว", "", "ผ้าเช็ดตัว ผ้าขนหนู towel"],
  toy: ["ของเล่น", "", "ของเล่น toy"],
  netflix: ["Netflix", "", "netflix เน็ตฟลิกซ์ เน็ตฟลิก"],
  spotify: ["Spotify", "", "spotify สปอติฟาย"],
  youtube: ["YouTube", "", "youtube ยูทูป ยูทูบ"],
  // Things for a product, not the product: "เคสหูฟัง" is not a pair of headphones.
  accessory: ["เคส", "", "เคส case ฟิล์ม แผ่นรองเมาส์ ที่รองเมาส์ mousepad mouse_pad จุกหูฟัง ซิลิโคนหูฟัง ฟองน้ำหูฟัง กล่องหูฟัง สายหูฟัง"],
};
// Brands written in Thai, so "ดิออร์" and "dior" are the same word.
const BRANDS = Object.entries({
  ดิออร์: "dior", ชาแนล: "chanel", ลอรีอัล: "loreal", เมย์เบลลีน: "maybelline", นีเวีย: "nivea",
  ซัมซุง: "samsung", โซนี่: "sony", เสี่ยวหมี่: "xiaomi", หัวเว่ย: "huawei", ออปโป้: "oppo", วีโว่: "vivo",
  ไนกี้: "nike", ไนกี: "nike", อาดิดาส: "adidas", ลีวายส์: "levis", ยูนิโคล่: "uniqlo",
});
const oneBrandName = (text) =>
  BRANDS.reduce((result, [thai, name]) => result.replaceAll(thai, ` ${name} `), text).replace(/l['’]or[eé]al/gu, "loreal").replace(/levi['’]s/gu, "levis");
// Short Thai words that hide inside others (คลิป, สลิป, ทิวลิป, ฟิลิปส์).
const GUARDED = { ลิป: "(?<![คสฟวิ])ลิป(?!ซิง|ส์)" };

// Words that already say more than the product. "brand" words are kept as typed in store searches.
const SPECIAL = [
  ["headphone", "wireless", "", "เอียร์บัด earbud tws true_wireless ทรูไวเลส ทรูไวร์เลส"],
  ["headphone", "wireless", "brand", "airpod แอร์พอด"],
  ["phone", "", "brand", "iphone ไอโฟน"],
];
const TRAITS = {
  wireless: ["ไร้สาย", "ไร้สาย ไวเลส ไวร์เลส wireless"],
  bluetooth: ["บลูทูธ", "บลูทูธ บลูทูท บลูธูท บูลทูธ บูทูธ bluetooth"],
  wired: ["มีสาย", "มีสาย wired"],
};
// Only for sound are Bluetooth and wireless the same thing (a wireless charger is not Bluetooth).
const SOUND = new Set(["headphone", "speaker"]);

const words = new Map();
const add = (list, entry) => list.split(" ").forEach((word) => words.set(word.replaceAll("_", " "), entry));
for (const [id, [, , list]] of Object.entries(PRODUCTS)) add(list, { product: id });
for (const [product, trait, brand, list] of SPECIAL) add(list, { product, trait, brand: Boolean(brand) });
for (const [trait, [, list]] of Object.entries(TRAITS)) add(list, { trait });

const latin = (word) => /^[a-z]/u.test(word);
const FINDER = new RegExp(
  [...words.keys()]
    .sort((x, y) => y.length - x.length)
    .map((word) => (latin(word) ? `(?<![a-z0-9])${word.replaceAll(" ", "[\\s-]?")}s?(?![a-z0-9])` : GUARDED[word] || word))
    .join("|"),
  "gu",
);
const lookup = (found) => {
  const plain = found.replace(/\s+/gu, " ");
  return words.get(plain) || words.get(plain.replace(/s$/u, "")) || words.get(plain.replace(/-/gu, " ")) ||
    [...words].find(([word]) => word.replace(/[\s-]/gu, "") === plain.replace(/[\s-]|s$/gu, ""))?.[1];
};

function analyze(text) {
  const plain = oneBrandName(String(text || "").toLocaleLowerCase().normalize("NFC")).replace(/แบบ|ชนิด/gu, " ").replace(/\s+/gu, " ").trim();
  const products = [], traits = new Set();
  let rest = "", end = 0, glued = false, brand = false;
  for (const match of plain.matchAll(FINDER)) {
    const entry = lookup(match[0]);
    if (!entry) continue;
    const between = plain.slice(end, match.index);
    if (/[\u0E00-\u0E7F]$/u.test(between) || (end > 0 && /^[\u0E00-\u0E7F]/u.test(between))) glued = true;
    rest += ` ${between}`;
    end = match.index + match[0].length;
    if (entry.product && !products.includes(entry.product)) products.push(entry.product);
    if (entry.trait) traits.add(entry.trait);
    if (entry.brand) {
      brand = true;
      rest += ` ${match[0]}`;
    }
  }
  const tail = plain.slice(end);
  if (end > 0 && /^[\u0E00-\u0E7F]/u.test(tail)) glued = true;
  rest = `${rest} ${tail}`.replace(/\s+/gu, " ").trim();
  // English puts the thing last ("phone case"), Thai puts it first ("เคสมือถือ").
  if (products.length > 1 && !/[\u0E00-\u0E7F]/u.test(plain)) products.reverse();
  if (SOUND.has(products[0]) && traits.delete("bluetooth")) traits.add("wireless");
  return { plain, products, traits, rest: rest ? rest.split(" ") : [], glued, brand };
}

const isUnder = (id, ancestor) => {
  for (let current = id; current; current = PRODUCTS[current][1]) if (current === ancestor) return true;
  return false;
};

// One way of writing for every spelling, so they all run the same store search. Anything not
// fully understood stays exactly as typed.
export function commonKeywords(keywords) {
  const { products, traits, rest, glued, brand } = analyze(keywords);
  if (products.length !== 1 || glued || brand) return keywords;
  const [id] = products;
  const extra = [...traits].map((trait) => (SOUND.has(id) && trait === "wireless" ? "บลูทูธ" : TRAITS[trait][0])).join("");
  return [PRODUCTS[id][0] + extra, ...rest].join(" ");
}

export const knowsProduct = (text) => analyze(text).products.length > 0;

// Whether a search names a brand: "ลิป dior", "airpods". Brands are the words in Latin letters
// that are not a kind of product (Thai names of known brands are turned into those first).
export function namesBrand(keywords) {
  const { brand, rest } = analyze(keywords);
  return brand || rest.some((word) => /^[a-z]{2,}/u.test(word));
}

// 2: what was asked for. 1: close (a wider kind, or a detail is missing). 0: something else.
export function matchLevel(title, category, keywords) {
  const wanted = analyze(keywords);
  if (!wanted.plain) return 0;
  const found = analyze(title), all = `${found.plain} ${analyze(category).plain}`;
  if (!wanted.products.length) return wanted.plain.split(" ").every((word) => all.includes(word)) ? 2 : 0;
  const [product] = wanted.products;
  const literal = found.plain.includes(wanted.plain) ? 1 : 0;
  if (!found.products.length) return literal || (analyze(category).products.includes(product) ? 2 : 0);
  if (found.products[0] === "accessory" && product !== "accessory") return literal;
  if (wanted.traits.has("wireless") && found.traits.has("wired") && !found.traits.has("wireless")) return 0;
  if (wanted.traits.has("wired") && found.traits.has("wireless") && !found.traits.has("wired")) return 0;
  const [first] = found.products;
  if (!isUnder(first, product)) {
    const near = isUnder(product, first) || found.products.some((id) => isUnder(id, product));
    return near ? 1 : literal;
  }
  const others = wanted.products.slice(1).every((id) => found.products.some((other) => isUnder(other, id)));
  const details = [...wanted.traits].every((trait) => found.traits.has(trait)) && wanted.rest.every((word) => all.includes(word));
  return others && details ? 2 : 1;
}
