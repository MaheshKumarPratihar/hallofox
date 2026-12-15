import { useId } from "react";

export function Character({
  fox,
  speaking,
}: {
  fox: boolean;
  speaking: boolean;
}) {
  const fur = fox ? "#fc8b2f" : "#b46b47";
  const gradient = useId();
  const shirt = fox ? "#278c84" : "#545486";
  const ink = "#402433";
  return (
    <g
      className={fox ? "fina" : "bruno"}
      transform={fox ? "translate(175 176)" : "translate(505 176) scale(-1 1)"}
    >
      <defs>
        <linearGradient id={gradient} x2="0.35" y2="1">
          <stop stopColor={fox ? "#ffb238" : "#df9a61"} />
          <stop offset=".65" stopColor={fox ? "#ff781d" : "#b46946"} />
          <stop offset="1" stopColor={fox ? "#d95319" : "#8a4734"} />
        </linearGradient>
      </defs>
      <g className={speaking ? "talker" : "listener"}>
        <g className="torso">
          <path d="M-89 123Q-80 32 -14 33Q59 25 77 123" fill={shirt} />
          <path
            d="M-46 48 Q-4 113 40 48"
            fill="none"
            stroke="#fff4cc"
            strokeWidth="11"
          />
          <path
            d="M-78 93 Q-36 103 -8 119"
            fill="none"
            stroke="#17263d"
            strokeWidth="10"
            opacity=".12"
          />
          <g className="head">
            {[-1, 1].map((side) => (
              <g key={side} transform={`scale(${side} 1)`}>
                {fox ? (
                  <g className="ear">
                    <path
                      d="M35 -60Q84 -130 88 -99Q103 -40 79 -9Z"
                      fill={fur}
                    />
                    <path
                      d="M47 -54Q66 -77 79 -90Q88 -58 73 -30Z"
                      fill="#c45130"
                    />
                  </g>
                ) : (
                  <>
                    <circle cx="69" cy="-57" r="32" fill={fur} />
                    <circle cx="69" cy="-57" r="18" fill="#774037" />
                  </>
                )}
              </g>
            ))}
            <path
              fill={`url(#${gradient})`}
              d={
                fox
                  ? "M-100 11Q-92 -26 -67 -51Q-12 -103 51 -64Q83 -41 98 11Q55 67 5 64Q-58 66 -100 11"
                  : "M-89 -2C-89 -109 90 -109 90 -2C90 89 -89 89 -89 -2"
              }
            />
            <path
              d="M-25 -70Q-45 -94 -15 -75Q-18 -94 13 -74"
              fill={fox ? "#ffac32" : "#d68d58"}
            />
            {fox ? (
              <path
                d="M-98 13Q-52 -22 14 19Q63 -16 97 12Q58 67 6 65Q-59 67 -98 13"
                fill="#fff5da"
              />
            ) : (
              <ellipse cx="13" cy="21" rx="46" ry="33" fill="#f3bf85" />
            )}
            <g className="eyes">
              {[-25, 55].map((x) => (
                <g key={x}>
                  <ellipse cx={x} cy="-15" rx="8" ry="12" fill={ink} />
                  <circle cx={x + 2} cy="-20" r="3" fill="white" />
                  <path
                    d={`M${x - 10} -37 q8 -8 19 -3`}
                    fill="none"
                    stroke={ink}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </g>
            <ellipse
              cx="-53"
              cy="9"
              rx="13"
              ry="6"
              fill="#ee805a"
              opacity=".6"
            />
            <ellipse
              cx="73"
              cy="9"
              rx="10"
              ry="5"
              fill="#ee805a"
              opacity=".6"
            />
            <path d="M2 7C1 -4 35 -4 34 7Q18 32 2 7" fill={ink} />
            <g className="mouth">
              <path d="M0 26Q17 33 35 26C32 55 6 55 0 26Z" fill={ink} />
              <path d="M8 41Q17 31 28 41Q19 52 8 41Z" fill="#f66c64" />
            </g>
            {!fox && (
              <g stroke={ink} strokeWidth="4" fill="none">
                <circle cx="-24" cy="-13" r="26" />
                <circle cx="55" cy="-13" r="26" />
                <path d="M2 -15Q16 -25 29 -15M-50 -19L-86 -27" />
              </g>
            )}
          </g>
        </g>
        <g className="paw">
          <path
            d="M53 118Q86 116 93 86"
            stroke={shirt}
            strokeWidth="43"
            fill="none"
          />
          <g fill={fox ? "#80443a" : fur}>
            <ellipse cx="94" cy="79" rx="20" ry="21" />
            <circle cx="79" cy="78" r="9" />
            <circle cx="84" cy="64" r="8" />
            <circle cx="97" cy="60" r="9" />
            <circle cx="109" cy="69" r="8" />
          </g>
        </g>
        {speaking && (
          <path
            d="M108 -14l11 -7m-8 22h15m-18 15 11 7"
            stroke={shirt}
            strokeWidth="6"
            strokeLinecap="round"
          />
        )}
      </g>
    </g>
  );
}
