let reportResult=null,reportSeq=0
const reportDate=(d)=>d||'—',rateText=v=>v===null?'—':v+'%'
const reportBounds=kind=>kind==='personal'&&file?['2027-01-01','2028-12-31']:null
function periodDefaults(kind){return Reports.preset(businessDay(),1,reportBounds(kind))}
function reportView(kind){
 reportResult=null;reportSeq++
 const p=periodDefaults(kind),business=kind==='business',bounds=reportBounds(kind),dateLimits=bounds?'min="'+bounds[0]+'" max="'+bounds[1]+'"':''
 return '<section class="card reportCard" data-report-kind="'+kind+'"><div class="line"><div><h1>Báo cáo '+(business?'doanh nghiệp':'cá nhân')+'</h1><small>'+(business?esc(org.name)+' · '+esc(staffName(staffId))+(preview?' · Bản mẫu':''):(file?esc(file.name):'Dữ liệu trên thiết bị này'))+'</small></div></div>'
 +'<div class="line reportPresets">'+['Hôm nay','Tuần này','Tháng này','Tháng trước'].map((k,i)=>'<button type="button" data-report="period'+i+'">'+k+'</button>').join('')+'</div><div class="reportFilters">'+input('rstart','Từ ngày','date',p.start,dateLimits).replace('name="rstart"','id="rstart"')+input('rend','Đến ngày','date',p.end,dateLimits).replace('name="rend"','id="rend"')+(business?'<label>Lọc theo ngày<select id="rkey">'+opts([['due','Hạn hoàn thành'],['created','Ngày giao'],['done','Ngày nghiệm thu']],'due')+'</select></label><label>Người nhận<select id="rperson">'+opts([['all','Tất cả trong phạm vi'],...org.members.map(m=>[m.id,m.name+' · '+m.unit])],'all')+'</select></label><label>Đơn vị<select id="runit">'+opts([['all','Tất cả đơn vị'],...Array.from(new Set(org.members.map(m=>m.unit))).map(u=>['unit:'+u,u])],'all')+'</select></label><label>Trạng thái<select id="rstate">'+opts([['all','Tất cả'],['late','Quá hạn'],...W.states.map((s,i)=>[i,s])],'all')+'</select></label>':'')+'</div><div class="line"><button class="primary" type="button" data-report="generate">Xem báo cáo</button></div><p id="reportStatus" role="status" class="muted">'+(business?'Trạng thái hiện tại của những việc thỏa điều kiện lọc. Đã tính cả việc con.':'Tổng hợp checklist theo ngày và nhiệm vụ có hạn trong kỳ.'+(bounds?' Bảng tính hỗ trợ 2027–2028; các mốc nhanh giới hạn trong kỳ có dữ liệu.':''))+'</p><div id="reportOutput"></div></section>'
}
function reportTable(rows,limit=300){
 return '<div class="scroll reportTable"><table><thead><tr>'+rows[0].map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.slice(1,limit+1).map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(rows.length>limit+1?'<small>Đang xem '+limit+' dòng đầu. File xuất gồm toàn bộ '+(rows.length-1)+' dòng.</small>':'')
}
function reportStats(a){return '<div class="stats reportStats">'+a.map(([k,v])=>'<div>'+esc(k)+'<strong>'+esc(v)+'</strong></div>').join('')+'</div>'}
function summaryRows(title,source,a,b,stats,notes){return [['Chỉ tiêu','Giá trị'],['Báo cáo',title],['Nguồn',source],['Từ ngày',a],['Đến ngày',b],['Xuất lúc (VN)',Reports.iso(Date.now())+' '+timeNow()],...stats,['Ghi chú',notes]]}
async function generateReport(){
 const target=$('.reportCard'),kind=target.dataset.reportKind,a=$('#rstart').value,b=$('#rend').value
 const seq=++reportSeq,sourceFile=file,account=social.me?.id,orgId=org?.id,member=staffId
 $('#reportOutput').innerHTML='';reportResult=null;const [lo,hi]=Reports.period(a,b);$('#reportStatus').textContent='Đang tổng hợp báo cáo…'
 let sheets,stats,notes,title,source
 if(kind==='business'){
  const person=$('#rperson').value,unit=$('#runit').value,state=$('#rstate').value,key=$('#rkey').value
  if(!preview)await workApi('read',{org:orgId})
  if(!org||org.id!==orgId||member!==staffId)throw Error('Phạm vi tổ chức đã thay đổi. Hãy mở lại báo cáo.')
  const r=Reports.team(org.tasks.filter(t=>unit==='all'||'unit:'+staff(t.to)?.unit===unit),a,b,businessDay(),person,state,key),ts=r.selected.sort(W.rank(businessDay()))
  title='Báo cáo công việc';source=org.name+(preview?' (bản mẫu)':'');notes='Tình trạng tại thời điểm xuất, bao gồm việc con. Tỷ lệ nghiệm thu không tính việc hủy. Đúng hạn chỉ tính việc có ngày nghiệm thu.'
  stats=[['Tổng việc',ts.length],['Đang mở',r.open],['Quá hạn',r.late],['Chờ duyệt',ts.filter(t=>t.state===2).length],['Đã nghiệm thu',r.approved],['Đã hủy',r.canceled],['Tỷ lệ nghiệm thu',rateText(r.rate)],['Nghiệm thu đúng hạn',rateText(r.onTime)]]
  const detail=[['Mã','Tên việc','Việc cha','Người giao','Người nhận','Đơn vị','Ngày giao','Hạn','Ngày nghiệm thu','Ưu tiên','Quan trọng','Tiến độ (%)','Trạng thái','Quá hạn'],...ts.map(t=>[t.num,t.title,t.parent?('#'+(org.tasks.find(x=>x.id===t.parent)?.num||'Ẩn')):'',staffName(t.from),staffName(t.to),staff(t.to)?.unit||'',t.created?Reports.iso(t.created):'',t.due,t.completed?Reports.iso(t.completed):'',W.levels[t.priority],W.weights[t.importance??0],t.percent,W.states[t.state],late(t)?'Có':'Không'])]
  const people=[['Người nhận','Đơn vị','Tổng','Đang mở','Quá hạn','Đã nghiệm thu','Đã hủy'],...org.members.map(m=>{const own=ts.filter(t=>t.to===m.id);return [m.name,m.unit,own.length,own.filter(t=>t.state<4).length,own.filter(late).length,own.filter(t=>t.state===4).length,own.filter(t=>t.state===5).length]}).filter(r=>r[2]>0)]
  sheets=[{name:'Tổng quan',rows:summaryRows(title,source,a,b,[['Lọc theo', {due:'Hạn hoàn thành',created:'Ngày giao',done:'Ngày nghiệm thu'}[key]],['Người nhận',person==='all'?'Tất cả':staffName(person)],['Đơn vị',unit==='all'?'Tất cả':unit.slice(5)],['Trạng thái',state==='all'?'Tất cả':state==='late'?'Quá hạn':W.states[+state]],...stats],notes)},{name:'Chi tiết công việc',rows:detail},{name:'Theo người nhận',rows:people}]
 }else{
  title='Báo cáo cá nhân';source=file?file.name:'Dữ liệu trên thiết bị này'
  const logs=[],taskRows=[['Nhiệm vụ','Hạn','Phút dự kiến','Nhóm','Trạng thái']]
  if(file){
   const start=Math.max(lo,46388),end=Math.min(hi,46388+730)
   if(start>end||start!==lo||end!==hi)throw Error('Checklist trong mẫu bảng tính chỉ hỗ trợ 2027–2028. Hãy chọn kỳ trong khoảng này.')
   const raw=await read(check,'B'+(start-46388+6)+':K'+(end-46388+6))
   for(let i=0;i<=end-start;i++){const r=raw[i];if(!r||Number(r[0])!==start+i)throw Error('Ngày checklist không khớp. Kiểm tra mẫu bảng tính.');logs.push([fmt(start+i),r.slice(2,10)])}
   for(const type of types){const data=await read(type,'B6:I20');for(const r of data){if(r[1]&&Number(r[3])>=lo&&Number(r[3])<=hi)taskRows.push([r[1],fmt(Number(r[3])),r[4],type,'Không có trạng thái trong vùng đọc'])}}
  }else{
   for(let n=lo;n<=hi;n++)logs.push([fmt(n),demo.logs[n]||[]])
   for(const t of demo.tasks)if(t[1]>=lo&&t[1]<=hi)taskRows.push([t[0],fmt(t[1]),t[2],t[3],t[5]?'Hoàn thành':'Chưa hoàn thành'])
  }
  const r=Reports.personal(logs,habits)
  notes='Tỷ lệ = hoàn thành / (hoàn thành + chưa hoàn thành). Bỏ qua mục không áp dụng và chưa ghi nhận. Nhiệm vụ lọc theo hạn, trạng thái hiện tại nếu nguồn có lưu.'
  stats=[['Ngày trong kỳ',logs.length],['Hoàn thành',r.done],['Chưa hoàn thành',r.missed],['Không áp dụng',r.skip],['Chưa ghi nhận',r.blank],['Tỷ lệ hoàn thành',rateText(r.rate)],['Nhiệm vụ đến hạn',taskRows.length-1]]
  const real=!file?v8Schedule().actual.filter(x=>x.day>=lo&&x.day<=hi):[]
  if(!file){stats.push(['Phút thực tế đã ghi nhận',real.reduce((n,x)=>n+x.end-x.start,0)]);notes+=' Nhật ký thời gian thực tế là lớp riêng, không cộng trùng các phiên tập trung hoặc khung kế hoạch.'}
  sheets=[{name:'Tổng quan',rows:summaryRows(title,source,a,b,stats,notes)},{name:'Thói quen',rows:[['Thói quen','Hoàn thành','Chưa hoàn thành','Không áp dụng','Chưa ghi nhận','Tỷ lệ (%)'],...r.totals.map(x=>[x.name,x.done,x.missed,x.skip,x.blank,x.done+x.missed?Math.round(100*x.done/(x.done+x.missed)):'—'])]},{name:'Checklist theo ngày',rows:[['Ngày',...habits,'Hoàn thành','Chưa hoàn thành','Không áp dụng','Chưa ghi nhận','Tỷ lệ (%)'],...r.detail]},{name:'Nhiệm vụ',rows:taskRows}]
  if(!file)sheets.push({name:'Thời gian thực tế',rows:[['Ngày','Bắt đầu','Kết thúc','Hoạt động','Loại','Phút'],...real.map(x=>[fmt(x.day),planTime(x.start),planTime(x.end),x.title,v8Names[x.kind],x.end-x.start])]})
 }
 if(seq!==reportSeq||!target.isConnected||sourceFile!==file||account!==social.me?.id)return
 reportResult={kind,a,b,title,source,sheets,stats,notes,seq}
 $('#reportStatus').textContent='Đã tổng hợp · '+a+' đến '+b+'. '+notes
 $('#reportOutput').innerHTML=reportStats(stats)+'<div class="line reportExports"><button type="button" class="primary" data-report="xlsx">Xuất Excel (.xlsx)</button><button type="button" data-report="csv">Xuất CSV chi tiết</button><button type="button" data-report="print">In / Lưu PDF</button></div>'+sheets.slice(1).map(s=>'<details open><summary><b>'+esc(s.name)+'</b></summary>'+reportTable(s.rows)+'</details>').join('')
}
function downloadReportFile(data,type,ext){
 if(window.NH_NATIVE)return run(async()=>{
  const {Filesystem,Share}=window.Capacitor.Plugins
  const bytes=new Uint8Array(await new Blob([data]).arrayBuffer())
  let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
  const path='NhipNgay-'+Date.now()+'.'+ext
  const saved=await Filesystem.writeFile({directory:'CACHE',path,data:btoa(str)})
  await Share.share({title:'Báo cáo Nhịp Ngày',files:[saved.uri]})
 })
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a')
 a.href=url;a.download='NhipNgay-'+reportResult.kind+'-'+reportResult.a+'_'+reportResult.b+'.'+ext
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function reportPrint(r){
 $('#printedReport')?.remove();const article=document.createElement('section');article.id='printedReport'
 article.innerHTML='<h1>NHỊP NGÀY · '+esc(r.title)+'</h1><p>'+esc(r.source)+' · '+esc(r.a)+' – '+esc(r.b)+'</p><p>'+esc(r.notes)+'</p>'+reportStats(r.stats)+r.sheets.slice(1).map(s=>'<h2>'+esc(s.name)+'</h2>'+reportTable(s.rows,Infinity)).join('')
 document.body.append(article);const cleanup=()=>article.remove();window.addEventListener('afterprint',cleanup,{once:true});try{window.print()}finally{setTimeout(cleanup,60000)}
}
document.addEventListener('click',e=>{
 const k=e.target.closest('[data-report]')?.dataset.report;if(!k||busy)return
 if(k.startsWith('period')){
  const {start:a,end:b}=Reports.preset(businessDay(),+k.slice(6),reportBounds($('.reportCard').dataset.reportKind))
  $('#rstart').value=a;$('#rend').value=b;reportResult=null;$('#reportOutput').innerHTML='';$('#reportStatus').textContent='Kỳ đã chọn: '+a+' – '+b+'. Bấm Xem báo cáo để cập nhật.';return
 }
 if(k==='generate')return run(async()=>{try{await generateReport()}catch(e){if($('#reportStatus'))$('#reportStatus').textContent=e.message;throw e}})
 if(!reportResult)return
 if(k==='xlsx')downloadReportFile(ReportXlsx.workbook(reportResult.sheets),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','xlsx')
 if(k==='csv')downloadReportFile(Reports.csv(reportResult.sheets[reportResult.kind==='business'?1:2].rows),'text/csv;charset=utf-8','csv')
 if(k==='print')reportPrint(reportResult)
})
document.addEventListener('change',e=>{if(e.target.closest('.reportFilters')){reportResult=null;reportSeq++;$('#reportOutput').innerHTML='';$('#reportStatus').textContent='Bấm Xem báo cáo để cập nhật.'}})
