import { cards, tarotName } from "../lib/content";
export default function Art({ id, rev }: { id: number; rev: boolean }) {
  const c = cards[id],
    color =
      ["#342259", "#752f27", "#174565", "#34425c", "#165541"][
        Math.floor((id - 22) / 14) + 1
      ] || "#342259",
    n = id < 22 ? 8 + (id % 7) : Math.min(c.number, 10);
  return (
    <svg
      viewBox="0 0 150 230"
      role="img"
      aria-label={tarotName(id)}
      style={{
        width: 135,
        height: 207,
        margin: "10px auto",
        transform: rev ? "rotate(180deg)" : "",
      }}
      fill="none"
      stroke="#e6c48c"
    >
      <rect width="150" height="230" fill={color} rx="10" />
      <rect x="6" y="6" width="138" height="218" rx="6" />
      <path d="M75 27L132 115L75 203L18 115Z" />
      <circle cx="75" cy="115" r="51" />
      <circle cx="75" cy="115" r="47" strokeDasharray="1 4" />
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={"rotate(" + (360 * i) / n + " 75 115)"}>
          <path d="M75 67L81 81L75 89L69 81Z" fill="#e6c48c" />
          <path d="M75 90L75 98" />
        </g>
      ))}
      <g fill="#ffe2a4" stroke="none" textAnchor="middle" fontFamily="serif">
        <text x="75" y="22">
          {c.number}
        </text>
        <text fontSize="25" x="75" y="124">
          {id < 22
            ? "✧☉☽♁♃✦♡☸∞☾☼⚖◇✥⚗♄♜☆☾☀♬◎"[id]
            : ["⚚", "♧", "†", "✪"][Math.floor((id - 22) / 14)]}
        </text>
        <text x="75" y="217" fontSize="11">
          {c.name}
        </text>
      </g>
    </svg>
  );
}
