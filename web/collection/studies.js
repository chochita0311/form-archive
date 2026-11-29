"use strict";
const FAStudies=(()=>{
  const green="#597663",pale="#cbd7c7",blue="#839bb4",ink="#37463a";
  const line=(x,y,u,v,stroke=green,w=2)=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const rect=(x,y,w,h,fill=green)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1" fill="'+fill+'"/>';
  const dot=(x,y,r,fill=green)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
  const path=(d,stroke=green,fill="none",width=2)=>'<path d="'+d+'" stroke="'+stroke+'" fill="'+fill+'" stroke-width="'+width+'" stroke-linejoin="round"/>';
  const values=[21,32,24,43,38,56],points=[[15,62],[43,52],[71,57],[99,35],[127,41],[155,22]];
  const trend="M"+points.map(p=>p.join(" ")).join(" L");
  function graph(title){
    const axes=line(10,72,164,72,pale,1);const text=(x,y,str,size,fill=ink)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" text-anchor="middle">'+str+'</text>';
    if(/^Line|Streaming/.test(title))return axes+(/Band|Area/.test(title)?path(trend+" L155 55 L100 61 L71 71 L43 64 L15 77 Z","none",pale):"")+path(trend)+points.map(([x,y],i)=>dot(x,y,i===3&&title.includes("Highlights")?5:2.6)).join("");
    if(/^Bar/.test(title))return axes+values.map((v,i)=>rect(14+i*25,72-v,15,v,i===5?green:pale)).join("");
    if(/Pie|Sunburst/.test(title))return '<g transform="rotate(-90 87 44)">'+[["#52715a",45,0],[blue,30,45],["#ddbe8b",25,75]].map(([c,n,o])=>'<circle cx="87" cy="44" r="27" fill="none" stroke="'+c+'" stroke-width="15" pathLength="100" stroke-dasharray="'+n+' '+(100-n)+'" stroke-dashoffset="'+(-o)+'"/>').join("")+(/Sunburst/.test(title)?'<circle cx="87" cy="44" r="16" fill="none" stroke="'+pale+'" stroke-width="6"/>':"")+'</g>';
    if(/Scatter|Surface/.test(title))return axes+points.flatMap(([x,y],i)=>[dot(x,y,3+i%2,green),dot(x+6,y+9-i*2,2+i%3,blue)]).join("");
    if(/Choropleth/.test(title))return [[9,23,32,25],[43,17,31,30],[78,13,42,25],[123,17,35,15],[53,51,27,19],[82,44,34,21],[122,37,20,11]].map(([x,y,w,h],i)=>path('M'+x+' '+(y+4)+'l'+(w*.7)+' -4 '+(w*.3)+' 8 -3 '+(h-8)+' -'+(w-7)+' 2Z',"#f6f7f4",i%2?green:blue,1)).join("");
    if(/Heat|Waffle/.test(title))return Array.from({length:50},(_,i)=>rect(15+i%10*14,9+Math.floor(i/10)*14,11,11,/Waffle/.test(title)?i<31?green:pale:[pale,"#acbfa8","#8ba187",green][(i*13+Math.floor(i/6))%4])).join("");
    if(/^Funnel/.test(title))return [134,100,67,35].map((w,i)=>path('M'+(87-w/2)+' '+(7+i*18)+'h'+w+'l-8 15h-'+(w-16)+'z',"none",i%2?green:blue)).join("");
    if(/Gauge|Bullet/.test(title))return rect(16,31,140,18,pale)+rect(16,35,93,10,green)+line(123,22,123,57,ink,3)+line(16,63,156,63,pale,1);
    if(/Treemap/.test(title))return rect(12,8,74,59,green)+rect(89,8,67,31,blue)+rect(89,42,37,25,pale)+rect(129,42,27,25,"#d4b686");
    if(/Sankey/.test(title))return rect(16,13,9,47,green)+rect(146,10,9,23,blue)+rect(146,49,9,16,green)+path("M25 24C70 24 93 21 146 21",blue,"none",15)+path("M25 49C74 48 100 57 146 57",pale,"none",11);
    if(/Waterfall/.test(title))return axes+[[10,59,12],[34,40,17],[58,30,8],[82,31,14],[106,17,12],[130,17,54]].map(([x,y,h],i)=>rect(x,y,19,h,i===3?blue:green)).join("");
    if(/Radar/.test(title))return path("M87 7L123 31L111 68H61L48 31Z",pale)+path("M87 16L112 34L98 55L63 62L68 34Z",green,pale);
    if(/Candle|Box Plot/.test(title))return values.map((v,i)=>{const x=22+i*25,y=70-v;return line(x,y-8,x,y+16)+rect(x-4,y,8,10,i%2?blue:green)+(title==="Box Plot"?line(x-6,y+4,x+6,y+4,ink):"");}).join("");
    if(/Word Cloud/.test(title))return text(80,43,"Trust",29)+text(32,22,"Calm",13,blue)+text(125,20,"Joy",17,green)+text(126,57,"Clarity",12,ink)+text(58,65,"Focus",15,green);
    return [[15,41,58,23],[15,41,58,62],[58,23,109,15],[58,23,109,43],[58,62,109,43],[58,62,152,63]].map(v=>line(...v,pale,3)).join("")+[[15,41],[58,23],[58,62],[109,15],[109,43],[152,63]].map(([x,y],i)=>dot(x,y,i<3?6:4,i<3?green:blue)).join("");
  }
  function chart(row){return '<figure class="chart-study"><svg viewBox="0 0 174 82" role="img" aria-label="'+esc(row.title)+'">'+graph(row.title)+'</svg><figcaption>Sample data</figcaption></figure>';}
  function style(row){
    const f=row.fields,vars=Object.fromEntries((f["Design System Variables"]||"").split(/,\s*(?=--)/).map(s=>{const i=s.indexOf(":");return [s.slice(0,i).trim(),s.slice(i+1).trim()];}));
    const colours=[...new Set(((f["Primary Colors"]||"")+" "+(f["Secondary Colors"]||"")).match(/#[a-f0-9]{6}\b/gi)||[])];
    const radius=/^\d+(?:\.\d+)?(?:px|rem|em|%)$/.test(vars["--border-radius"]||"")?vars["--border-radius"]:"5px";
    const shadow=/^-?\d+px -?\d+px \d+px$/.test(vars["--shadow-soft-1"]||"")?vars["--shadow-soft-1"]+" #ffffff, "+vars["--shadow-soft-2"]+" #aab0aa":"none";
    return '<div class="style-study" style="--example-radius:'+esc(radius)+';--example-shadow:'+esc(shadow)+';--study-accent:'+esc(colours[0]||green)+'"><div><span>Aa</span><b>'+esc(row.title)+'</b></div>'+(colours.length?'<aside>'+colours.slice(0,6).map(c=>'<i style="background:'+c+'"></i>').join("")+'</aside>':"")+'</div>';
  }
  function motion(row){
    const duration=row.fields.Duration,nums=duration.match(/\d+/g)||[];
    if(!nums.length)return '<div class="timing-study"><strong>'+esc(row.fields.Category)+'</strong><span>'+esc(duration)+'</span></div>';
    const ms=Math.max(1,Number(nums[nums.length-1]));
    return '<div class="timing-study"><span class="timing-track" style="--study-time:'+ms+'ms"><i></i></span><code>'+esc(duration)+'</code></div>';
  }
  return {style,chart,motion};
})();
