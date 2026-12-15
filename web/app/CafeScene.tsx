import { Character } from "./Character";
import type { Level } from "./course";

function Cup({ x, dark }: { x: number; dark?: boolean }) {
  return (
    <g transform={`translate(${x} 293)`}>
      <g className={dark ? "coffee" : "tea"}>
        <ellipse rx="51" ry="8" fill="#874131" opacity=".18" />
        <ellipse cy="-4" rx="42" ry="6" fill="#fff5dc" />
        <circle
          cx="25"
          cy="-25"
          r="12"
          stroke="#fff5dc"
          strokeWidth="7"
          fill="none"
        />
        <path d="M-29 -40H29Q29 -2 0 -4Q-29 -2 -29 -40" fill="#fff5dc" />
        <ellipse cy="-40" rx="29" ry="7" fill="white" />
        <ellipse cy="-40" rx="24" ry="4" fill={dark ? "#643520" : "#d5772f"} />
        <path
          className="steam"
          d="M-7 -50Q-14 -58 -7 -65T-7 -79M6 -53Q-1 -60 6 -68"
          stroke="white"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

export default function CafeScene({
  speaker,
  level,
}: {
  speaker: number;
  level: Level;
}) {
  const evening = level.startsWith("C");
  const rain = level === "A2";
  return (
    <svg className="cafe" viewBox="0 0 680 330" aria-hidden="true">
      <rect
        width="680"
        height="330"
        fill={evening ? "#c4b8ed" : rain ? "#acd6ea" : "#bfebff"}
      />
      <circle
        cx="432"
        cy="80"
        r="35"
        fill={evening ? "#fff6cf" : rain ? "#dbf4ff" : "#ffda79"}
      />
      <path
        d="M0 85h115v27h87v28h60v-36h44v83h70v-51h34v-32h63V89h122v29h85v170H0"
        fill="#736bac"
        opacity=".22"
      />
      <g fill="#4a839c">
        <path d="M335 219l4 -121h4l4 121" />
        <path d="M341 86V43" stroke="#4a839c" strokeWidth="3" />
        <circle cx="341" cy="100" r="15" />
        <rect x="322" y="98" width="38" height="6" rx="3" />
      </g>
      <path
        d="M0 170Q95 115 189 171Q228 148 275 183Q323 156 363 183Q430 121 526 151Q601 107 680 158V280H0"
        fill="#7fae80"
      />
      <path
        d="M0 187Q37 156 95 194T212 201Q259 172 297 204Q371 159 469 201Q540 150 619 191L680 162V280H0"
        fill="#4a947e"
      />
      {rain && (
        <g
          className="rain"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".7"
        >
          {Array.from({ length: 55 }, (_, i) => (
            <path key={i} d={`M${(i * 53) % 697} ${(i * 79) % 171}l-5 12`} />
          ))}
        </g>
      )}
      <path d="M0 225H680" stroke="#f8cb97" strokeWidth="15" />
      <rect x="4" width="23" height="300" fill="#ba6953" />
      <rect x="653" width="23" height="300" fill="#ba6953" />
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${i * 68} 0)`}
          d="M0 0H68V22C68 61 0 61 0 22Z"
          fill={i % 2 === 0 ? "#fff5d6" : "#f56c4a"}
        />
      ))}
      <rect y="0" width="680" height="19" fill="#fff" opacity=".16" />
      {rain && (
        <g transform="translate(48 180) rotate(-8)">
          <path
            d="M0 85V5Q0 -11 11 -11Q22 -11 22 5"
            fill="none"
            stroke="#573934"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M-21 17L0 123L21 17Q12 11 0 17Q-10 11 -21 17"
            fill="#ffcd1b"
          />
          <path d="M0 17L0 123L12 15Q6 13 0 17" fill="#f3a90c" />
          <path d="M-16 45H16" stroke="#a96438" strokeWidth="6" />
        </g>
      )}
      <Character fox speaking={speaker === 0} />
      <Character fox={false} speaking={speaker === 1} />
      <rect y="267" width="680" height="63" fill="#efb372" />
      <rect y="267" width="680" height="8" fill="#ffd7a3" />
      <rect y="319" width="680" height="11" fill="#cf7d51" />
      <Cup x={170} />
      <Cup x={510} dark />
      {level === "B1" || level === "B2" ? (
        <g transform="translate(340 285) rotate(-6)">
          <rect x="-63" y="-35" width="126" height="52" rx="6" fill="#704a64" />
          <rect x="-62" y="-40" width="124" height="52" rx="5" fill="#fff3d4" />
          <path
            d="M-62 -40Q-35 -50 0 -41Q30 -53 62 -40V5Q30 -6 0 4Q-35 -5 -62 5Z"
            fill="#fffdfa"
          />
          <path d="M0 -41V5" stroke="#f4d0a6" strokeWidth="3" />
          {[-1, 1].map((side) => (
            <path
              key={side}
              d="M10 -30H50M10 -22H42M10 -14H47"
              transform={`scale(${side} 1)`}
              stroke="#b3bfcb"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}
          <path d="M9 1V23L16 17L23 23V-2Z" fill="#ec674d" />
        </g>
      ) : (
        <g className="cake">
          <ellipse
            cx="340"
            cy="299"
            rx="77"
            ry="9"
            fill="#a14a34"
            opacity=".22"
          />
          <ellipse cx="340" cy="293" rx="72" ry="11" fill="#def9ff" />
          <path d="M288 251H390V291L288 286Z" fill="#984e2d" />
          <path d="M288 269L390 267V276L288 275Z" fill="#fbd988" />
          <path
            d="M288 251L365 234Q389 234 390 251V258L288 260Z"
            fill="#fff4cf"
          />
          <path
            d="M347 234Q345 215 362 212"
            stroke="#317867"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="347" cy="234" r="12" fill="#e34746" />
        </g>
      )}
    </svg>
  );
}
