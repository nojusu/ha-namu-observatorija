/* Namų observatorija – The default isometric house SVG on the Overview, used when no floor plan is saved. */

/* ------------------------------------------------------------ the scene */
export const SCENE = `
<svg viewBox="0 0 1000 560" role="img" aria-label="Namas su saulės elektrine, tinklu ir šilumos siurbliu">
<defs>
 <linearGradient id="skyDay" x2="0" y2="1"><stop stop-color="#1f2a44"/><stop offset="1" stop-color="#11131c"/></linearGradient>
 <linearGradient id="skyNightG" x2="0" y2="1"><stop stop-color="#0d1222"/><stop offset="1" stop-color="#0b0e17"/></linearGradient>
 <linearGradient id="wall"><stop stop-color="#3a4570"/><stop offset="1" stop-color="#2a3150"/></linearGradient>
 <linearGradient id="pv" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e7c983"/><stop offset=".5" stop-color="#f6e2a8"/><stop offset="1" stop-color="#c9a35e"/></linearGradient>
 <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#5b6a95" stroke-opacity=".12"/></pattern>
 <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>
</defs>
<rect width="1000" height="560" fill="url(#skyDay)"/>
<rect id="skyNight" width="1000" height="560" fill="url(#skyNightG)" opacity="0"/>
<rect width="1000" height="560" fill="url(#grid)"/>
<g id="stars" opacity="0" fill="#dce1ff">
 <circle cx="120" cy="140" r="1.3" class="twinkle"/><circle cx="260" cy="90" r="1"/><circle cx="340" cy="170" r="1.2" class="twinkle" style="animation-delay:1s"/>
 <circle cx="450" cy="70" r="1"/><circle cx="610" cy="120" r="1.4" class="twinkle" style="animation-delay:2s"/><circle cx="890" cy="160" r="1"/><circle cx="930" cy="60" r="1.2" class="twinkle"/>
</g>
<circle id="orbHalo" cx="770" cy="100" r="80" fill="#f5c56b" opacity=".06" filter="url(#soft)"/>
<circle id="orb" cx="770" cy="100" r="44" fill="#f5c56b" opacity=".16"/>
<g id="rays" stroke="#f5c56b" stroke-width="2" opacity=".0" style="transition:opacity 1.2s">
 <path class="flow" d="M735 128 L668 196" style="--dur:2.2s"/><path class="flow" d="M752 142 L712 214" style="--dur:2.6s"/><path class="flow" d="M722 112 L622 190" style="--dur:2.4s"/>
</g>
<path d="M55 470 500 270 950 450 490 550Z" fill="#1b2030"/>
<path d="M405 269 688 200 840 284 557 360Z" fill="#151a28" stroke="#5b6480"/>
<path d="M557 360 840 284 840 426 557 508Z" fill="#2c3450"/>
<path d="M405 269 557 360 557 508 405 411Z" fill="url(#wall)"/>
<path d="M405 269 495 169 688 200Z" fill="#232a40" stroke="#5b6480"/>
<path d="M495 169 643 255 840 284 688 200Z" fill="#191f30" stroke="#4a5272"/>
<g fill="#223a4a" stroke="#7fb8d0" stroke-width="1.5">
 <path d="M559 199 600 223 639 229 599 206Z"/><path d="M607 225 648 249 687 255 647 232Z"/><path d="M607 205 648 229 687 235 647 212Z"/><path d="M655 231 696 255 735 261 695 238Z"/>
</g>
<g id="pvGlow" fill="url(#pv)" opacity="0" style="transition:opacity 1.5s" filter="url(#glow)">
 <path d="M559 199 600 223 639 229 599 206Z"/><path d="M607 225 648 249 687 255 647 232Z"/><path d="M607 205 648 229 687 235 647 212Z"/><path d="M655 231 696 255 735 261 695 238Z"/>
</g>
<g>
 <path class="win" data-w="0" d="M590 382 650 365 650 436 590 454Z"/>
 <path class="win" data-w="1" d="M688 355 749 338 749 409 688 426Z"/>
 <path class="win" data-w="2" d="M438 325 479 351 479 411 438 384Z"/>
</g>
<path d="M773 330 815 319 815 432 773 444Z" fill="#1c2236" stroke="#5b6480"/>
<path d="M130 351 262 292 373 354 236 421Z" fill="#1a2030" stroke="#4a5272"/>
<path d="M236 421 373 354 373 435 236 501Z" fill="#2c3450"/>
<path d="M130 351 236 421 236 501 130 429Z" fill="#242b44"/>
<path d="M251 427 355 377 355 432 251 483Z" fill="#1c2236" stroke="#5b6480"/>
<path d="M251 440 355 390M251 453 355 403M251 466 355 416" stroke="#3c4562"/>
<path class="win" data-w="3" d="M160 380 200 404 200 440 160 416Z"/>
<g fill="#1f3a4a"><path d="M92 335 123 239 151 335Z"/><path d="M865 379 900 262 936 379Z"/></g>
<!-- grid pole -->
<g stroke="#8b90a5" stroke-width="3" fill="none" opacity=".85">
 <path d="M972 270 V452"/><path d="M952 284 H992"/><path d="M958 296 H986" stroke-width="2"/>
</g>
<path d="M958 284 C 925 300 880 300 840 298" stroke="#5b6480" stroke-width="1.5" fill="none"/>
<path id="fGrid" class="flow off" d="M958 284 C 925 300 880 300 840 298" stroke="#5dd5fb"/>
<!-- solar flow into the house -->
<circle cx="557" cy="395" r="5" fill="#f5c56b" opacity=".75"/>
<path id="fSolar" class="flow off" d="M645 238 C 615 280 575 330 557 395" stroke="#f5c56b"/>
<!-- heat pump -->
<g id="hp">
 <path d="M844 423 L858 430 L858 464 L844 457Z" fill="#1c2236" stroke="#5b6480"/>
 <path d="M858 430 L900 418 L886 411 L844 423Z" fill="#2c3450" stroke="#5b6480"/>
 <path d="M858 430 L900 418 L900 452 L858 464Z" fill="#232a40" stroke="#5b6480"/>
 <circle cx="879" cy="441" r="12" fill="#191b25" stroke="#5b6480"/>
 <g id="hpFan" class="spin" style="transform-origin:879px 441px;--dur:.9s">
  <path d="M879 441 L879 431 M879 441 L888 446 M879 441 L870 446" stroke="#5dd5fb" stroke-width="2.5" stroke-linecap="round"/>
 </g>
</g>
<path id="fHp" class="flow off" d="M846 440 C 843 434 841 430 840 422" stroke="#ffb38a"/>
<!-- labels -->
<g font-family="'Roboto Flex','Google Sans',Roboto,sans-serif" letter-spacing="0" class="isolbl">
 <text x="60" y="62" fill="#e1e1ef" font-size="15" letter-spacing="0" font-weight="500">Namai dabar</text>
 <text id="tLine" x="60" y="86" fill="#c1c5dd" font-size="12" opacity=".75">—</text>
 <text x="560" y="152" fill="#c1c5dd" font-size="12">Saulė</text>
 <text id="tSolar" x="560" y="172" fill="#f0e2bd" font-size="17" letter-spacing="0">—</text>
 <text x="990" y="232" fill="#c1c5dd" font-size="12" text-anchor="end">Tinklas</text>
 <text id="tGrid" x="990" y="252" fill="#e1e1ef" font-size="15" letter-spacing="0" text-anchor="end">—</text>
 <text x="990" y="498" fill="#c1c5dd" font-size="12" text-anchor="end">Šilumos siurblys</text>
 <text id="tHp" x="990" y="516" fill="#e1e1ef" font-size="13" letter-spacing="0" text-anchor="end">—</text>
 <text x="410" y="535" fill="#c1c5dd" font-size="12">Namai</text>
 <text id="tHome" x="470" y="535" fill="#e1e1ef" font-size="13" letter-spacing="0">—</text>
</g>
</svg>`;
