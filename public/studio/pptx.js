/* Signaldesk Studio — PPTX export.
 * Writes a one-slide PowerPoint file in which every design layer is a native
 * shape, text box or picture. Canva's design import turns these into separate,
 * editable Canva elements (text stays text, shapes keep their colours).
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const EMU = 9525; // 1 px at 96 dpi
  const e = (px) => Math.round(px * EMU);
  const x = (s) => S.escXml(s);
  const hex = (c) => String(c || '#000000').replace('#', '').toUpperCase();
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';

  // ---------- zip (stored, no compression) ----------
  const enc = new TextEncoder();
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (d) => { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const parts = [], central = [];
    let off = 0;
    for (const f of files) {
      const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      const h = new Uint8Array(30 + name.length), v = new DataView(h.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x800, true);
      v.setUint32(14, crc, true); v.setUint32(18, data.length, true); v.setUint32(22, data.length, true); v.setUint16(26, name.length, true); h.set(name, 30);
      const ch = new Uint8Array(46 + name.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x800, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, off, true); ch.set(name, 46);
      parts.push(h, data); central.push(ch); off += h.length + data.length;
    }
    const cenSize = central.reduce((a, c) => a + c.length, 0), end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cenSize, true); ev.setUint32(16, off, true);
    const out = new Uint8Array(off + cenSize + 22);
    let p = 0;
    for (const a of [...parts, ...central, end]) { out.set(a, p); p += a.length; }
    return out;
  }
  function dataUrlBytes(url) {
    const m = /^data:(image\/(png|jpe?g|gif|webp));base64,(.*)$/i.exec(url || '');
    if (!m) return null;
    const bin = typeof atob === 'function' ? atob(m[3]) : Buffer.from(m[3], 'base64').toString('binary');
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const ext = /png/i.test(m[2]) ? 'png' : /gif/i.test(m[2]) ? 'gif' : /webp/i.test(m[2]) ? 'webp' : 'jpeg';
    return { bytes, ext };
  }

  // ---------- DrawingML pieces ----------
  const clr = (c, opacity) => `<a:srgbClr val="${hex(c)}">${opacity != null && opacity < 1 ? `<a:alpha val="${Math.round(opacity * 100000)}"/>` : ''}</a:srgbClr>`;
  function fill(f, opacity) {
    if (!f) return '<a:noFill/>';
    if (typeof f === 'string') return `<a:solidFill>${clr(f, opacity)}</a:solidFill>`;
    return `<a:gradFill rotWithShape="1"><a:gsLst>${f.stops.map(([o, c]) => `<a:gs pos="${Math.round(o * 100000)}">${clr(c, opacity)}</a:gs>`).join('')}</a:gsLst><a:lin ang="${Math.round((((f.angle || 0) % 360) + 360) % 360 * 60000)}" scaled="0"/></a:gradFill>`;
  }
  const line = (l) => (l.stroke ? `<a:ln w="${e(l.sw || 1)}" cap="rnd">${fill(l.stroke, l.opacity)}<a:round/></a:ln>` : '<a:ln><a:noFill/></a:ln>');
  const shadow = (l) => (l.shadow ? `<a:effectLst><a:outerShdw blurRad="${e(l.shadow.blur || 0)}" dist="${e(l.shadow.y || 0)}" dir="5400000" algn="t" rotWithShape="0">${clr(l.shadow.color || '#000000', l.shadow.alpha ?? 0.25)}</a:outerShdw></a:effectLst>` : '');
  const xfrm = (l, flips = '') => `<a:xfrm${l.rot ? ` rot="${Math.round((((l.rot % 360) + 360) % 360) * 60000)}"` : ''}${flips}><a:off x="${e(l.x)}" y="${e(l.y)}"/><a:ext cx="${Math.max(e(l.w), 1)}" cy="${Math.max(e(l.h), 1)}"/></a:xfrm>`;
  const nv = (tag, id, l, extra = '') => `<p:nv${tag}Pr><p:cNvPr id="${id}" name="${x(l.name || l.type)}"/><p:cNv${tag}Pr${extra}/><p:nvPr/></p:nv${tag}Pr>`;

  function geom(l) {
    if (l.type === 'ellipse') return '<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>';
    if (l.type === 'rect' && l.radius) {
      const adj = Math.min(50000, Math.round((l.radius / Math.max(1, Math.min(l.w, l.h))) * 100000));
      return `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ${adj}"/></a:avLst></a:prstGeom>`;
    }
    if (l.type === 'path' && S.paths) return S.paths.custGeom(l, Math.max(e(l.w), 1), Math.max(e(l.h), 1));
    if (l.type === 'poly') {
      const W = Math.max(e(l.w), 1), Hh = Math.max(e(l.h), 1);
      const pts = l.pts.map(([px, py]) => `<a:pt x="${Math.round(px * W)}" y="${Math.round(py * Hh)}"/>`);
      return `<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${W}" h="${Hh}"><a:moveTo>${pts[0]}</a:moveTo>${pts.slice(1).map((p) => `<a:lnTo>${p}</a:lnTo>`).join('')}<a:close/></a:path></a:pathLst></a:custGeom>`;
    }
    return '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>';
  }
  function shape(l, id) {
    return `<p:sp>${nv('Sp', id, l)}<p:spPr>${xfrm(l)}${geom(l)}${fill(l.fill, l.opacity)}${line(l)}${shadow(l)}</p:spPr></p:sp>`;
  }
  function connector(l, id) {
    const flips = `${l.w < 0 ? ' flipH="1"' : ''}${l.h < 0 ? ' flipV="1"' : ''}`;
    const box = { ...l, x: Math.min(l.x, l.x + l.w), y: Math.min(l.y, l.y + l.h), w: Math.abs(l.w), h: Math.abs(l.h) };
    return `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id}" name="${x(l.name || 'Line')}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm${box.rot ? ` rot="${Math.round(box.rot * 60000)}"` : ''}${flips}><a:off x="${e(box.x)}" y="${e(box.y)}"/><a:ext cx="${e(box.w)}" cy="${e(box.h)}"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="${e(l.sw || 2)}" cap="rnd">${fill(l.stroke, l.opacity)}</a:ln></p:spPr></p:cxnSp>`;
  }
  function text(l, id) {
    const algn = l.align === 'center' ? 'ctr' : l.align === 'right' ? 'r' : 'l';
    const sz = Math.max(100, Math.round(l.size * 0.75 * 100));
    const spc = l.ls ? ` spc="${Math.round(l.ls * 0.75 * 100)}"` : '';
    const lnSpc = Math.round(((l.lh || 1.15) / 1.2) * 100000);
    const run = (t) => `<a:r><a:rPr lang="en-US" sz="${sz}"${(l.weight || 400) >= 600 ? ' b="1"' : ''}${l.italic ? ' i="1"' : ''}${spc} dirty="0">${l.outline ? `<a:ln w="${e(l.outline)}">${fill(l.color, l.opacity)}</a:ln><a:noFill/>` : fill(l.color, l.opacity)}<a:latin typeface="${x(l.font)}"/><a:cs typeface="${x(l.font)}"/></a:rPr><a:t>${x(t)}</a:t></a:r>`;
    // Keep the preview's line breaks so Canva/PowerPoint wrap exactly like the design,
    // and give the box a little slack for small font-metric differences.
    const paras = String(l.text ?? '').split('\n').map((t) => {
      const lines = t ? S.wrap({ ...l, text: t }) : [];
      return `<a:p><a:pPr algn="${algn}"><a:lnSpc><a:spcPct val="${lnSpc}"/></a:lnSpc></a:pPr>${lines.length ? lines.map(run).join('<a:br><a:rPr lang="en-US" sz="' + sz + '"/></a:br>') : `<a:endParaRPr lang="en-US" sz="${sz}"/>`}</a:p>`;
    }).join('');
    const slack = l.w * 0.06, box = { ...l, w: l.w + slack, x: l.align === 'center' ? l.x - slack / 2 : l.align === 'right' ? l.x - slack : l.x };
    return `<p:sp>${nv('Sp', id, l, ' txBox="1"')}<p:spPr>${xfrm(box)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>${paras}</p:txBody></p:sp>`;
  }
  function picture(l, id, rId) {
    // centre-crop to the box ("cover"), like the on-screen preview
    const iw = l.iw || l.w, ih = l.ih || l.h, boxA = l.w / l.h, imgA = iw / ih;
    let crop = '';
    if (imgA > boxA) { const c = Math.round(((1 - boxA / imgA) / 2) * 100000); crop = `<a:srcRect l="${c}" r="${c}"/>`; }
    else if (imgA < boxA) { const c = Math.round(((1 - imgA / boxA) / 2) * 100000); crop = `<a:srcRect t="${c}" b="${c}"/>`; }
    const g = l.shape === 'ellipse' ? geom({ type: 'ellipse' }) : geom({ type: 'rect', radius: l.radius, w: l.w, h: l.h });
    return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${x(l.name || 'Photo')}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rId}">${l.opacity != null && l.opacity < 1 ? `<a:alphaModFix amt="${Math.round(l.opacity * 100000)}"/>` : ''}</a:blip>${crop}<a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(l)}${g}${shadow(l)}</p:spPr></p:pic>`;
  }

  // ---------- package parts ----------
  const THEME = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Signaldesk"><a:themeElements><a:clrScheme name="Signaldesk"><a:dk1><a:srgbClr val="111111"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F2937"/></a:dk2><a:lt2><a:srgbClr val="F3F4F6"/></a:lt2><a:accent1><a:srgbClr val="167D68"/></a:accent1><a:accent2><a:srgbClr val="F2B544"/></a:accent2><a:accent3><a:srgbClr val="5546C6"/></a:accent3><a:accent4><a:srgbClr val="E0603F"/></a:accent4><a:accent5><a:srgbClr val="147CA0"/></a:accent5><a:accent6><a:srgbClr val="596846"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Signaldesk"><a:majorFont><a:latin typeface="Inter"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Inter"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Signaldesk"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;
  const EMPTY_TREE = '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree>';
  const rels = (items) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.map(([id, type, target]) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`).join('')}</Relationships>`;

  function pptx(doc) {
    const W = Math.min(Math.max(e(doc.w), 914400), 51206400), H = Math.min(Math.max(e(doc.h), 914400), 51206400);
    // scale down if the design exceeds PowerPoint's 56-inch limit
    const k = Math.min(1, 51206400 / e(doc.w), 51206400 / e(doc.h));
    const d = k < 1 ? { ...doc, w: doc.w * k, h: doc.h * k, layers: S.place(doc.layers, { x: 0, y: 0, w: doc.w, h: doc.h }, { x: 0, y: 0, w: doc.w * k, h: doc.h * k }) } : doc;
    const media = [], slideRels = [['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml']];
    let id = 2;
    // PowerPoint/Canva have no live cut-outs: show cut-out letters in the background colour instead
    const bgSolid = typeof d.bg === 'string' ? d.bg : '#ffffff';
    const shapes = d.layers.filter((l) => !l.hidden).map((l0) => {
      const l = l0.cut && l0.cutOnly ? { ...l0, color: bgSolid, fill: l0.fill ? bgSolid : l0.fill, stroke: l0.stroke ? bgSolid : l0.stroke, name: (l0.name || 'Letters') + ' (cut-out)' } : l0;
      if (l.type === 'text') return text(l, id++);
      if (l.type === 'line') return connector(l, id++);
      if (l.type === 'image') {
        const img = dataUrlBytes(l.src);
        if (!img) return '';
        const n = media.length + 1, rId = `rId${n + 1}`;
        media.push({ name: `ppt/media/image${n}.${img.ext}`, data: img.bytes });
        slideRels.push([rId, 'image', `../media/image${n}.${img.ext}`]);
        return picture(l, id++, rId);
      }
      return shape(l, id++);
    }).join('');
    const bg = d.bg ? `<p:bg><p:bgPr>${fill(d.bg)}<a:effectLst/></p:bgPr></p:bg>` : '';
    const slide = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld ${NS}><p:cSld>${bg}<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
    const exts = [...new Set(media.map((m) => m.name.split('.').pop()))];
    const files = [
      { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${exts.map((x2) => `<Default Extension="${x2}" ContentType="image/${x2}"/>`).join('')}<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
      { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
      { name: 'docProps/core.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${x(d.name || 'Signaldesk design')}</dc:title><dc:creator>Signaldesk</dc:creator>${S.localAssetKit?.notice(doc)?`<dc:description>${x(S.localAssetKit.notice(doc))}</dc:description>`:''}</cp:coreProperties>` },
      { name: 'ppt/presentation.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst><p:sldSz cx="${W}" cy="${H}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>` },
      { name: 'ppt/_rels/presentation.xml.rels', data: rels([['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ['rId2', 'slide', 'slides/slide1.xml'], ['rId3', 'theme', 'theme/theme1.xml']]) },
      { name: 'ppt/slideMasters/slideMaster1.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster ${NS}><p:cSld>${EMPTY_TREE}</p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>` },
      { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: rels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml']]) },
      { name: 'ppt/slideLayouts/slideLayout1.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank">${EMPTY_TREE}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>` },
      { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: rels([['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']]) },
      { name: 'ppt/theme/theme1.xml', data: THEME },
      { name: 'ppt/slides/slide1.xml', data: slide },
      { name: 'ppt/slides/_rels/slide1.xml.rels', data: rels(slideRels) },
      ...media,
    ];
    return zip(files);
  }
  S.pptx = pptx;
  S.zipBytes = zip;
  S.PPTX_TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
})(typeof window !== 'undefined' ? window : globalThis);
