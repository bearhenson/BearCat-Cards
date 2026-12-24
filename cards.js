/* How the cards look, front and back. Every size on a card comes from --w,
   the card's width (cards.css), so a card looks the same anywhere.

     Cards.face(12)            // the king of spades, drawn
     Cards.face(12, "a.jpg")   // with a photo in place of the drawing
     Cards.back("b.jpg")       // a photo back; the BearCat back without one

   Faces are 0 to 51: spades, hearts, clubs, diamonds, ace to king. The kings
   are bears, the queens are cats and the jacks are bearcats, each suit with
   its own robes and its own fur. */
(() => {
  "use strict";

  const LETTERS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const suitOf = (face) => Math.floor(face / 13);
  const rankOf = (face) => (face % 13) + 1;

  const SUIT_PATHS = [
    "M50 4C62 26 94 42 94 66a22 22 0 0 1-37 16c1 6 4 11 9 14H34c5-3 8-8 9-14A22 22 0 0 1 6 66C6 42 38 26 50 4Z",
    "M50 94C22 70 5 54 5 32A24 24 0 0 1 50 21 24 24 0 0 1 95 32C95 54 78 70 50 94Z",
    "M50 4a22 22 0 0 1 19 33 22 22 0 1 1-12 38c1 9 4 16 9 21H34c5-5 8-12 9-21A22 22 0 1 1 31 37 22 22 0 0 1 50 4Z",
    "M50 3C60 22 72 36 87 50 72 64 60 78 50 97 40 78 28 64 13 50 28 36 40 22 50 3Z",
  ];
  const PAW = `<path d="M50 47C63 47 74 61 74 70C74 78 66 80 60 77Q50 73 40 77C34 80 26 78 26 70C26 61 37 47 50 47Z"/>
    <ellipse cx="25" cy="47" rx="7.5" ry="10" transform="rotate(-24 25 47)"/><ellipse cx="41" cy="31" rx="7.5" ry="11" transform="rotate(-8 41 31)"/>
    <ellipse cx="59" cy="31" rx="7.5" ry="11" transform="rotate(8 59 31)"/><ellipse cx="75" cy="47" rx="7.5" ry="10" transform="rotate(24 75 47)"/>`;

  // Where the suit marks go on the number cards: [across, down] in percent.
  const L = 14, M = 50, R = 86;
  const PIPS = {
    2: [[M, 12], [M, 88]],
    3: [[M, 12], [M, 50], [M, 88]],
    4: [[L, 12], [R, 12], [L, 88], [R, 88]],
    5: [[L, 12], [R, 12], [M, 50], [L, 88], [R, 88]],
    6: [[L, 12], [R, 12], [L, 50], [R, 50], [L, 88], [R, 88]],
    7: [[L, 12], [R, 12], [M, 31], [L, 50], [R, 50], [L, 88], [R, 88]],
    8: [[L, 12], [R, 12], [M, 31], [L, 50], [R, 50], [M, 69], [L, 88], [R, 88]],
    9: [[L, 10], [R, 10], [L, 37], [R, 37], [M, 50], [L, 63], [R, 63], [L, 90], [R, 90]],
    10: [[L, 10], [R, 10], [M, 23], [L, 37], [R, 37], [L, 63], [R, 63], [M, 77], [L, 90], [R, 90]],
  };

  const make = (cls, ...content) => {
    const el = document.createElement("div");
    el.className = cls;
    el.append(...content);
    return el;
  };
  const drawn = (cls, html) => { const el = make(cls); el.innerHTML = html; return el; };

  function suitMark(suit, cls = "") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("class", `sol-suit ${cls}`);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<path d="${SUIT_PATHS[suit]}"/>`;
    return svg;
  }
  function picture(src) {
    const img = document.createElement("img");
    img.referrerPolicy = "no-referrer";
    img.draggable = false;
    img.alt = "";
    img.src = src;
    return img;
  }

  // ---------- The court: half a figure in a box 100 wide and 70 tall ----------
  const GOLD = "#E3AE3C", DEEP = "#A8741A", INK = "#2B2230", CREAM = "#FFF8EA";
  //              robe       dark       paper      bear: fur, muzzle   cat: fur, stripes, muzzle    bearcat: fur, face
  const COURT = [
    { robe: "#2D3F7F", dark: "#1C2957", tint: "#E6EAF6", bear: ["#7C5038", "#E2B891"], cat: ["#8D93A6", "#676D82", "#F4F1EE"], bearcat: ["#4A4550", "#CFC7C4"] },
    { robe: "#B82A45", dark: "#7F172D", tint: "#FBE6E4", bear: ["#F1E9DC", "#FFFFFF"], cat: ["#EE9A3A", "#C96F1C", "#FFE9CC"], bearcat: ["#6B4636", "#E9CFB4"] },
    { robe: "#23705B", dark: "#13483A", tint: "#E1F0E7", bear: ["#4B3A35", "#C79A73"], cat: ["#F5EBDD", "#8A6248", "#FFFFFF"], bearcat: ["#5D5A52", "#DDD5BF"] },
    { robe: "#C76420", dark: "#8A3F0F", tint: "#FCEBD8", bear: ["#C68642", "#F6DDB4"], cat: ["#3B3640", "#292530", "#F6F0EC"], bearcat: ["#8A5330", "#F3DDBE"] },
  ];
  const eyes = (y, gap, rx = 2.5, ry = 3) => [50 - gap, 50 + gap].map((x) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK}"/><circle cx="${x + 0.9}" cy="${y - 1.1}" r=".85" fill="#fff"/>`).join("");

  function bust(rank, suit) {
    const c = COURT[suit];
    const robe = `<path d="M3 70Q6 51 32 47H68Q94 51 97 70Z" fill="${c.robe}"/>
      <path d="M3 70Q4.5 60 13 54Q14 64 20 70ZM97 70Q95.5 60 87 54Q86 64 80 70Z" fill="${c.dark}"/>
      <path d="M13 54Q14 64 20 70M87 54Q86 64 80 70" fill="none" stroke="${GOLD}" stroke-width="1.3"/>`;
    const emblem = `<g transform="translate(44.5 57.5) scale(.11)" fill="${CREAM}"><path d="${SUIT_PATHS[suit]}"/></g>`;
    if (rank === 13) {
      const [fur, muzzle] = c.bear;
      const ear = suit === 1 ? "#E9B9AE" : muzzle;
      return `${robe}
        <path d="M27 47Q50 66 73 47L78 53Q50 78 22 53Z" fill="${CREAM}" stroke="${DEEP}" stroke-width=".7"/>
        <path d="M31 53.5l1.5 3M40 58.5l1 3M60 58.5l-1 3M69 53.5l-1.5 3" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="50" cy="65" r="4.5" fill="${GOLD}" stroke="${DEEP}" stroke-width=".7"/><circle cx="50" cy="65" r="2" fill="${c.robe}"/>
        <g fill="${fur}"><circle cx="30" cy="22" r="8.5"/><circle cx="70" cy="22" r="8.5"/><ellipse cx="50" cy="35" rx="24.5" ry="21"/></g>
        <circle cx="30" cy="22" r="4.3" fill="${ear}"/><circle cx="70" cy="22" r="4.3" fill="${ear}"/>
        <ellipse cx="50" cy="43" rx="12" ry="9" fill="${muzzle}"/>${eyes(33.5, 9.5)}
        <path d="M44.5 38.5Q50 36 55.5 38.5Q54.5 43.5 50 43.5Q45.5 43.5 44.5 38.5Z" fill="${INK}"/>
        <path d="M50 43V46M44.5 46.5Q47.5 49.5 50 46.5Q52.5 49.5 55.5 46.5" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M34 19L31 3L41 10.5L50 1L59 10.5L69 3L66 19Q50 14.5 34 19Z" fill="${GOLD}" stroke="${DEEP}" stroke-width=".9" stroke-linejoin="round"/>
        <path d="M34 19Q50 14.5 66 19L65.5 22.5Q50 18 34.5 22.5Z" fill="${c.robe}" stroke="${DEEP}" stroke-width=".7"/>
        <g fill="${CREAM}" stroke="${DEEP}" stroke-width=".6"><circle cx="31" cy="3.5" r="1.9"/><circle cx="50" cy="2.3" r="2"/><circle cx="69" cy="3.5" r="1.9"/></g>`;
    }
    if (rank === 12) {
      const [fur, stripe, muzzle] = c.cat;
      return `${robe}
        <path d="M24 49Q28 44 34 48Q38 43 43 48Q50 43 57 48Q62 43 66 48Q72 44 76 49Q74 58 50 60Q26 58 24 49Z" fill="${CREAM}" stroke="${DEEP}" stroke-width=".7"/>
        <g fill="#fff" stroke="${DEEP}" stroke-width=".5"><circle cx="38" cy="57" r="1.9"/><circle cx="44" cy="59" r="1.9"/><circle cx="56" cy="59" r="1.9"/><circle cx="62" cy="57" r="1.9"/></g>
        <path d="M50 57l4 5-4 6-4-6Z" fill="${GOLD}" stroke="${DEEP}" stroke-width=".7"/>
        <g fill="${fur}"><path d="M25 35L25 7L45 20ZM75 35L75 7L55 20Z" stroke="${fur}" stroke-width="2" stroke-linejoin="round"/><ellipse cx="50" cy="34" rx="25.5" ry="20"/></g>
        <path d="M28.5 24L28.5 13L37 19ZM71.5 24L71.5 13L63 19Z" fill="#F0B9AE"/>
        <path d="M25 33H32M26 38.5L32.5 37M75 33H68M74 38.5L67.5 37M50 18V24M44.5 19L45.5 24M55.5 19L54.5 24" stroke="${stripe}" stroke-width="2.2" stroke-linecap="round"/>
        <ellipse cx="50" cy="43" rx="10.5" ry="7.5" fill="${muzzle}"/>
        <path d="M34 34Q40 27.5 46 34Q40 38.5 34 34ZM66 34Q60 27.5 54 34Q60 38.5 66 34Z" fill="${suit === 2 ? "#7FC4E8" : suit === 1 ? "#8CC98A" : "#F2CC55"}" stroke="${INK}" stroke-width="1"/>
        <ellipse cx="40.3" cy="33.5" rx="1.7" ry="2.9" fill="${INK}"/><ellipse cx="59.7" cy="33.5" rx="1.7" ry="2.9" fill="${INK}"/>
        <path d="M33.5 33L30.5 30.5M66.5 33L69.5 30.5" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M47 39.5H53L50 42.7Z" fill="#D8697A"/>
        <path d="M50 42.5V44M45.5 44.5Q48 47 50 44.5Q52 47 54.5 44.5M38 42L22 40M38 44.5L23 46.5M62 42L78 40M62 44.5L77 46.5" fill="none" stroke="${INK}" stroke-width=".9" stroke-linecap="round"/>
        <path d="M36 17.5Q37 9 40.5 7Q42 11 45 10.5Q46 5 50 1Q54 5 55 10.5Q58 11 59.5 7Q63 9 64 17.5Q50 12.5 36 17.5Z" fill="${GOLD}" stroke="${DEEP}" stroke-width=".9" stroke-linejoin="round"/>
        <circle cx="50" cy="9.5" r="2.5" fill="${c.robe}" stroke="${CREAM}" stroke-width=".7"/><circle cx="41.5" cy="13" r="1.3" fill="${CREAM}"/><circle cx="58.5" cy="13" r="1.3" fill="${CREAM}"/>`;
    }
    const [fur, face] = c.bearcat;
    return `${robe}
      <path d="M30 47L50 70L70 47L62 45H38Z" fill="${CREAM}" stroke="${DEEP}" stroke-width=".7"/>${emblem}
      <path d="M27 24L18 11L24 13L24 6L30 12L34 9L36 20ZM73 24L82 11L76 13L76 6L70 12L66 9L64 20Z" fill="${fur}" stroke="${fur}" stroke-width="1.5" stroke-linejoin="round"/>
      <ellipse cx="50" cy="35" rx="25" ry="19.5" fill="${fur}"/>
      <path d="M50 27Q58 20 67 28Q73 36 62 42Q58 51 50 51Q42 51 38 42Q27 36 33 28Q42 20 50 27Z" fill="${face}"/>
      <path d="M33 34Q38 26 45 32Q43 39 37 39ZM67 34Q62 26 55 32Q57 39 63 39Z" fill="${fur}" opacity=".75"/>${eyes(34, 10, 2.6, 2.9)}
      <ellipse cx="50" cy="41.5" rx="4.3" ry="3" fill="${INK}"/>
      <path d="M50 44V45.5M45 46Q50 50 55 46" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M36 43L23 42M37 45.5L25 48M64 43L77 42M63 45.5L75 48" stroke="${INK}" stroke-width=".7" stroke-linecap="round" opacity=".6"/>
      <path d="M27 20Q29 6 50 5Q71 6 73 20Q50 11 27 20Z" fill="${c.robe}"/><path d="M26 21Q50 11 74 21L73 25.5Q50 16 27 25.5Z" fill="${GOLD}" stroke="${DEEP}" stroke-width=".7"/>
      <path d="M64 14Q66 1 82 -1Q83 8 72 13L66 17Z" fill="${CREAM}" stroke="${DEEP}" stroke-width=".8"/><path d="M65.5 15.5Q71 7 79 2" fill="none" stroke="${DEEP}" stroke-width=".7"/>`;
  }

  /** A framed portrait: two halves that read either way up, or on a small
   *  card just the one, so it's still easy to make out (cards.css picks). */
  function court(face) {
    const rank = rankOf(face), suit = suitOf(face), { tint, robe } = COURT[suit];
    const rays = Array.from({ length: 12 }, (_, i) => `<path d="M50 38L${50 + 90 * Math.cos((i * Math.PI) / 6 - 0.13)} ${38 + 90 * Math.sin((i * Math.PI) / 6 - 0.13)}L${50 + 90 * Math.cos((i * Math.PI) / 6 + 0.13)} ${38 + 90 * Math.sin((i * Math.PI) / 6 + 0.13)}Z"/>`).join("");
    const half = `<svg y="1" width="100" height="65" viewBox="0 -2 100 65">${bust(rank, suit)}</svg>`;
    const back = (h) => `<rect width="100" height="${h}" fill="${tint}"/><g fill="${robe}" opacity=".07">${rays}</g>`;
    return drawn("sol-court", `
      <svg class="two" viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${back(130)}
        <g>${half}</g><g transform="rotate(180 50 65)">${half}</g>
        <path d="M0 65H100" stroke="${GOLD}" stroke-width="2.4"/><path d="M0 65H100" stroke="${DEEP}" stroke-width=".6"/></svg>
      <svg class="one" viewBox="0 -4 100 78" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${back(78)}${bust(rank, suit)}</svg>`);
  }

  /** The front of a card. The strip along the top (rank and suit) stays in
   *  sight when other cards are laid over it. */
  function face(id, photo) {
    const rank = rankOf(id), suit = suitOf(id);
    const card = make(`sol-face ${suit % 2 ? "red" : "black"}`);
    const index = (cls = "") => {
      const b = document.createElement("b");
      b.textContent = LETTERS[rank - 1];
      return make(`sol-index ${cls}`, b, suitMark(suit));
    };
    card.append(index());
    if (photo) card.append(make("sol-photo", picture(photo)));
    else if (rank > 10) card.append(court(id));
    else if (rank === 1) {
      // Each ace has a paw print in it.
      card.append(drawn("sol-ace", `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${SUIT_PATHS[suit]}" fill="currentColor"/>
        <g transform="translate(${[31, 30, 32, 31][suit]} ${[42, 23, 30, 31][suit]}) scale(${[0.38, 0.4, 0.36, 0.38][suit]})" fill="#FFFDF8">${PAW}</g></svg>`));
    } else {
      const field = make("sol-pips");
      for (const [x, y] of PIPS[rank]) {
        const mark = suitMark(suit, y > 50 ? "turned" : "");
        mark.style.left = x + "%";
        mark.style.top = y + "%";
        field.append(mark);
      }
      card.append(field, make("sol-one", suitMark(suit))); // a small card shows one big mark instead
    }
    if (!photo && rank < 11) card.append(index("turned"));
    return card;
  }

  const back = (photo) => (photo ? make("sol-back", picture(photo)) : make("sol-back classic"));

  /** A character's head and shoulders, for a round frame. */
  function portrait(id) {
    const c = COURT[suitOf(id)];
    const el = drawn("vs-portrait", `<svg viewBox="9 -6 82 82"><rect x="0" y="-10" width="100" height="100" fill="${c.tint}"/>${bust(rankOf(id), suitOf(id))}</svg>`);
    el.setAttribute("aria-hidden", "true");
    return el;
  }

  globalThis.Cards = { face, back, portrait, suitMark, suitOf, rankOf };
})();
