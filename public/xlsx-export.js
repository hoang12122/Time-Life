// Minimal OOXML workbook with uncompressed ZIP entries and typed cells.
// All strings are inline text cells (never executable formulas).
const ReportXlsx=(()=>{
 const encoder=new TextEncoder(),bytes=s=>encoder.encode(s),xml=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
 const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rns='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pns='http://schemas.openxmlformats.org/package/2006/relationships'
 const col=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
 function crc(b){let c=-1;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xEDB88320:0)}return (c^-1)>>>0}
 const bin=(n,fields)=>{const a=new Uint8Array(n),v=new DataView(a.buffer);for(const [o,x,len] of fields)len===2?v.setUint16(o,x,true):v.setUint32(o,x,true);return a}
 function zip(files){
  let out=[],central=[],offset=0,size=0
  for(const [path,content] of Object.entries(files)){
   const n=bytes(path),b=bytes(content),c=crc(b)
   out.push(bin(30,[[0,0x04034b50],[4,20,2],[6,0x800,2],[14,c],[18,b.length],[22,b.length],[26,n.length,2]]),n,b)
   central.push(bin(46,[[0,0x02014b50],[4,20,2],[6,20,2],[8,0x800,2],[16,c],[20,b.length],[24,b.length],[28,n.length,2],[42,offset]]),n)
   offset+=30+n.length+b.length;size+=46+n.length
  }
  const count=Object.keys(files).length
  const all=[...out,...central,bin(22,[[0,0x06054b50],[8,count,2],[10,count,2],[12,size],[16,offset]])]
  const result=new Uint8Array(offset+size+22);let pos=0;for(const p of all){result.set(p,pos);pos+=p.length}return result
 }
 function workbook(sheets){
  const files={},rel=(id,type,target)=>'<Relationship Id="rId'+id+'" Type="'+rns+'/'+type+'" Target="'+target+'"/>'
  files['[Content_Types].xml']=head+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'
  files['_rels/.rels']=head+'<Relationships xmlns="'+pns+'">'+rel(1,'officeDocument','xl/workbook.xml')+'</Relationships>'
  files['xl/workbook.xml']=head+'<workbook xmlns="'+ns+'" xmlns:r="'+rns+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xml(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'
  files['xl/_rels/workbook.xml.rels']=head+'<Relationships xmlns="'+pns+'">'+sheets.map((_,i)=>rel(i+1,'worksheet','worksheets/sheet'+(i+1)+'.xml')).join('')+rel(sheets.length+1,'styles','styles.xml')+'</Relationships>'
  files['xl/styles.xml']=head+'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF236D64"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
  sheets.forEach(({rows},i)=>{
   const columns=Math.max(1,...rows.map(r=>r.length)),last=col(columns-1)+Math.max(1,rows.length)
   files['xl/worksheets/sheet'+(i+1)+'.xml']=head+'<worksheet xmlns="'+ns+'"><dimension ref="A1:'+last+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+Array.from({length:columns},(_,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+Math.min(60,Math.max(14,...rows.map(r=>String(r[j]??'').length+3)))+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows.map((row,y)=>'<row r="'+(y+1)+'">'+row.map((v,x)=>{const ref=' r="'+col(x)+(y+1)+'"'+(y===0?' s="1"':'');return typeof v==='number'&&Number.isFinite(v)?'<c'+ref+'><v>'+v+'</v></c>':'<c'+ref+' t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>'}).join('')+'</row>').join('')+'</sheetData><autoFilter ref="A1:'+last+'"/></worksheet>'
  })
  return zip(files)
 }
 return {workbook}
})()
if(typeof module!=='undefined')module.exports=ReportXlsx
