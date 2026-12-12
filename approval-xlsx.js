// Open XML uses a ZIP container. Stored entries keep the writer synchronous inside a download gesture.
const encoder=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,index)=>{
 let value=index;
 for(let bit=0;bit<8;bit++)value=(value>>>1)^((value&1)?0xedb88320:0);
 return value;
});

function zipParts(files){
 const parts=[],directory=[];
 let offset=0,directorySize=0;
 for(const [path,xml] of files){
  const name=encoder.encode(path),data=encoder.encode(xml);
  let crc=0xffffffff;
  for(const byte of data)crc=(crc>>>8)^crcTable[(crc^byte)&255];
  crc^=0xffffffff;
  const local=new DataView(new ArrayBuffer(30)),central=new DataView(new ArrayBuffer(46));
  local.setUint32(0,0x04034b50,true);
  central.setUint32(0,0x02014b50,true);
  central.setUint16(4,20,true);
  for(const [record,start] of [[local,4],[central,6]]){
   record.setUint16(start,20,true);
   record.setUint16(start+8,33,true);
   record.setUint32(start+10,crc,true);
   record.setUint32(start+14,data.length,true);
   record.setUint32(start+18,data.length,true);
   record.setUint16(start+22,name.length,true);
  }
  central.setUint32(42,offset,true);
  parts.push(local.buffer,name,data);
  directory.push(central.buffer,name);
  directorySize+=46+name.length;
  offset+=30+name.length+data.length;
 }
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);
 end.setUint16(8,files.length,true);
 end.setUint16(10,files.length,true);
 end.setUint32(12,directorySize,true);
 end.setUint32(16,offset,true);
 return [...parts,...directory,end.buffer];
}

export const escapeWorkbookXml=value=>String(value??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function writeApprovalXlsx(sheets,escapeXml=escapeWorkbookXml){
 const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const rels=relations=>`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relations}</Relationships>`;
 const link=(id,type,target)=>`<Relationship Id="${id}" Type="${rel}/${type}" Target="${target}"/>`;
 const worksheet=(sheet)=>`<worksheet xmlns="${main}"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><cols><col min="1" max="1" width="36" customWidth="1"/><col min="2" max="18" width="26" customWidth="1"/></cols><sheetData>${sheet.rows.map((row,index)=>`<row r="${index+1}">${row.map((cell,column)=>{
  const ref=String.fromCharCode(65+column)+(index+1);
  return cell.type==='Number'?`<c r="${ref}"><v>${cell.value}</v></c>`:`<c r="${ref}"${index===0?' s="1"':''} t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.value)}</t></is></c>`;
 }).join('')}</row>`).join('')}</sheetData></worksheet>`;
 const file=index=>`worksheets/sheet${index+1}.xml`;
 const styles=`<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 const type=(path,kind)=>`<Override PartName="/xl/${path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${kind}+xml"/>`;
 return zipParts([
  ['[Content_Types].xml',`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${type('workbook.xml','sheet.main')}${type('styles.xml','styles')}${sheets.map((_,index)=>type(file(index),'worksheet')).join('')}</Types>`],
  ['_rels/.rels',rels(link('rId1','officeDocument','xl/workbook.xml'))],
  ['xl/workbook.xml',`<workbook xmlns="${main}" xmlns:r="${rel}"><bookViews><workbookView/></bookViews><sheets>${sheets.map((sheet,index)=>`<sheet name="${escapeXml(sheet.name)}" sheetId="${index+1}" r:id="rId${index+1}"/>`).join('')}</sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels',rels(sheets.map((_,index)=>link('rId'+(index+1),'worksheet',file(index))).join('')+link('rIdStyles','styles','styles.xml'))],
  ['xl/styles.xml',styles],
  ...sheets.map((sheet,index)=>['xl/'+file(index),worksheet(sheet)])
 ]);
}
