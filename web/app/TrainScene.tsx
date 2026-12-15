import { useId, type ReactNode } from "react";
import { Character } from "./Character";
import "./train-scene.css";

// Each layer travels one window width. Its second copy becomes the first.
function Passing({
  seconds,
  children,
}: {
  seconds: number;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <g className="train-passing" style={{ animationDuration: seconds + "s" }}>
      <g id={id}>{children}</g>
      <use href={"#" + id} x="680" />
    </g>
  );
}

function Alps() {
  const sky = useId();
  return (
    <>
      <linearGradient id={sky} x2="0" y2="1">
        <stop stopColor="#80cefb" />
        <stop offset="1" stopColor="#fff4cc" />
      </linearGradient>
      <rect width="680" height="210" fill={`url(#${sky})`} />
      <circle cx="320" cy="68" r="44" fill="#ffffcd" opacity=".35" />
      <circle cx="320" cy="68" r="31" fill="#ffda66" />
      <Passing seconds={95}>
        {[104, 249, 490].map((x, i) => (
          <path
            key={x}
            transform={`translate(${x} ${i === 1 ? 73 : 51})`}
            d="M-50 0Q-48 -11 -34 -10Q-28 -27 -10 -21C-1 -37 27 -31 28 -12Q48 -13 51 0Z"
            fill="#fffdf3"
            opacity=".9"
          />
        ))}
      </Passing>
      <Passing seconds={44}>
        <path
          d="M0 113L90 46L163 127L238 74L303 129L388 45L451 104L484 80L561 126L614 62L680 113V201H0Z"
          fill="#6496bd"
        />
        <path
          d="M90 46L36 164L0 113L90 46M238 74L163 127L132 173H231L211 138ZM388 45L260 171L309 180L369 118L357 114ZM484 80L451 104L425 173ZM614 62L544 147L562 173Z"
          fill="#9dcbe3"
        />
        <path
          d="M49 77L90 46L120 79L94 70L82 81L78 71ZM204 98L238 74L271 102L248 95L236 107L229 93ZM339 93L388 45L432 86L405 81L400 94L381 76L373 89L363 84ZM586 96L614 62L648 88L624 84L604 99L605 87Z"
          fill="#fffaf4"
        />
      </Passing>
      <rect y="192" width="680" height="70" fill="#6fd9dd" />
      <Passing seconds={18}>
        <path
          d="M0 160Q95 90 241 154T427 142Q500 81 680 160V193H0Z"
          fill="#42998d"
        />
        <path
          d="M0 171Q61 136 159 171Q251 196 292 160Q376 132 477 176Q550 197 615 166Q653 151 680 171V194H0Z"
          fill="#99c85d"
        />
        <path d="M310 186V159H332V186M116 188V151H136V188" fill="#fff5ce" />
        <path
          d="M307 159L321 128L335 159M113 151L126 121L139 151"
          fill="#454f7c"
        />
        <circle cx="321" cy="166" r="4" fill="#507495" />
        {[68, 132, 279, 332, 383, 544].map((x, i) => (
          <g key={x} transform={`translate(${x} ${i % 2 ? 190 : 185})`}>
            <path d="M0 0V-15L10 -26L20 -15V0Z" fill="#ffffe1" />
            <path d="M20 0V-15H40V0Z" fill="#fdc779" />
            <path d="M-4 -15L8 -28H32L45 -15H18L10 -23L3 -15Z" fill="#c45245" />
            <path
              d="M7 0V-9H13V0M25 -9H29V-4H25M33 -9H37V-4H33"
              fill="#635674"
            />
          </g>
        ))}
        <path
          d="M0 188Q57 176 144 188Q233 196 311 186T457 189T680 188V196H0Z"
          fill="#559755"
        />
        <path
          d="M43 213H82M220 206H266M282 225H338M317 211H329M376 202H422M486 222H542M605 211H622"
          stroke="#d0fff2"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </Passing>
      <Passing seconds={3.6}>
        {[
          [60, 1],
          [95, 0.7],
          [220, 0.6],
          [452, 0.78],
          [480, 1.3],
          [585, 0.54],
        ].map(([x, s]) => (
          <g key={x} transform={`translate(${x} 256) scale(${s})`}>
            <path
              d="M-38 0L-16 -32H-28L-9 -63H-19L0 -107L19 -63H9L28 -32H16L38 0Z"
              fill="#19756e"
            />
            <path
              d="M-38 0L-16 -32H-28L-9 -63H-19L0 -107L-4 -72H4L-8 -41H1L-14 -7Z"
              fill="#309883"
            />
          </g>
        ))}
      </Passing>
    </>
  );
}

function Coach() {
  return (
    <>
      <path
        d="M0 0H680V330H0ZM72 55Q72 20 107 20H573Q608 20 608 55V213Q608 248 573 248H107Q72 248 72 213Z"
        fillRule="evenodd"
        fill="#ffefd1"
      />
      <rect
        x="69"
        y="17"
        width="542"
        height="234"
        rx="38"
        stroke="#52658b"
        strokeWidth="12"
        fill="none"
      />
      <path d="M0 259H680V330H0Z" fill="#d1966c" />
      <path d="M0 259H680" stroke="#ffe2a6" strokeWidth="8" />
      {["translate(0)", "translate(680) scale(-1 1)"].map((transform) => (
        <g key={transform} transform={transform}>
          <path d="M0 70H55Q83 70 87 101L114 330H0Z" fill="#3c507c" />
          <path d="M0 79H52Q74 79 78 109L102 330H0" fill="#5973ad" />
          <path
            d="M0 80H50Q67 80 71 96L78 165Q79 173 70 173H0"
            fill="#fff8e9"
          />
          <path d="M0 158H76" stroke="#ebbfa4" strokeWidth="6" />
          <path d="M33 176L52 330" stroke="#415d98" strokeWidth="5" />
        </g>
      ))}
    </>
  );
}

function Luggage() {
  return (
    <>
      <path
        d="M48 271V251Q48 245 55 245H84Q91 245 91 251V271"
        fill="none"
        stroke="#643e4d"
        strokeWidth="10"
      />
      <rect x="-16" y="258" width="162" height="100" rx="19" fill="#ad4441" />
      <rect x="-30" y="258" width="160" height="100" rx="19" fill="#f0644d" />
      <path d="M22 258V330M100 258V330" stroke="#833f49" strokeWidth="13" />
      <path d="M22 277V288M100 277V288" stroke="#ffda6f" strokeWidth="19" />
      <g transform="translate(639 292) rotate(12)">
        <rect x="-60" y="-35" width="156" height="100" rx="26" fill="#e49725" />
        <rect x="-46" y="-24" width="130" height="100" rx="19" fill="#ffbf3f" />
        <circle r="23" cy="5" fill="#fffcdd" />
        <path d="M-20 12L-11 -3L-6 2L5 -12L20 12Z" fill="#469e94" />
      </g>
    </>
  );
}

export default function TrainScene({ speaker }: { speaker: number }) {
  return (
    <svg viewBox="0 0 680 330" className="train-scene" aria-hidden="true">
      <Alps />
      <Coach />
      <Character fox speaking={speaker === 0} />
      <Character fox={false} speaking={speaker === 1} />
      <path
        d="M65 330L109 285Q114 279 125 279H555Q566 279 571 285L615 330Z"
        fill="#ffc67d"
      />
      <path
        d="M109 285H571"
        stroke="#ffe3a0"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <Luggage />
      {[-1, 1].map((side) => (
        <g
          key={side}
          transform={`translate(${340 + side * 42} 304) rotate(${side * 9}) skewX(-20)`}
        >
          <rect x="-57" y="-15" width="114" height="35" rx="4" fill="#d99454" />
          <rect x="-57" y="-18" width="114" height="35" rx="4" fill="#fffce9" />
          <path d="M-57 -10H57" stroke="#f3634e" strokeWidth="8" />
          <path
            d="M-42 2H7M-42 9H-10M38 5H48"
            stroke="#57607b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M29 -18V17"
            stroke="#db9e74"
            strokeWidth="2"
            strokeDasharray="4"
          />
        </g>
      ))}
    </svg>
  );
}
