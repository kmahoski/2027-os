export const DAY=86400000
export const start='2027-01-01', end='2027-12-31'
export const iso=n=>new Date(Date.UTC(2027,0,n+1)).toISOString().slice(0,10)
export const index=date=>(Date.parse(date)-Date.parse(start))/DAY
export const yearsDay=isoDate=>isoDate<start?start:isoDate>end?end:isoDate
export const today=()=>{
  const d=new Date()
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export const format=(date,opts={month:'long',day:'numeric',weekday:'long'})=>new Date(date).toLocaleDateString('en-US',{...opts,timeZone:'UTC'})
export const months=Array.from({length:12},(_,i)=>{
  const from=index(new Date(Date.UTC(2027,i,1)).toISOString())
  const to=index(new Date(Date.UTC(2027,i+1,1)).toISOString())
  return {from,to,name:format(iso(from),{month:'long'})}
})
export function period(date) {
  const i=+date.slice(5,7)-1
  const s=Math.floor(((i+1)%12)/3)
  return {season:['Winter','Spring','Summer','Autumn'][s],symbol:['snowflake','flower-2','sun','leaf'][s],quarter:Math.floor(i/3)+1,week:1+Math.floor(index(date)/7)}
}
export const categories=['Creation','Discovery','Experience','Experiment','Reflection']
