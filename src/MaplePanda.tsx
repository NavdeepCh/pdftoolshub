import './maple-panda.css';

function Panda(){
  return <g className="maple-panda" stroke="#55291e" strokeWidth="2.4" strokeLinejoin="round">
    <path fill="#542b26" d="M-33 60Q-39 21 0 17T33 60Z"/>
    {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
      <path d="M12-24Q30-46 40-39Q48-31 37-8Z" fill="#ffefd3"/>
      <path d="M21-22Q39-42 37-27L33-14Z" fill="#6b3528" stroke="none"/>
    </g>)}
    <path d="M-40-5Q-36-31-8-31L-11-36L1-32L7-37L8-31Q36-30 40-5L45 5L40 6Q44 27 0 30Q-44 27-40 6L-45 5Z" fill="#dc5824"/>
    {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`} stroke="none">
      <path d="M8-4Q13-15 26-15Q18-11 24-5Q36-1 39 12Q31 25 9 26Q18 11 8-4" fill="#fff2d7"/>
      <path d="M9 3Q12-6 22-3Q26 7 34 12L23 19Q9 14 9 3" fill="#8c3523"/>
      <ellipse cx="16" cy="-14" rx="6" ry="3.4" fill="#fff3da" transform="rotate(14 16 -14)"/>
      <g className="maple-eye"><ellipse cx="16" cy="3" rx="4.1" ry="5.5" fill="#271a19"/><circle cx="15" cy="1" r="1.5" fill="white"/></g>
      <ellipse cx="26" cy="11" rx="5" ry="2.7" fill="#ff9981"/>
    </g>)}
    <path d="M-18 18Q-18 13-9 11Q0 1 9 11Q18 13 18 18Q17 28 0 29Q-17 28-18 18" fill="#fff4df" stroke="none"/>
    <path d="M-5 10Q0 8 5 10Q4 15 0 15T-5 10" fill="#392120" stroke="none"/>
    <path d="M-7 17Q-4 22 0 17Q4 22 7 17" fill="none" strokeLinecap="round" strokeWidth="1.8"/>
    <path d="M-26 26Q0 35 26 26L25 35Q0 46-25 35Z" fill="#207165"/>
  </g>
}

export function MaplePanda({mini=false}:{mini?:boolean}){
  return <svg className={mini?'maple-mini':'maple-scene'} viewBox={mini?'108 2 104 104':'0 0 320 148'} aria-hidden="true" fill="none">
    {!mini&&<>
      <circle cx="160" cy="78" r="68" fill="#ffbd4d" opacity=".55"/>
      <path d="M0 125Q48 84 119 117T256 108Q288 96 320 117V148H0Z" fill="#ea8a36" opacity=".23"/>
      <path d="M0 135Q44 112 115 131T242 125Q284 109 320 130V148H0Z" fill="#d95a25" opacity=".18"/>
      <ellipse cx="166" cy="136" rx="96" ry="7" fill="#83301a" opacity=".16"/>
      <g className="maple-tail" strokeLinecap="round">
        <path d="M195 116Q239 136 261 87" stroke="#54251b" strokeWidth="32"/>
        <path d="M195 116Q239 136 261 87" stroke="#d65320" strokeWidth="28"/>
        <path d="M199 117Q239 136 261 87" stroke="#ffaf52" strokeWidth="28" strokeDasharray="10 12" strokeLinecap="butt"/>
      </g>
      <path d="M101 121V84Q101 77 109 77H142L151 86H211Q219 86 219 94V123Z" fill="#d97214" stroke="#823e19" strokeWidth="2"/>
    </>}
    <g transform="translate(160 54)"><Panda/></g>
    {!mini&&<>
      <g className="maple-sheet">
        <path d="M43 23H74L86 35V76H43Q39 76 39 72V27Q39 23 43 23" fill="#fffdf6" stroke="#834225" strokeWidth="2"/>
        <path d="M74 23V35H86M48 63H76M48 68H67" stroke="#deab87" strokeWidth="2"/>
        <rect x="44" y="39" width="37" height="18" rx="4" fill="#bf3519"/>
        <text x="62" y="52" textAnchor="middle" fontSize="12" fontWeight="700" fill="white">PDF</text>
      </g>
      <path d="M106 119L104 90H214L213 119" stroke="#c39059" fill="#fff6db" strokeWidth="2"/>
    </>}
    <path d={mini?'M112 87H208V106H112Z':'M98 104Q96 97 104 97H216Q224 97 222 104L216 130Q215 136 207 136H113Q105 136 104 130Z'} fill="#ffc452" stroke="#954813" strokeWidth="2"/>
    {[-1,1].map(side=><g key={side} transform={`translate(${160+side*31} ${mini?87:97})`}>
      <g className={side===-1?'maple-paw':''}><rect x="-10" y="-8" width="20" height="16" rx="8" fill="#592b24" stroke="#40201b" strokeWidth="2"/><path d="M-4 4V1M3 4V1" stroke="#bb7856" strokeLinecap="round" strokeWidth="2"/></g>
    </g>)}
    {!mini&&<g className="maple-done">
      <circle cx="160" cy="116" r="15" fill="#166054" stroke="#fff5d6" strokeWidth="2"/>
      <path d="M153 116L158 121L167 111" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    </g>}
  </svg>
}
