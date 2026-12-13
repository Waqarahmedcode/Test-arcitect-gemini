/* Signal Desk local asset kit. Lucide geometry verified against upstream Git blobs.
 * No requests, credits, third-party logos or external asset imports. */
(function(root){
  'use strict';
  const S=root.Studio;
  const icons={
  "arrow-up-right": [
    "Arrow up-right",
    "93bdeea23865b4b238dd3038414160949a10f925",
    [
      [
        "path",
        {
          "d": "M7 7h10v10"
        }
      ],
      [
        "path",
        {
          "d": "M7 17 17 7"
        }
      ]
    ]
  ],
  "circle-check": [
    "Circle check",
    "14e45c58c9ece47f2204e89d19d8463f485325a0",
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "path",
        {
          "d": "m16 9-5.5 5.5L8 12"
        }
      ]
    ]
  ],
  "mail": [
    "Mail",
    "4cff729d97c4b4daacb4d86220bf45b8e5c199fe",
    [
      [
        "path",
        {
          "d": "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"
        }
      ],
      [
        "rect",
        {
          "x": "2",
          "y": "4",
          "width": "20",
          "height": "16",
          "rx": "2"
        }
      ]
    ]
  ],
  "calendar-days": [
    "Calendar",
    "78c5420d4c5020d7db7f223495a88ea21fd2562d",
    [
      [
        "path",
        {
          "d": "M8 2v3"
        }
      ],
      [
        "path",
        {
          "d": "M16 2v3"
        }
      ],
      [
        "rect",
        {
          "x": "3",
          "y": "3",
          "width": "18",
          "height": "18",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M3 9h18"
        }
      ],
      [
        "path",
        {
          "d": "M8 13h.01"
        }
      ],
      [
        "path",
        {
          "d": "M12 13h.01"
        }
      ],
      [
        "path",
        {
          "d": "M16 13h.01"
        }
      ],
      [
        "path",
        {
          "d": "M8 17h.01"
        }
      ],
      [
        "path",
        {
          "d": "M12 17h.01"
        }
      ],
      [
        "path",
        {
          "d": "M16 17h.01"
        }
      ]
    ]
  ],
  "map-pin": [
    "Map pin",
    "5d73fbd48b1e663493efaa4523b6c105f996146b",
    [
      [
        "path",
        {
          "d": "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "10",
          "r": "3"
        }
      ]
    ]
  ],
  "shopping-bag": [
    "Shopping bag",
    "fb82cd355eb5f7d300e6a6eb91ae31ca2481fb21",
    [
      [
        "path",
        {
          "d": "M16 10a4 4 0 0 1-8 0"
        }
      ],
      [
        "path",
        {
          "d": "M3.103 6.034h17.794"
        }
      ],
      [
        "path",
        {
          "d": "M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"
        }
      ]
    ]
  ]
};
  const ISC="ISC License\n\nCopyright (c) 2026 Lucide Icons and Contributors\n\nPermission to use, copy, modify, and/or distribute this software for any\npurpose with or without fee is hereby granted, provided that the above\ncopyright notice and this permission notice appear in all copies.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\" AND THE AUTHOR DISCLAIMS ALL WARRANTIES\nWITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF\nMERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR\nANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES\nWHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN\nACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF\nOR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.";
  const MIT="The MIT License (MIT) (for the icons listed above)\n\nCopyright (c) 2013-present Cole Bemis\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.";
  const people={
    'desk-person':['At the desk',[
      ['rect','Backdrop',9,12,82,75,'#e9f6f0',14],
      ['ellipse','Accent sun',66,22,14,14,'#f6bd57'],
      ['path','Hair silhouette','M28 45Q25 34 34 30Q42 26 47 36L47 46Z','#283b46'],
      ['ellipse','Head',32,34,14,16,'#d58d68'],
      ['path','Sweater','M21 70Q20 54 37 52Q48 51 55 63L49 75H23Z','#267865'],
      ['path','Sleeve','M42 58Q52 56 58 65L66 64L68 70L54 73L38 65Z','#398974'],
      ['ellipse','Hand',63,64,9,6,'#d58d68'],
      ['rect','Laptop',57,49,23,18,'#445461',2],
      ['rect','Laptop base',54,67,27,3,'#283b46',1],
      ['rect','Desk',15,73,72,4,'#283b46',2],
      ['rect','Desk leg',74,77,4,9,'#283b46',1]
    ]],
    'walking-person':['On the move',[
      ['rect','Backdrop',9,12,82,75,'#f8ecdf',14],
      ['ellipse','Accent sun',58,21,17,17,'#ffc46a'],
      ['path','Back leg','M48 56L58 57L62 67L71 75L65 80L54 72Z','#486a7e'],
      ['path','Front leg','M50 54L60 59L51 68L42 78L34 75L43 62Z','#345163'],
      ['path','Shoes','M35 74L43 77L39 82H28V78ZM66 76L72 73L78 77L76 82H64Z','#293f4c'],
      ['path','Small backpack','M45 32L42 49Q34 51 33 43L35 35Q38 30 45 32Z','#406c69'],
      ['path','Jacket','M46 31Q57 29 60 41L59 57L45 58L43 43Z','#d86450'],
      ['path','Arm','M52 36Q58 36 61 44L69 47L65 53L55 50L49 43Z','#ec826e'],
      ['ellipse','Hand',65,46,7,7,'#985744'],
      ['ellipse','Head',47,18,13,15,'#985744'],
      ['path','Hair','M46 25Q43 20 47 16Q53 11 60 17L61 22Q56 19 52 22L50 26Z','#302d42']
    ]]
  };
  const catalog=Object.freeze([...Object.entries(icons).map(([id,[name]])=>({id,name,group:'icons'})),...Object.entries(people).map(([id,[name]])=>({id,name,group:'people'}))]);
  const feather=new Set(['arrow-up-right','shopping-bag']);
  function layers(id,x,y,size,color='#263d42'){
    if(!Number.isFinite(size)||size<=0)return [];
    const path=(d,base,attr)=>{
      // Native path data and its own bounding box; close-to-zero axes remain editable.
      const b=S.paths.bounds(S.paths.parse(d)),k=size/base;
      const w=Math.max(.001,b.w),h=Math.max(.001,b.h);
      const node=S.pathLayer(d,{x:x+b.x*k,y:y+b.y*k,w:w*k,h:h*k},attr);
      Object.assign(node,{x:x+b.x*k,y:y+b.y*k,w:b.w*k,h:b.h*k});
      return node;
    };
    if(Object.hasOwn(icons,id)){
      const [name,sha,parts]=icons[id],k=size/24;
      return parts.map(([type,a],i)=>{
        const o={name:name+' · '+(i+1),stroke:color,sw:2*k,cap:'round',fill:null,assetKit:'lucide',assetName:id,assetBlob:sha,assetLicense:feather.has(id)?'ISC + MIT':'ISC'};
        if(type==='circle')return S.L.circle(x+Number(a.cx)*k,y+Number(a.cy)*k,Number(a.r)*k,null,o);
        if(type==='rect')return S.L.rect(x+Number(a.x)*k,y+Number(a.y)*k,Number(a.width)*k,Number(a.height)*k,null,{...o,radius:Number(a.rx||0)*k});
        return path(a.d,24,o);
      });
    }
    if(Object.hasOwn(people,id)){
      const k=size/100;
      return people[id][1].map(([type,name,a,b,w,h,fill,radius])=>{
        const o={name,assetKit:'signaldesk-original',assetName:id};
        if(type==='rect')return S.L.rect(x+a*k,y+b*k,w*k,h*k,fill,{...o,radius:radius*k});
        if(type==='ellipse')return S.L.ellipse(x+a*k,y+b*k,w*k,h*k,fill,o);
        return path(a,100,{...o,fill:b});
      });
    }
    return [];
  }
  function notice(doc){
    const ids=new Set((doc.layers||[]).filter(l=>l.assetKit==='lucide'&&Object.hasOwn(icons,l.assetName)).map(l=>l.assetName));
    if(!ids.size)return '';
    return 'Lucide Icons (adapted as editable parts): '+[...ids].sort().join(', ')+'\nSource: https://github.com/lucide-icons/lucide\n\n'+ISC+([...ids].some(id=>feather.has(id))?'\n\n'+MIT:'');
  }
  function pngNotice(blob,contents){
    if(!contents)return blob;
    const data=new TextEncoder().encode('License\0'+contents), type=new TextEncoder().encode('tEXt'), chunk=new Uint8Array(12+data.length), view=new DataView(chunk.buffer);
    view.setUint32(0,data.length);chunk.set(type,4);chunk.set(data,8);
    let crc=0xffffffff;
    for(const v of chunk.subarray(4,8+data.length)){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    view.setUint32(8+data.length,(crc^0xffffffff)>>>0);
    // PNG chunks require IHDR first: signature (8), chunk framing (12), IHDR payload (13).
    return new Blob([blob.slice(0,33),chunk,blob.slice(33)],{type:'image/png'});
  }
  S.localAssetKit={catalog,layers,notice,pngNotice};
})(typeof window!=='undefined'?window:globalThis);
