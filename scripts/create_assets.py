from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'frontend' / 'public' / 'images'

objects = {
    'headphones': '<path d="M92 151v-30c0-48 35-82 80-82s80 34 80 82v30" fill="none" stroke="#344e42" stroke-width="17" stroke-linecap="round"/><rect x="75" y="137" width="38" height="66" rx="17" fill="#9eb3a0"/><rect x="231" y="137" width="38" height="66" rx="17" fill="#c5805d"/><path d="M113 151v37c0 16 12 28 28 28" fill="none" stroke="#718a74" stroke-width="8" stroke-linecap="round"/>',
    'earbuds': '<path d="M105 97c0-24 18-42 40-42s40 18 40 42v23c0 16-11 29-26 31v55c0 13-10 23-23 23s-23-10-23-23v-69c-5-8-8-18-8-40z" fill="#f7f6f1" stroke="#596c5d" stroke-width="7"/><path d="M198 97c0-24 18-42 40-42s40 18 40 42v23c0 16-11 29-26 31v55c0 13-10 23-23 23s-23-10-23-23v-69c-5-8-8-18-8-40z" fill="#c78461" stroke="#596c5d" stroke-width="7"/><path d="M124 101h24M217 101h24" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
    'speaker': '<rect x="83" y="38" width="177" height="190" rx="30" fill="#6c8771"/><rect x="98" y="53" width="147" height="160" rx="24" fill="#425e4a"/><circle cx="171" cy="131" r="49" fill="#a8b7a0"/><circle cx="171" cy="131" r="34" fill="#e7e7da"/><circle cx="171" cy="131" r="19" fill="#879d82"/><circle cx="115" cy="72" r="4" fill="#eec19c"/>',
    'watch': '<rect x="134" y="27" width="70" height="218" rx="32" fill="#b3bba6"/><rect x="107" y="70" width="124" height="132" rx="32" fill="#374d42"/><rect x="116" y="79" width="106" height="114" rx="25" fill="#e2e8dc"/><circle cx="169" cy="136" r="36" fill="#e9efdf" stroke="#7a9479" stroke-width="5"/><path d="M169 111v26l17 11" fill="none" stroke="#bd7955" stroke-width="5" stroke-linecap="round"/>',
    'band': '<path d="M170 30c-63 0-90 42-90 100s27 99 90 99 90-41 90-99-27-100-90-100zm0 29c42 0 61 27 61 71s-19 70-61 70-61-26-61-70 19-71 61-71z" fill="#95aa92" fill-rule="evenodd"/><rect x="134" y="99" width="72" height="62" rx="22" fill="#354b3f"/><rect x="142" y="107" width="56" height="46" rx="16" fill="#e5eadc"/><path d="M153 131h34M170 115v31" stroke="#7b9979" stroke-width="4"/>',
    'sneaker': '<path d="M73 163c22-4 42-31 54-72 8-27 22-40 41-38l20 46c8 17 25 29 51 39l27 10c19 7 25 25 16 41-6 12-20 18-37 18H90c-27 0-42-14-38-30 2-7 10-12 21-14z" fill="#dfc8a9"/><path d="M83 161c27-5 47-32 60-69 7-20 15-29 27-31l19 44c-13 31-47 52-89 60z" fill="#f4f0e7"/><path d="M147 119l47-18m-56 35 53-19m-62 36 55-18" stroke="#738b70" stroke-width="6" stroke-linecap="round"/><path d="M69 175c37 13 113 17 200 7" fill="none" stroke="#9b856f" stroke-width="4"/><path d="M86 199h158" stroke="#384d40" stroke-width="6" stroke-linecap="round"/>',
    'bag': '<path d="M82 89h173l17 132H64z" fill="#c68e6d"/><path d="M123 91V70c0-25 18-42 46-42s46 17 46 42v21" fill="none" stroke="#475e4d" stroke-width="12" stroke-linecap="round"/><path d="M82 112h173" stroke="#e3ba9a" stroke-width="6"/><rect x="139" y="138" width="61" height="39" rx="8" fill="#e2b99a"/><circle cx="170" cy="158" r="4" fill="#61795e"/>',
    'lamp': '<path d="M103 75h142l-21-43h-99z" fill="#d9c5a3"/><path d="M122 75h104l-14 72H136z" fill="#e5d9c5"/><path d="M174 147v66m-49 13h100" stroke="#576d59" stroke-width="11" stroke-linecap="round"/><path d="M149 84h57" stroke="#fff3d8" stroke-width="6"/>',
    'keyboard': '<path d="M47 83c0-12 10-22 22-22h205c12 0 22 10 22 22v111H47z" fill="#657b69"/><rect x="59" y="75" width="225" height="100" rx="10" fill="#d9dfd1"/><g fill="#6f8873"><rect x="71" y="88" width="21" height="16" rx="3"/><rect x="98" y="88" width="21" height="16" rx="3"/><rect x="125" y="88" width="21" height="16" rx="3"/><rect x="152" y="88" width="21" height="16" rx="3"/><rect x="179" y="88" width="21" height="16" rx="3"/><rect x="206" y="88" width="21" height="16" rx="3"/><rect x="233" y="88" width="34" height="16" rx="3"/><rect x="71" y="113" width="31" height="16" rx="3"/><rect x="108" y="113" width="21" height="16" rx="3"/><rect x="135" y="113" width="21" height="16" rx="3"/><rect x="162" y="113" width="21" height="16" rx="3"/><rect x="189" y="113" width="21" height="16" rx="3"/><rect x="216" y="113" width="51" height="16" rx="3"/><rect x="71" y="138" width="47" height="16" rx="3"/><rect x="124" y="138" width="90" height="16" rx="3"/><rect x="220" y="138" width="47" height="16" rx="3"/></g>',
    'charger': '<rect x="72" y="58" width="197" height="150" rx="29" fill="#e2e6dc"/><rect x="92" y="76" width="158" height="116" rx="22" fill="#718c74"/><circle cx="171" cy="134" r="42" fill="#e3e7dc"/><circle cx="171" cy="134" r="29" fill="#f7f5ea"/><circle cx="171" cy="134" r="19" fill="#b2c2ab"/><path d="M126 58V39m91 19V39" stroke="#697d69" stroke-width="8" stroke-linecap="round"/>',
    'backpack': '<path d="M112 77c0-36 22-55 58-55s58 19 58 55v20l31 32v94H79v-94l33-32z" fill="#687f6e"/><path d="M134 78c0-22 11-34 36-34s36 12 36 34" fill="none" stroke="#d7dfd2" stroke-width="9"/><path d="M85 127h201M112 106v91m116-91v91" stroke="#aab8a7" stroke-width="6"/><rect x="125" y="143" width="91" height="61" rx="14" fill="#b6c3ad"/><path d="M143 158h55" stroke="#59705c" stroke-width="5" stroke-linecap="round"/>',
    'drive': '<rect x="74" y="49" width="196" height="163" rx="30" fill="#515f54"/><rect x="86" y="61" width="172" height="139" rx="22" fill="#d4dccf"/><rect x="105" y="78" width="134" height="105" rx="16" fill="#677d68"/><circle cx="172" cy="132" r="24" fill="#d6dfd1"/><path d="M160 132h24m-12-12v24" stroke="#617a64" stroke-width="5" stroke-linecap="round"/>',
}

def svg(art: str, detail: bool = False) -> str:
    inset = '<circle cx="267" cy="49" r="8" fill="#d58d68"/><path d="M48 231c58-10 174-10 246 0" fill="none" stroke="#d5d9cd" stroke-width="2"/>'
    shadow = '<ellipse cx="170" cy="224" rx="105" ry="13" fill="#50604c" opacity=".12"/>'
    group = objects[art]
    if detail:
        group = group.replace('#718a74', '#c47b59').replace('#738b70', '#718a74')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 270" role="img" aria-label="Illustration of {art.replace('-', ' ')}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0f2e9"/><stop offset="1" stop-color="#e7ece4"/></linearGradient><radialGradient id="glow"><stop stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="340" height="270" rx="15" fill="url(#bg)"/><circle cx="265" cy="70" r="87" fill="url(#glow)"/>{shadow}<g>{group}</g>{inset}</svg>'''

for art in objects:
    (OUT / 'products').mkdir(parents=True, exist_ok=True)
    (OUT / 'products' / f'{art}.svg').write_text(svg(art), encoding='utf-8')
    (OUT / 'products' / f'{art}-detail.svg').write_text(svg(art, True), encoding='utf-8')

category_arts = {'audio':'headphones','wearables':'watch','fashion':'sneaker','bags':'bag','home':'lamp'}
for name, art in category_arts.items():
    (OUT / 'categories').mkdir(parents=True, exist_ok=True)
    (OUT / 'categories' / f'{name}.svg').write_text(svg(art), encoding='utf-8')
print(f'Generated {len(objects)*2 + len(category_arts)} local SVG illustrations.')
