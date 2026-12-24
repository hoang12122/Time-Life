const Reports=(()=>{
 const iso=n=>new Date(n+25200000).toISOString().slice(0,10)
 const serial=s=>Date.parse(s+'T00:00:00Z')/86400000+25569
 const fromSerial=n=>new Date((n-25569)*86400000).toISOString().slice(0,10)
 const valid=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
 function period(a,b){if(!valid(a)||!valid(b)||a>b||serial(b)-serial(a)>730)throw Error('Chọn khoảng ngày hợp lệ, tối đa 731 ngày.');return [serial(a),serial(b)]}
 function preset(now,index,bounds){
  if(!valid(now))throw Error('Ngày báo cáo không hợp lệ.')
  const d=new Date(now+'T00:00:00Z'),m=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1),prev=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-1,1),f=t=>new Date(t).toISOString().slice(0,10),s=serial(now)
  let [a,b]=[[now,now],[fromSerial(s-((s+5)%7)),now],[f(m),now],[f(prev),f(m-86400000)]][index]
  if(bounds){const [min,max]=bounds;if(b<min)a=b=min;else if(a>max)a=b=max;else{a=a<min?min:a;b=b>max?max:b}}
  return {start:a,end:b}
 }
 const range=(s,a,b)=>valid(s)&&s>=a&&s<=b
 function team(tasks,a,b,now,assignee='all',status='all',key='due'){
  period(a,b)
  const selected=tasks.filter(t=>range(key==='done'?(t.completed?iso(t.completed):''):key==='created'?(t.created?iso(t.created):''):t.due,a,b)&&(assignee==='all'||t.to===assignee)&&(status==='all'||(status==='late'?t.state<4&&t.due<now:t.state===+status)))
  const approved=selected.filter(t=>t.state===4),open=selected.filter(t=>t.state<4),canceled=selected.filter(t=>t.state===5),late=open.filter(t=>t.due<now),onTime=approved.filter(t=>t.completed&&iso(t.completed)<=t.due),known=approved.filter(t=>t.completed)
  return {selected,approved:approved.length,open:open.length,canceled:canceled.length,late:late.length,rate:open.length+approved.length?Math.round(100*approved.length/(open.length+approved.length)):null,onTime:known.length?Math.round(100*onTime.length/known.length):null}
 }
 function personal(days,habits){
  const totals=habits.map(h=>({name:h,done:0,missed:0,skip:0,blank:0}))
  const detail=days.map(([d,values])=>{let done=0,missed=0,skip=0,blank=0;const v=habits.map((_,i)=>{const s=values?.[i];let k='blank';if(s==='Hoàn thành')k='done';if(s==='Chưa hoàn thành')k='missed';if(s==='Không áp dụng')k='skip';totals[i][k]++;if(k==='done')done++;if(k==='missed')missed++;if(k==='skip')skip++;if(k==='blank')blank++;return ['Hoàn thành','Chưa hoàn thành','Không áp dụng'].includes(s)?s:'Chưa ghi nhận'});return [d,...v,done,missed,skip,blank,done+missed?Math.round(done/(done+missed)*100):'—']})
  const sum=k=>totals.reduce((n,t)=>n+t[k],0),done=sum('done'),missed=sum('missed')
  return {totals,detail,done,missed,skip:sum('skip'),blank:sum('blank'),rate:done+missed?Math.round(done/(done+missed)*100):null}
 }
 const safeCsv=x=>'"'+String(x??'').replace(/^(?:[\s\uFEFF]*[=+@-]|[\t\r\n])/,"'$&").replaceAll('"','""')+'"'
 const csv=rows=>'\uFEFF'+rows.map(r=>r.map(safeCsv).join(',')).join('\r\n')
 return {iso,serial,fromSerial,valid,period,preset,team,personal,csv}
})()
if(typeof module!=='undefined')module.exports=Reports
