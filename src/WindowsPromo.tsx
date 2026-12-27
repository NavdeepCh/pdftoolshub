import {MaplePanda} from './MaplePanda';
import {useEffect, useRef, useState} from 'react';
import {Pause, Play, X, ArrowUpRight} from 'lucide-react';
import './windows-promo.css';

const motionQuery = '(prefers-reduced-motion: reduce)';

function PdfPaper({x=0,y=0,rotate=0}:{x?:number;y?:number;rotate?:number}){
  return <g transform={`translate(${x} ${y}) rotate(${rotate} 17 21)`}>
    <path d="M4 0h23l9 9v39H4Q0 48 0 44V4Q0 0 4 0" fill="#fff9ee" stroke="#a96a4c" strokeWidth="1.3"/>
    <path d="M27 0v9h9" fill="#f1c7a5" stroke="#a96a4c" strokeWidth="1.3" strokeLinejoin="round"/>
    <path d="M8 31h20M8 37h14" stroke="#cfa88e" strokeWidth="1.7" strokeLinecap="round"/>
    <rect x="5" y="13" width="26" height="13" rx="3" fill="#b74327"/>
    <text x="18" y="22.4" textAnchor="middle" fill="#fff9ee" fontSize="8.5" fontWeight="700">PDF</text>
  </g>;
}
function AppMark({x=0,y=0,size=42}:{x?:number;y?:number;size?:number}){
  return <g transform={`translate(${x} ${y}) scale(${size/42})`}>
    <rect width="42" height="42" rx="12" fill="#d95224"/>
    <path d="M9 14v17a3 3 0 0 0 3 3h16M15 8h13l7 7v12a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3Z" stroke="#fff8e9" fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
    <path d="M28 8v7h7M18 20h11M18 25h8" stroke="#fff8e9" fill="none" strokeWidth="2" strokeLinecap="round"/>
  </g>;
}
function Pointer({x=0,y=0}:{x?:number;y?:number}){
  return <path transform={`translate(${x} ${y})`} d="M0 0 1 20 6 14 11 23 15 21 10 12 18 11Z" fill="#302721" stroke="#fff9ee" strokeWidth="1.7" strokeLinejoin="round"/>;
}
function Leaf({x,y,rotation,color}:{x:number;y:number;rotation:number;color:string}){
  return <g transform={`translate(${x} ${y}) rotate(${rotation})`} fill={color}>
    <path d="M0-12 3-5 9-8 7-2 13 0 6 3 8 7 2 6 0 13-2 6-8 7-6 3-13 0-7-2-9-8-3-5Z"/>
    <path d="M0-6V15" stroke="#8b4b2c" strokeWidth=".8" strokeLinecap="round" opacity=".6"/>
  </g>;
}

/** Original, articulated editorial illustration. All motion is CSS-only. */
function Character({onWave}:{onWave:()=>void}){
  return <g className="wp-character" onPointerEnter={onWave}>
    <g className="wp-character-lean">
      {/* Layered trousers, boots and corduroy jacket. */}
      <path d="M78 164 112 166 120 205 111 232 93 232 96 202 85 187 75 205 69 232 51 232 55 200 62 168Z" fill="#413a35" stroke="#342b26" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M86 189 90 172M64 202l12 3M103 203l10-2" stroke="#6e6255" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
      <path d="M50 229h21l-1 10H43q-5-5 7-10M93 230h19l13 5q4 4-2 6H91Z" fill="#5d392b" stroke="#39271f" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M44 239H69M92 241h32" stroke="#e3aa76" strokeWidth="1.5"/>
      <path d="M76 103Q85 98 96 103l24 15-2 48Q93 179 57 166l2-43Z" fill="#c45132" stroke="#743723" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M84 103 98 104 102 166 78 167Z" fill="#f9e5c7"/>
      <path d="m76 104 4 17-7 10 5 31M101 107l-6 16 9 10-3 30M61 143l8 2M110 143l7-2" fill="none" stroke="#8d3827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M64 132 64 158M68 132v22M111 132v23" stroke="#f18b54" strokeWidth=".9" opacity=".7"/>
      <g className="wp-pocket">
        <path d="M111 114Q125 110 131 132L135 151Q134 159 115 165L107 155 118 145 111 133" fill="#cb5331" stroke="#743723" strokeWidth="2"/>
        <path d="M110 154l-8 6 6 8 8-5Z" fill="#efbb8e" stroke="#8d5036"/>
      </g>
      {/* Near arm / a hand resting by their side. */}
      <g className="wp-rest-arm">
        <path d="M65 111Q54 110 48 125l-6 22 7 24 13-4-5-20 12-20Z" fill="#bb492d" stroke="#743723" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M50 168q-3 8 0 13 6 7 10-2l1-13Z" fill="#e7ac7c" stroke="#8c4d39" strokeWidth="1.4"/>
      </g>
      {/* Raised waving hand; its pivot is the shoulder, not the page. */}
      <g className="wp-wave-arm">
        <path d="M118 118q9 0 15 9l10-13 3-24 14 2-2 36q-2 11-12 16l-22 2Z" fill="#d35c36" stroke="#743723" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M146 93l14 1 1-9q4-2 6-7l3-9q1-4-2-4l-5 8 2-17q0-4-3-3l-3 15-2-20q-1-3-4 0l-1 18-4-13q-2-4-4 0l2 18-6-5q-3-1-3 3l7 14Z" fill="#efbb8e" stroke="#8d5036" strokeWidth="1.6" strokeLinejoin="round"/>
        <path d="M151 85q9-2 9-9" fill="none" stroke="#ae7353" strokeWidth="1.2" strokeLinecap="round"/>
        <path d="M146 96l14 1" stroke="#f2a064" strokeWidth="2"/>
      </g>
      <g className="wp-hover-arm">
        <path d="M118 118q9 0 15 9l10-13 3-24 14 2-2 36q-2 11-12 16l-22 2Z" fill="#d35c36" stroke="#743723" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M146 93l14 1 1-9q4-2 6-7l3-9q1-4-2-4l-5 8 2-17q0-4-3-3l-3 15-2-20q-1-3-4 0l-1 18-4-13q-2-4-4 0l2 18-6-5q-3-1-3 3l7 14Z" fill="#efbb8e" stroke="#8d5036" strokeWidth="1.6" strokeLinejoin="round"/>
        <path d="M151 85q9-2 9-9" fill="none" stroke="#ae7353" strokeWidth="1.2" strokeLinecap="round"/>
        <path d="M146 96l14 1" stroke="#f2a064" strokeWidth="2"/>
      </g>
      {/* Pointing toward the computer, and toward the download at the end. */}
      <g className="wp-point-arm">
        <path d="M113 119q8-6 15 5l10 13 33-13 5 13-39 21q-9 3-16-5l-13-16Z" fill="#d35c36" stroke="#743723" strokeWidth="2" strokeLinejoin="round"/>
        <path d="m169 125 12-7 19-2q4 1 1 4l-15 5 8 3q4 2 1 5l-14 6-7-2Z" fill="#efbb8e" stroke="#8d5036" strokeWidth="1.5" strokeLinejoin="round"/>
      </g>
      <g className="wp-think-arm">
        <path d="M117 119q12-4 19 9l4 19-11 8-17-18Z" fill="#d35c36" stroke="#743723" strokeWidth="2"/>
        <path d="M130 149q7-29-7-45l-7-10-5 5 5 16 1 29Z" fill="#efbb8e" stroke="#8d5036" strokeWidth="1.5" strokeLinejoin="round"/>
      </g>
      <g className="wp-thumb-arm">
        <path d="M118 121q10-2 18 12l13-2 7 13q-17 13-29 8l-16-16Z" fill="#d35c36" stroke="#743723" strokeWidth="2" strokeLinejoin="round"/>
        <path d="m149 131 4-12 4-13q2-4 6-2 4 4 1 15 12-1 14 3 3 6-1 14-3 8-12 9l-10-2Z" fill="#efbb8e" stroke="#8d5036" strokeWidth="1.6"/>
        <path d="M166 123l11 1M166 129l11 0M164 135l10 0" stroke="#b47a57" strokeWidth="1.2" strokeLinecap="round"/>
      </g>
      {/* Face, hair, nose, collar and three expressive mouth/eye poses. */}
      <path d="M79 92v17l9 9 11-11V92Z" fill="#dca071" stroke="#8d5036" strokeWidth="1.5"/>
      <g className="wp-head">
      <path d="M64 55q-2-23 25-26 30-4 35 23l-6 28-11 15-36-5Z" fill="#3b2b28" stroke="#392922" strokeWidth="2"/>
      <path d="M70 64q-8-9-10 0-2 7 5 12l6 1M116 63q8-6 8 3 0 8-7 12" fill="#e9af7e" stroke="#8d5036" strokeWidth="1.6"/>
      <path d="M70 47Q92 54 109 46l8 18q1 22-15 32-17 9-30-5-9-10-7-29Z" fill="#efbb8e" stroke="#8d5036" strokeWidth="1.7"/>
      <path d="M65 65q-6-12 0-23 8-14 22-14 14-2 25 7 8 7 6 23l-9-10q-18 10-35 1l-6 18Z" fill="#3d2c27"/>
      <path d="M71 40q16-13 36-1M74 46q18 5 31-2" fill="none" stroke="#785044" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M60 61Q42 47 56 32Q45 18 70 16Q83 2 104 14Q127 10 131 33Q139 48 118 61L111 42Q107 56 88 53L93 47Q80 56 71 51L66 67Z" fill="#36232a"/>
      <path d="M55 34Q55 4 85 7Q119 1 127 33Z" fill="#e48b28" stroke="#753c22" strokeWidth="2"/>
      <path d="M65 31Q65 15 78 9M78 28L84 9M94 27L92 8M109 28Q109 16 102 10" stroke="#b96421" fill="none" strokeWidth="2"/>
      <path d="M53 33Q83 18 128 27Q134 29 131 44Q86 35 55 49Q48 44 53 33Z" fill="#ffb839" stroke="#783a22" strokeWidth="2"/>
      <path d="M57 36Q86 24 125 31" stroke="#ffdc79" strokeWidth="3" strokeLinecap="round"/>
      <path d="M61 37l2 7m6-10 2 7m6-9 2 7m7-8 1 7m9-8v7m10-6v6" stroke="#d88227" strokeWidth="1.7"/>
      <g transform="translate(112 27) rotate(6)"><rect width="12" height="14" rx="2" fill="#ffefc6"/><path d="M3 4h6v6H3Zm2-2h6v6" stroke="#a83a1d" strokeWidth="1.3"/></g>
      <path d="M92 64 88 77l6 1" fill="none" stroke="#aa6a4e" strokeWidth="1.6" strokeLinecap="round"/>
      <ellipse cx="75" cy="79" rx="5" ry="2.5" fill="#d97c61" opacity=".65"/>
      <ellipse cx="109" cy="79" rx="5" ry="2.5" fill="#d97c61" opacity=".65"/>
      <g className="wp-face-smile" stroke="#392922" strokeLinecap="round" strokeWidth="2" fill="none">
        <path d="M80 84q12 11 23-1"/>
        <g className="wp-eyes" fill="#382629"><ellipse cx="81" cy="67" rx="1.7" ry="3"/><ellipse cx="105" cy="67" rx="1.7" ry="3"/></g>
        <path d="M80 59q4-3 8-1M100 58q5-2 9 1" strokeWidth="1.4"/>
      </g>
      <g className="wp-face-worry" stroke="#392922" strokeLinecap="round" strokeWidth="2" fill="none">
        <path d="M76 65l8 2M100 67l8-2M83 86q9-7 17 0M75 60l10-3M100 57l10 3"/>
      </g>
      <g className="wp-face-wow" fill="#392922">
        <ellipse cx="80" cy="65" rx="2.6" ry="4"/><ellipse cx="104" cy="65" rx="2.6" ry="4"/>
        <ellipse cx="92" cy="86" rx="5.5" ry="6" fill="#7c3c2d"/><path d="M75 56q4-4 10-2M99 54q6-2 11 2" stroke="#392922" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      </g>
      <g stroke="#302932" strokeWidth="2.3" fill="#fff" fillOpacity=".09">
        <circle cx="80" cy="66" r="11"/><circle cx="104" cy="66" r="11"/>
        <path d="M91 65h2M69 64l-7-3M115 64l5-3"/>
      </g>
      <path d="M72 65q0-4 5-6M96 65q0-4 5-6" stroke="#fff5d6" strokeLinecap="round" strokeWidth="2"/>
      </g>
      <path d="M77 110Q71 127 73 148L88 151L91 111Z" fill="#23514b" stroke="#203733" strokeWidth="1.7"/>
      <path d="M74 138l14 3M74 143l13 3" stroke="#edb960" strokeWidth="2"/>
      <path d="M70 96Q89 106 107 97Q114 101 109 113Q90 123 70 111Q65 104 70 96Z" fill="#316e61" stroke="#203733" strokeWidth="2"/>
      <path d="M72 102Q88 112 105 104" stroke="#76a486" strokeWidth="2" strokeLinecap="round"/>
    </g>
  </g>;
}

function PromoFilm({onWave}:{onWave:()=>void}){
  return <svg className="wp-film" viewBox="0 0 530 250" fill="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="wp-sunlight"><stop stopColor="#fff5d8" stopOpacity=".92"/><stop offset="1" stopColor="#fff5d8" stopOpacity="0"/></radialGradient>
      <linearGradient id="wp-metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#70605a"/><stop offset="1" stopColor="#342a27"/></linearGradient>
      <linearGradient id="wp-paper" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fffdf5"/><stop offset="1" stopColor="#f4e9d7"/></linearGradient>
    </defs>
    <ellipse cx="263" cy="131" rx="259" ry="126" fill="url(#wp-sunlight)" className="wp-glow"/>
    <path d="M20 240q116-13 229-3 121 10 258-1" stroke="#b56b3d" strokeOpacity=".26" strokeWidth="1.3" strokeLinecap="round"/>
    <ellipse cx="84" cy="241" rx="54" ry="5" fill="#66371e" opacity=".13"/>
    <ellipse cx="330" cy="236" rx="155" ry="10" fill="#66371e" opacity=".14"/>
    <g className="wp-leaf wp-leaf-a"><Leaf x={24} y={32} rotation={22} color="#b33d28"/></g>
    <g className="wp-leaf wp-leaf-b"><Leaf x={487} y={47} rotation={-24} color="#d98a24"/></g>
    <Leaf x={24} y={230} rotation={77} color="#cc7b2c"/>
    <Leaf x={489} y={235} rotation={110} color="#b84c2f"/>
    <Character onWave={onWave}/>
    {/* Laptop chassis persists while the story changes inside it. */}
    <g className="wp-laptop">
      <rect x="208" y="52" width="268" height="163" rx="12" fill="url(#wp-metal)" stroke="#443329" strokeWidth="1.6"/>
      <circle cx="342" cy="58" r="1.5" fill="#f4bd8c"/>
      <rect x="216" y="64" width="252" height="142" rx="5" fill="url(#wp-paper)"/>
      <path d="M208 211h268l26 17q4 3-2 6H185q-6-2-2-6Z" fill="#a58971" stroke="#654b3d" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M223 218h239l11 7H212Z" fill="#58483d" opacity=".78"/>
      <path d="M315 228h54l-7 4h-40Z" fill="#e5cbb3"/>
      <path d="M184 234h317" stroke="#6d5345" strokeWidth="1.5" strokeLinecap="round"/>
    </g>
    {/* Scene 1: a caption and a quiet browser. */}
    <g className="wp-intro wp-phase">
      <path d="M182 3H468Q487 3 487 22T468 41H195L172 49L178 40Q163 37 163 22Q163 3 182 3Z" fill="#422820" stroke="#422820" strokeWidth="1.2"/>
      <text x="324" y="27" textAnchor="middle" fill="#fff8e6" fontSize="16" fontWeight="700">Still opening a website for every PDF?</text>
      <rect x="222" y="70" width="240" height="18" rx="4" fill="#ead5bd"/>
      <circle cx="230" cy="79" r="2.6" fill="#ba5430"/><circle cx="239" cy="79" r="2.6" fill="#dca755"/><circle cx="248" cy="79" r="2.6" fill="#77906b"/>
      <rect x="261" y="74" width="190" height="10" rx="3" fill="#fff9ef"/>
      <g className="wp-fan-left"><PdfPaper x={297} y={108} rotate={-20}/></g>
      <g className="wp-fan-right"><PdfPaper x={350} y={108} rotate={20}/></g>
      <PdfPaper x={324} y={99}/>
      <rect x="278" y="165" width="128" height="28" rx="7" fill="#b63a08"/>
      <text x="342" y="184" textAnchor="middle" fill="white" fontSize="14" fontWeight="700">Choose files</text>
      <g className="wp-first-click"><Pointer x={386} y={181}/></g>
    </g>
    {/* Scene 2: browser tabs cascade and documents pile up. */}
    <g className="wp-problem wp-phase">
      <rect x="222" y="70" width="240" height="22" rx="4" fill="#e6cdb3"/>
      <g className="wp-tab-one"><rect x="224" y="73" width="72" height="16" rx="4" fill="#fff7ea"/><text x="232" y="84" fill="#80543d" fontSize="9.5">Merge PDF ×</text></g>
      <g className="wp-tab-two"><rect x="297" y="73" width="81" height="16" rx="4" fill="#fff7ea"/><text x="303" y="84" fill="#80543d" fontSize="9.5">Compress ×</text></g>
      <g className="wp-tab-three"><rect x="379" y="73" width="81" height="16" rx="4" fill="#fff7ea"/><text x="386" y="84" fill="#80543d" fontSize="9.5">PDF tools ×</text></g>
      <rect x="233" y="99" width="218" height="96" rx="6" fill="#fff9ef" stroke="#d8baa1"/>
      <path d="M247 111h72M247 120h44" stroke="#d6ac8f" strokeWidth="3" strokeLinecap="round"/>
      <rect x="279" y="133" width="126" height="43" rx="7" stroke="#c7a48b" strokeDasharray="4 3"/>
      <g className="wp-spinner"><circle cx="342" cy="149" r="9" stroke="#edd1bd" strokeWidth="3"/><path d="M342 140a9 9 0 0 1 9 9" stroke="#b74327" strokeWidth="3" strokeLinecap="round"/></g>
      <text x="342" y="169" textAnchor="middle" fontSize="11" fill="#79513a">Loading…</text>
      <g className="wp-problem-pointer"><Pointer x={401} y={176}/></g>
      <g className="wp-pile-one"><PdfPaper x={183} y={184} rotate={-24}/></g>
      <g className="wp-pile-two"><PdfPaper x={470} y={157} rotate={15}/></g>
      <g className="wp-pile-three"><PdfPaper x={478} y={185} rotate={-13}/></g>
      <path d="M22 75q-7-8 2-9t3-10q-5-7 7-8" stroke="#ac4b31" strokeWidth="2" strokeLinecap="round"/>
      <rect x="212" y="10" width="260" height="31" rx="9" fill="#fff8e9" fillOpacity=".94" stroke="#c78b59" strokeWidth="1"/>
      <text x="342" y="30" fill="#733f2c" fontSize="15" textAnchor="middle" fontWeight="700">More tabs. Same PDF.</text>
    </g>
    {/* Scene 3: the app enters, and the clutter clears. */}
    <g className="wp-solution wp-phase">
      <path d="M207 11h260q8 0 8 8v13q0 8-8 8H207q-8 0-8-8V19q0-8 8-8Z" fill="#fffaf0" stroke="#c78b59" strokeWidth="1.1"/>
      <text x="337" y="29" fill="#683827" fontSize="16" fontWeight="700" textAnchor="middle">There’s a smarter way.</text>
      <g className="wp-mark-pop">
        <circle cx="342" cy="123" r="52" fill="#f9dba7"/>
        <circle cx="342" cy="123" r="45" stroke="#e6b477" strokeWidth="1" strokeDasharray="2 5"/>
        <AppMark x={309} y={90} size={66}/>
      </g>
      <text x="342" y="183" fill="#724a31" fontSize="13" fontWeight="700" textAnchor="middle">PDFToolsHub for Windows</text>
    </g>
    {/* Scene 4: a simplified Explorer-inspired illustration, not a fake clickable UI. */}
    <g className="wp-demo wp-phase">
      <rect x="222" y="70" width="240" height="18" rx="4" fill="#e3d4bf"/>
      <path d="M228 76h11l3 4h11v6h-25Z" fill="#c99643"/>
      <text x="260" y="83" fontSize="10" fill="#4f4437" fontWeight="700">File Explorer · Documents</text>
      <path d="M222 91h47v108h-47Z" fill="#eee4d6"/>
      <path d="M229 101h33M229 116h27M229 131h30M229 146h23" stroke="#c2ae96" strokeWidth="4" strokeLinecap="round"/>
      <rect x="276" y="98" width="178" height="26" rx="4" fill="#faead4" stroke="#d3aa80"/>
      <g transform="translate(282 102) scale(.33)"><PdfPaper/></g>
      <text x="301" y="115" fontSize="12" fill="#5b402f" fontWeight="700">Report.pdf</text>
      <rect x="276" y="128" width="178" height="24" rx="4" fill="#fff8ec"/>
      <g transform="translate(282 131) scale(.33)"><PdfPaper/></g>
      <text x="301" y="143" fontSize="11" fill="#795c45">Appendix.pdf</text>
      <g className="wp-right-click"><circle cx="341" cy="113" r="15" fill="none" stroke="#bd562f" strokeWidth="2"/><circle cx="341" cy="113" r="9" fill="none" stroke="#bd562f" strokeWidth="1.5"/></g>
      <g className="wp-context-menu">
        <rect x="332" y="105" width="130" height="96" rx="6" fill="#614029" opacity=".17"/>
        <rect x="329" y="101" width="130" height="96" rx="6" fill="#fffaf0" stroke="#ad9a82" strokeWidth="1.2"/>
        <AppMark x={337} y={108} size={17}/><text x="360" y="120" fontSize="11.5" fontWeight="700" fill="#61412d">PDFToolsHub</text>
        <path d="M336 130h115" stroke="#e0d1be"/>
        <text x="339" y="144" fontSize="12" fill="#5a4536">Merge PDF</text>
        <rect className="wp-menu-highlight" x="334" y="149" width="119" height="20" rx="4" fill="#f8dfbd"/>
        <text x="339" y="163" fontSize="12" fontWeight="700" fill="#713e28">Compress PDF</text>
        <text x="339" y="185" fontSize="11" fill="#685748">Batch processing</text>
      </g>
      <g className="wp-demo-pointer"><Pointer x={341} y={113}/></g>
      <g className="wp-save-dialog">
        <rect x="228" y="80" width="228" height="114" rx="9" fill="#fff9ed" stroke="#c9a27b" strokeWidth="1.2"/>
        <AppMark x={241} y={91} size={26}/><text x="275" y="108" fontSize="13" fontWeight="700" fill="#5f402c">Compress PDF</text>
        <text x="242" y="132" fontSize="11" fill="#795d47">Review compression quality</text>
        <rect x="242" y="142" width="194" height="5" rx="2.5" fill="#e6c7a6"/><rect x="242" y="142" width="118" height="5" rx="2.5" fill="#b84b29"/><circle cx="360" cy="144.5" r="5.5" fill="#b84b29"/>
        <rect x="348" y="160" width="88" height="23" rx="6" fill="#b74327"/><text x="392" y="175" textAnchor="middle" fill="#fff8ee" fontSize="11.5" fontWeight="700">Save copy</text>
        <g className="wp-save-pointer"><Pointer x={405} y={170}/></g>
      </g>
      <rect x="224" y="10" width="236" height="31" rx="9" fill="#fff8e9" fillOpacity=".94" stroke="#c78b59" strokeWidth="1"/>
      <text x="342" y="30" fontSize="15" textAnchor="middle" fontWeight="700" fill="#75462e">Right-click your PDF</text>
    </g>
    {/* Scene 5: completed operation and a friendly thumbs-up. */}
    <g className="wp-complete wp-phase">
      <g className="wp-celebrate">{[0,25,155,180,205,335].map(angle=><g key={angle} transform={`rotate(${angle} 342 128)`}><path d="M392 128l12-3-5 8Z" fill={angle%120?'#cf4821':'#e89c20'}/></g>)}</g>
      <circle cx="342" cy="128" r="47" fill="#daecd5"/>
      <circle cx="342" cy="128" r="35" fill="#4c795e"/>
      <path className="wp-check" d="m325 129 11 12 24-26" fill="none" stroke="#fffaf1" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" pathLength="1"/>
      <text x="342" y="185" textAnchor="middle" fill="#38674c" fontSize="14" fontWeight="700">Copy saved.</text>
      <rect x="213" y="10" width="258" height="31" rx="9" fill="#fff8e9" fillOpacity=".94" stroke="#c78b59" strokeWidth="1"/>
      <text x="342" y="30" textAnchor="middle" fontSize="15" fontWeight="700" fill="#75462e">No unnecessary browser tabs.</text>
    </g>
  </svg>;
}

export function WindowsPromo({compact=false}:{compact?:boolean}){
  const walkthrough=useRef<HTMLDialogElement>(null);
  const [watching,setWatching]=useState(false);
  const [filmPaused,setFilmPaused]=useState(false);
  const root=useRef<HTMLElement>(null);
  const [paused,setPaused]=useState(false);
  const [reduced,setReduced]=useState(()=>matchMedia(motionQuery).matches);
  const [visible,setVisible]=useState(false);
  const [pageVisible,setPageVisible]=useState(()=>!document.hidden);
  const [waving,setWaving]=useState(false);
  const waveTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>{
    const media=matchMedia(motionQuery);
    const readMotion=()=>setReduced(media.matches);
    const readVisibility=()=>setPageVisible(!document.hidden);
    media.addEventListener('change',readMotion);
    document.addEventListener('visibilitychange',readVisibility);
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting&&entry.intersectionRatio>0),{threshold:[0,.01]});
    if(root.current) observer.observe(root.current);
    return ()=>{
      observer.disconnect();
      media.removeEventListener('change',readMotion);
      document.removeEventListener('visibilitychange',readVisibility);
      clearTimeout(waveTimer.current);
    };
  },[]);
  const running=!reduced&&pageVisible&&(watching?!filmPaused:!paused&&visible);
  function wave(){
    if(!running||waving)return;
    setWaving(true);
    clearTimeout(waveTimer.current);
    waveTimer.current=setTimeout(()=>setWaving(false),1050);
  }
  return <section ref={root} id="windows-demo" className="windows-promo" data-running={running} data-reduced={reduced} data-wave={waving} aria-label="PDFToolsHub for Windows">
    <div className="wp-visual">
      {compact?<button className="wp-watch" aria-label="See how the Windows app works" aria-haspopup="dialog"
        onClick={()=>{setFilmPaused(false);setWatching(true);walkthrough.current?.showModal()}}>
        <MaplePanda/><Play size={12} fill="currentColor"/>
      </button>:<><PromoFilm onWave={wave}/><MaplePanda/></>}
      {!reduced&&<button className="wp-motion-control" type="button" onClick={()=>{setPaused(p=>!p);setWaving(false)}} aria-label={paused?'Play Windows app animation':'Pause Windows app animation'} title={paused?'Play animation':'Pause animation'}>{paused?<Play size={14} fill="currentColor"/>:<Pause size={14} fill="currentColor"/>}</button>}
    </div>
    <a className="wp-compact" href="./desktop.html">
      <strong>Right-click. <span>Done.</span></strong>
      <span>Get the Windows App</span>
    </a>
    {compact&&<dialog className="wp-tour" ref={walkthrough} aria-labelledby="wp-title" onClose={()=>setWatching(false)}
      onClick={e=>{if(e.target===walkthrough.current)walkthrough.current.close()}}>
      <section>
        <div><h2 id="wp-title">PDFToolsHub for Windows</h2>
          <button aria-label="Close walkthrough" onClick={()=>walkthrough.current?.close()}><X/></button>
        </div>
        <div className="wp-screen">
          {watching&&<PromoFilm onWave={wave}/>}
          {!reduced&&<button aria-label={filmPaused?'Play walkthrough':'Pause walkthrough'} onClick={()=>setFilmPaused(p=>!p)}>
            {filmPaused?<Play/>:<Pause/>}
          </button>}
        </div>
        <p>Select PDFs in File Explorer, then right-click and choose PDFToolsHub to merge, compress or split them.</p>
        <a href="./desktop.html">Get the Windows App <ArrowUpRight/></a>
      </section>
    </dialog>}
    <div className="wp-offer">
      <div className="wp-copy">
        <h2>Right-click. <span>Done.</span></h2>
        <p>Your favourite PDF tools, right inside Windows.</p>
      </div>
      <a className="wp-download" href="./desktop.html"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 0h7v7H0zm9 0h7v7H9zM0 9h7v7H0zm9 0h7v7H9z"/></svg>Get the Windows App</a>
    </div>
    <span className="sr-only">Windows beta: open PDFToolsHub from the File Explorer PDF context menu, review your operation and save. No unnecessary browser tabs.</span>
  </section>;
}
