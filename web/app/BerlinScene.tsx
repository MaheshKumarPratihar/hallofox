import { useId } from "react";
import { Character } from "./Character";

function Gate() {
  return (
    <g transform="translate(340 90)">
      <g className="gate-glints" opacity="0" fill="#fff">
        <path d="M-50 -43q0 26 19 26-19 0-19 21 0-21-19-21 19 0 19-26M51 -35q0 16 15 16-15 0-15 17 0-17-15-17 15 0 15-16" />
      </g>
      <g fill="#97543d">
        <path d="M-164 180V93h328v87h-55V42h-218v138Z" />
        <path d="M-113 42h226v10h-226Z" />
      </g>
      {[-100, -62, -24, 24, 62, 100].map((x) => (
        <g transform={`translate(${x} 45)`} key={x}>
          <path fill="#d3884d" d="M-9 0H9l2 140h-22Z" />
          <path fill="#ffe59e" d="M-9 0H2l1 140h-14Z" />
          <path fill="#ffcc72" d="M-13 1h26v12h-26ZM-14 123h28v12h-28Z" />
        </g>
      ))}
      <path fill="#b46d41" d="M-120 47V20h240v27ZM-90 20V4H90v16Z" />
      <path fill="#fcb863" d="M-112 41V18h224v23ZM-88 18V4H88v14Z" />
      <path
        fill="#ffebad"
        d="M-126 14h252v8h-252ZM-94 1H94v6H-94ZM-120 41h240v5h-240Z"
      />
      <path
        d="M-108 32H110"
        stroke="#cf7742"
        strokeWidth="9"
        strokeDasharray="9 10"
      />
      <g fill="#357e79">
        <path d="M-40 1l4-7h72l4 7ZM-5-6l3-24h4L5-6ZM-1-24l-7-8v-6l7 3 10-4-1 6Z" />
        {[-31, -16, 16, 31].map((x) => (
          <path
            key={x}
            transform={`translate(${x} 0)`}
            d="M-4-6q4-8-2-12l-2-6 7 3q7 1 4 9l2 6Z"
          />
        ))}
      </g>
    </g>
  );
}

// Fina meets Bruno in the square. The characters lean into the shot from
// opposite sides, leaving the gate and the passing birds in the middle.
export default function BerlinScene({ speaker }: { speaker: number }) {
  const sky = useId();
  return (
    <svg viewBox="0 0 680 330" aria-hidden="true" className="square">
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor="#ff9c78" />
          <stop offset=".73" stopColor="#ffe6a1" />
        </linearGradient>
      </defs>
      <rect width="680" height="330" fill={`url(#${sky})`} />
      <circle cx="427" cy="68" r="52" fill="#ffe2a6" opacity=".42" />
      <circle cx="427" cy="68" r="37" fill="#fff5c3" />
      <g fill="#fff8d5" opacity=".8" className="clouds">
        <path d="M12 63q12-20 41-13 20-40 67-27 21 3 29 23 25-2 31 17ZM377 96q4-10 23-10 24-21 49-6 21 0 30 16Z" />
        <path d="M140 97h88l-20-9h-47ZM514 33h176q-10-19-38-14-35-32-82-2-35-5-56 16Z" />
      </g>
      <path
        d="M0 123h53v-16h41v50h87v-22h40v42h186v-31h63v-22h36v22h77v-37h62v19h35v146H0Z"
        fill="#ec8a65"
      />
      <g fill="#a45861">
        <path d="M227 201l6-122h6l6 122M235 95V15h2v80" />
        <circle cx="236" cy="81" r="14" />
        <path d="M220 79h32v5h-32ZM234 24h4v8h-4Z" fill="#ffde91" />
      </g>
      <g
        className="birds"
        fill="none"
        stroke="#77495b"
        strokeWidth="3"
        strokeLinecap="round"
      >
        <path d="M260 41q9-2 13 4 3-10 14-11M288 54q6-2 10 3 3-7 9-7M254 56l6 2 5-6" />
      </g>
      <path fill="#e59b72" d="M0 221h680v109H0Z" />
      <path fill="#ffce88" d="M267 218h146l107 112H147Z" />
      <path fill="#ecab67" d="M285 225h117l19 11H262ZM251 248h171l51 24H209Z" />
      <Gate />
      {[-1, 1].map((side) => (
        <g
          key={side}
          transform={`translate(${side < 0 ? 680 : 0} 0) scale(${side} 1)`}
        >
          <path
            fill="#268681"
            d="M0 94q25-47 67-24 47-19 76 48 52-14 61 47 58 14 53 73H0Z"
          />
          <path
            fill="#156361"
            d="M0 160q53-41 95 17 45-18 83 21 62-2 77 48H0Z"
          />
          <path
            stroke="#ffe590"
            strokeWidth="5"
            d="M193 158l-8 9m15 6 8-7m29 43 7-6m-15 0 2-8"
          />
        </g>
      ))}
      <g transform="translate(-69 -21) scale(1.24)">
        <Character fox speaking={speaker === 0} />
        <path d="M104 226q59 34 134 0l-5 24q-54 32-121-3Z" fill="#ffbd2f" />
        <path
          d="M104 229q65 28 134-1"
          fill="none"
          stroke="#ffe277"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(-72 -23) scale(1.18)">
        <Character fox={false} speaking={speaker === 1} />
      </g>
      <g className="map">
        <path fill="#ffffdd" d="M333 335l-13-67 54 11 56-23 54 6-14 73Z" />
        <path fill="#99ded2" d="M331 278l44 9 47-20 50 3-11 60H342Z" />
        <path fill="#60b6c1" d="M375 287l47-20-6 65h-38Z" />
        <path
          fill="none"
          stroke="white"
          strokeWidth="6"
          d="M337 303l54-5 40 14 37-30M361 284l28 47"
        />
        <path fill="#ec5040" d="M423 294q-30-31-2-34 25 0 2 34Z" />
        <circle cx="422" cy="272" r="5" fill="#ffefdb" />
      </g>
    </svg>
  );
}
