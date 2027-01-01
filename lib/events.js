// 13 channel event Discord, diambil dari API Neura milik Tracy sendiri.
export const EVENT_CHANNELS = [
  { id: "930089955408109598", name: "Event Tahun Baru" },
  { id: "947809151508160512", name: "Chapter 9: Sweets (Lv230)" },
  { id: "1476943694484471979", name: "Snowball Event" },
  { id: "1227864736457166879", name: "Chapter 9: Baking is Battle (Lv240)" },
  { id: "969256208726900848", name: "Leafy Sakura" },
  { id: "969245452207804426", name: "Golden Week" },
  { id: "985540444412837928", name: "June Bride Event" },
  { id: "985540563774341130", name: "Rainy Season Event" },
  { id: "1005507232382861382", name: "Papa's Greatest Treasure" },
  { id: "1423199308546838619", name: "Hop Hop Rabbit" },
  { id: "591963970852618251", name: "The Moon That Awaits Dusk" },
  { id: "923184876679741460", name: "Memories of Toys on a Holy Night" },
  { id: "930075993354424400", name: "Road of Megiston" },
];

export function cleanText(s = "") {
  return String(s).replace(/<a?:\w+:\d+>/g, "").replace(/<@&?\d+>/g, "").replace(/\*\*\*/g, "**").trim();
}

export async function fetchChannel(id, limit = 100) {
  const res = await fetch(`https://neurapi.neurawiki.my.id/api/etc/code/${id}?limit=${limit}`, { next: { revalidate: 1800 } });
  if (!res.ok) throw new Error(`API event ${res.status}`);
  const json = await res.json();
  return json.data || [];
}
