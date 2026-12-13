import React from "react";
export default function Landscape() {
  return (
    <svg className="landscape" viewBox="0 0 780 168" aria-hidden="true">
      <defs>
        <linearGradient id="mist">
          <stop stopColor="#f8f8f3" />
          <stop offset=".43" stopColor="#f8f8f3" stopOpacity="0" />
        </linearGradient>
        <g id="pine">
          <path d="M0 0L-5 16 -2 14 -9 27 -4 24 -12 39 -6 36 -15 52 -3 49 -2 59 3 59 3 49 15 52 6 36 12 39 4 24 9 27 2 14 5 16Z" />
        </g>
      </defs>
      <circle cx="495" cy="87" r="47" fill="#f1bc71" />
      <path
        fill="#dce5db"
        d="M0 145L140 95 170 105 277 59 320 78 340 74 437 110 535 68 563 75 654 30 684 39 780 0V168H0Z"
      />
      <path
        fill="#b9cec3"
        d="M0 150L195 92 245 109 375 68 400 85 427 88 492 124 590 88 615 91 735 44 780 67V168H0Z"
      />
      <path
        fill="#8faf9f"
        d="M0 153Q150 76 298 116T545 132L675 82 780 105V168H0Z"
      />
      <path fill="#588878" d="M130 168Q300 107 429 142T780 77V168Z" />
      {Array.from({ length: 130 }, (_, i) => {
        const x = 280 + i * 4,
          h = 8 + Math.abs(Math.sin(i * 138.17)) * 24,
          y = 167 - 0.0004 * (x - 320) ** 2;
        return (
          <use
            key={i}
            href="#pine"
            fill="#376b5e"
            transform={
              "translate(" + x + " " + (y - h) + ") scale(" + h / 51 + ")"
            }
          />
        );
      })}
      <path d="M260 168Q530 162 780 74V168Z" fill="#376b5e" />
      {[608, 630, 656, 702, 720, 754, 774].map((x, i) => (
        <use
          key={x}
          href="#pine"
          fill="#204e44"
          transform={
            "translate(" +
            x +
            " " +
            [105, 76, 101, 52, 78, 32, 63][i] +
            ") scale(" +
            [1.2, 1.7, 1.4, 2, 1.8, 2.5, 2][i] +
            ")"
          }
        />
      ))}
      <path
        stroke="#305346"
        fill="none"
        strokeWidth="1.6"
        d="M326 39q8 0 11 5 4-7 12-7m-48 17q6-1 9 3 3-5 9-5m50-27q6 0 9 4 3-6 10-6"
      />
      <path fill="url(#mist)" d="M0 0H780V168H0Z" />
    </svg>
  );
}
