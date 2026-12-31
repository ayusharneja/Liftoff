// Muscle map. Half figures are drawn once and mirrored.
const FRONT={
 traps:['M100 62 L112 66 L124 76 L100 76Z'],
 shoulders:['M126 77 Q146 78 149 100 Q150 112 143 116 Q134 104 122 92Z'],
 chest:['M102 80 L122 79 Q122 92 138 108 Q132 124 116 125 Q104 124 102 118Z'],
 biceps:['M143 119 Q152 118 154 134 Q155 150 149 156 Q139 150 138 132 Q138 124 143 119Z'],
 forearms:['M149 159 Q159 158 161 176 Q163 194 158 210 L151 210 Q144 186 144 168Z'],
 abdominals:['M102 128 L117 128 L117 144 L102 144Z','M102 147 L117 147 L116 162 L102 162Z','M102 165 L116 165 Q114 186 102 196Z','M120 128 L132 122 Q130 150 131 172 L119 184Z'],
 abductors:['M131 176 Q140 186 141 204 L134 200 L124 187Z'],
 adductors:['M102 200 L117 208 Q117 236 108 252 Q102 230 102 200Z'],
 quadriceps:['M121 192 Q138 202 141 226 Q141 262 131 286 L112 286 Q106 268 112 250 Q121 232 121 192Z'],
 calves:['M112 302 L130 302 Q136 322 128 350 L123 372 L115 372 Q110 336 112 302Z'],
};
const BACK={
 traps:['M100 60 L112 66 L128 76 L112 92 Q106 108 100 120Z'],
 shoulders:['M130 77 Q147 79 149 100 Q149 110 143 114 Q132 104 118 90Z'],
 'middle back':['M114 94 L130 106 Q128 122 118 128 L101 126 Q110 112 114 94Z'],
 lats:['M132 110 Q138 126 131 152 L118 172 L102 160 L102 131 L119 131 Q130 124 132 110Z'],
 'lower back':['M102 164 L116 175 L117 188 L102 188Z'],
 triceps:['M143 117 Q153 118 155 136 Q155 150 150 157 Q140 152 138 134 Q138 124 143 117Z'],
 forearms:['M150 160 Q159 159 161 176 Q163 194 158 210 L151 210 Q144 186 144 168Z'],
 glutes:['M102 192 L120 190 Q140 196 141 216 Q138 234 120 234 Q104 232 102 224Z'],
 hamstrings:['M103 236 Q124 240 140 230 Q141 262 131 290 L112 290 Q104 264 103 236Z'],
 calves:['M111 300 L131 300 Q139 322 129 346 L123 372 L115 372 Q107 330 111 300Z'],
};
const SHELL='M100 14 Q117 14 117 36 Q116 50 109 56 L110 64 Q128 74 138 75 Q152 80 152 108 Q158 128 158 150 Q166 176 163 208 Q166 226 160 230 Q152 230 151 212 Q142 186 141 160 L136 128 Q132 150 134 172 Q144 190 144 218 Q144 262 134 290 Q142 322 131 350 L127 376 Q136 388 128 390 L112 390 Q111 340 109 300 Q104 270 101 230 L100 200Z';
export function bodySVG(colorOf,labelOf){
  const fig=(m,x,name)=>{const half=`<path d="${SHELL}" class="shell"/>`+Object.entries(m).flatMap(([k,ps])=>ps.map(d=>`<path d="${d}" fill="${colorOf(k)}" class="mus" data-a="muscle" data-m="${k}"><title>${labelOf(k)}</title></path>`)).join('');
    return `<g transform="translate(${x} 0)">${half}<g transform="matrix(-1 0 0 1 200 0)">${half}</g><text x="100" y="412" text-anchor="middle">${name}</text></g>`};
  return `<svg class="body" viewBox="28 4 324 416" role="img" aria-label="Muscle ranks, front and back">${fig(FRONT,0,'Front')}${fig(BACK,152+28,'Back')}</svg>`;
}
export const MUSCLES=[...new Set([...Object.keys(FRONT),...Object.keys(BACK)])];
