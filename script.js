const usuario=new URLSearchParams(location.search).get('u');
if(!usuario)location.href='index.html';
const KEY='diarioTrading2_'+usuario;      // formato nuevo, con cuentas
const KEY_VIEJO='diarioTrading_'+usuario; // formato anterior, sin cuentas
const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

/* ---------- cargar datos (y pasar lo viejo a "Cuenta 1") ---------- */
function cargar(){
  try{
    const s=JSON.parse(localStorage.getItem(KEY));
    if(s&&Array.isArray(s.cuentas)&&s.cuentas.length){
      s.datos=s.datos||{};
      s.cuentas.forEach(c=>{if(!s.datos[c.id])s.datos[c.id]={}});
      if(!s.cuentas.some(c=>c.id===s.activa))s.activa=s.cuentas[0].id;
      return s;
    }
  }catch(e){}
  let viejo={};
  try{viejo=JSON.parse(localStorage.getItem(KEY_VIEJO))||{}}catch(e){}
  return{cuentas:[{id:'c1',nombre:'Cuenta 1'}],activa:'c1',datos:{c1:viejo}};
}
let estado=cargar();
let datos=estado.datos[estado.activa];   // datos de la cuenta activa

const hoy=new Date();
let mes=hoy.getMonth(),anio=hoy.getFullYear(),diaSel=fmt(hoy);
let periodo='dia',refS=new Date(hoy),cuentaStats=estado.activa;

document.getElementById('volver').textContent='Cambiar de usuario';
document.getElementById('quien').textContent='Perfil de '+usuario;

/* ---------- utilidades ---------- */
function fmt(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function num(v){const x=parseFloat(String(v).replace(',','.'));return isFinite(x)?x:null}
function conDatos(e){return !e.pendiente&&typeof e.ganancia==='number'}
function formato(n,dec){return Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})}
function signo(n){return n>0?'+':n<0?'-':''}
function usd(n){return signo(n)+'$'+formato(n,2)}
function pctOp(e){return(typeof e.saldo==='number'&&e.saldo>0&&typeof e.ganancia==='number')?e.ganancia/e.saldo*100:null}
function abrev(n){
  const a=Math.abs(n);let t;
  if(a>=1e6)t=(Math.round(a/1e5)/10)+'M';
  else if(a>=1000){const v=a/1000;t=(v>=100?Math.round(v):Math.round(v*10)/10)+'k'}
  else t=String(Math.round(a*10)/10);
  return signo(n)+t;
}
function nombreCuenta(id){const c=estado.cuentas.find(x=>x.id===id);return c?c.nombre:''}

/* ---------- guardado ---------- */
function persistir(){
  const limpio={};
  estado.cuentas.forEach(c=>{
    const mapa=estado.datos[c.id]||{},l={};
    for(const k in mapa){
      const lista=mapa[k].filter(e=>!e.pendiente);
      if(lista.length)l[k]=lista;
    }
    limpio[c.id]=l;
  });
  try{localStorage.setItem(KEY,JSON.stringify({cuentas:estado.cuentas,activa:estado.activa,datos:limpio}))}
  catch(e){alert('La memoria del navegador está llena. Borra capturas viejas.')}
}

function descartarPendientes(){
  for(const k in datos){
    datos[k]=datos[k].filter(e=>!e.pendiente);
    if(!datos[k].length)delete datos[k];
  }
}

/* ---------- cuentas ---------- */
function pintarCuentas(){
  const cont=document.getElementById('cuentas');cont.innerHTML='';
  const enStats=!vistaStats.hidden;
  const actual=enStats?cuentaStats:estado.activa;
  estado.cuentas.forEach(c=>{
    const b=document.createElement('button');
    b.className='pill'+(c.id===actual?' activa':'');
    b.textContent=c.nombre;
    b.onclick=()=>{enStats?elegirCuentaStats(c.id):cambiarCuenta(c.id)};
    cont.appendChild(b);
  });
  if(enStats){
    const t=document.createElement('button');
    t.className='pill'+(cuentaStats==='todas'?' activa':'');
    t.textContent='Todas las cuentas';
    t.onclick=()=>elegirCuentaStats('todas');
    cont.appendChild(t);
  }else{
    const n=document.createElement('button');n.className='pill nueva';n.textContent='+ Nueva cuenta';n.onclick=nuevaCuenta;
    const r=document.createElement('button');r.className='mini';r.textContent='Renombrar';r.onclick=renombrarCuenta;
    const x=document.createElement('button');x.className='mini rojo';x.textContent='Borrar cuenta';x.onclick=borrarCuenta;
    cont.appendChild(n);cont.appendChild(r);cont.appendChild(x);
  }
}
function irACuenta(id){
  descartarPendientes();
  estado.activa=id;
  if(!estado.datos[id])estado.datos[id]={};
  datos=estado.datos[id];
  persistir();
  refrescar();
}
function cambiarCuenta(id){if(id!==estado.activa)irACuenta(id)}
function nuevaCuenta(){
  const n=prompt('Nombre de la cuenta nueva:','Cuenta '+(estado.cuentas.length+1));
  if(!n||!n.trim())return;
  const id='c'+Date.now();
  estado.cuentas.push({id,nombre:n.trim()});
  estado.datos[id]={};
  irACuenta(id);
}
function renombrarCuenta(){
  const c=estado.cuentas.find(x=>x.id===estado.activa);
  const n=prompt('Nuevo nombre para la cuenta:',c.nombre);
  if(!n||!n.trim())return;
  c.nombre=n.trim();
  persistir();refrescar();
}
function borrarCuenta(){
  if(estado.cuentas.length===1){alert('Necesitas tener al menos una cuenta.');return}
  const c=estado.cuentas.find(x=>x.id===estado.activa);
  if(!confirm('¿Borrar "'+c.nombre+'" con todas sus capturas? Esto no se puede deshacer.'))return;
  estado.cuentas=estado.cuentas.filter(x=>x.id!==c.id);
  delete estado.datos[c.id];
  estado.activa=estado.cuentas[0].id;
  datos=estado.datos[estado.activa];
  persistir();refrescar();
}
function elegirCuentaStats(id){cuentaStats=id;pintarCuentas();estadisticas()}
function refrescar(){
  pintarCuentas();calendario();entradas();
  if(!vistaStats.hidden)estadisticas();
}

/* ---------- calendario ---------- */
function calendario(){
  document.getElementById('titMes').textContent=MESES[mes]+' '+anio;
  const cont=document.getElementById('dias');cont.innerHTML='';
  const inicio=(new Date(anio,mes,1).getDay()+6)%7;
  const total=new Date(anio,mes+1,0).getDate();
  for(let i=0;i<inicio;i++){const v=document.createElement('div');v.className='dia vacio';cont.appendChild(v)}
  for(let d=1;d<=total;d++){
    const clave=fmt(new Date(anio,mes,d));
    const guardadas=(datos[clave]||[]).filter(e=>!e.pendiente);
    const b=document.createElement('button');
    b.className='dia'+(clave===fmt(hoy)?' hoy':'')+(clave===diaSel?' sel':'');
    b.appendChild(document.createTextNode(d));
    const conG=guardadas.filter(conDatos);
    if(conG.length){
      const suma=conG.reduce((a,e)=>a+e.ganancia,0);
      const m=document.createElement('div');
      m.className='monto '+(suma>0?'pos':suma<0?'neg':'cero');
      m.textContent=suma===0?'0':abrev(suma);
      b.appendChild(m);
    }
    const p=document.createElement('div');p.className='puntos';
    guardadas.slice(0,4).forEach(e=>{const s=document.createElement('span');s.className='punto '+(e.res||'breakeven');p.appendChild(s)});
    b.appendChild(p);
    b.onclick=()=>{descartarPendientes();diaSel=clave;calendario();entradas()};
    cont.appendChild(b);
  }
}

/* ---------- entradas del día ---------- */
function campo(texto,valor,placeholder){
  const w=document.createElement('div');
  const l=document.createElement('label');l.textContent=texto;
  const i=document.createElement('input');i.type='number';i.step='any';i.placeholder=placeholder;
  i.value=(typeof valor==='number')?valor:'';
  w.appendChild(l);w.appendChild(i);
  return{w,i};
}

function entradas(){
  const [a,m,d]=diaSel.split('-');
  document.getElementById('titDia').textContent=d+' de '+MESES[m-1]+' de '+a;
  const cont=document.getElementById('entradas');cont.innerHTML='';
  (datos[diaSel]||[]).forEach((e,i)=>{
    const c=document.createElement('div');c.className='entrada';
    let aviso=null;
    if(e.pendiente){aviso=document.createElement('div');aviso.className='aviso';aviso.textContent='Sin guardar';c.appendChild(aviso)}
    const img=document.createElement('img');img.src=e.img;

    const campos=document.createElement('div');campos.className='campos';
    const cS=campo('Saldo inicial ($)',e.saldo,'Ej: 1000');
    const cG=campo('Ganancia / pérdida ($)',e.ganancia,'Ej: 50 o -30');
    const cP=campo('Pips',e.pips,'Ej: 25 o -10');
    campos.appendChild(cS.w);campos.appendChild(cG.w);campos.appendChild(cP.w);

    const pct=document.createElement('div');pct.className='pct';
    function actualizarPct(){
      const s=num(cS.i.value),g=num(cG.i.value);
      if(s!==null&&s>0&&g!==null){
        const v=g/s*100;
        pct.textContent='Rendimiento de la operación: '+signo(v)+formato(v,2)+'%';
        pct.className='pct '+(v>0?'pos':v<0?'neg':'');
      }else{
        pct.textContent='Rendimiento: llena el saldo inicial y la ganancia o pérdida';
        pct.className='pct';
      }
    }
    cS.i.oninput=actualizarPct;cG.i.oninput=actualizarPct;actualizarPct();

    const t=document.createElement('textarea');t.placeholder='Escribe tu comentario...';t.value=e.nota;
    const f=document.createElement('div');f.className='acciones';
    const s=document.createElement('select');
    [['','Break even'],['ganancia','Ganancia'],['perdida','Pérdida']].forEach(o=>{const op=document.createElement('option');op.value=o[0];op.textContent=o[1];s.appendChild(op)});
    s.value=e.res;
    const g=document.createElement('button');g.className='guardar';g.textContent='Guardar';
    g.onclick=()=>{
      e.nota=t.value;
      e.saldo=num(cS.i.value);e.ganancia=num(cG.i.value);e.pips=num(cP.i.value);
      // si hay ganancia o pérdida, el resultado se pone solo
      if(e.ganancia!==null)s.value=e.ganancia>0?'ganancia':e.ganancia<0?'perdida':'';
      e.res=s.value;
      delete e.pendiente;
      persistir();calendario();
      if(aviso){aviso.remove();aviso=null}
      g.textContent='Guardado ✓';
      setTimeout(()=>{g.textContent='Guardar'},1500);
    };
    const x=document.createElement('button');x.className='borrar';x.textContent='Borrar';
    x.onclick=()=>{if(confirm('¿Borrar esta captura?')){datos[diaSel].splice(i,1);persistir();calendario();entradas()}};
    f.appendChild(s);f.appendChild(g);f.appendChild(x);
    c.appendChild(img);c.appendChild(campos);c.appendChild(pct);c.appendChild(t);c.appendChild(f);
    cont.appendChild(c);
  });
}

function agregar(file){
  if(!file||!file.type.startsWith('image/'))return;
  const r=new FileReader();
  r.onload=()=>{
    const im=new Image();
    im.onload=()=>{
      const esc=Math.min(1,1200/im.width);
      const cv=document.createElement('canvas');
      cv.width=im.width*esc;cv.height=im.height*esc;
      cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
      (datos[diaSel]=datos[diaSel]||[]).push({img:cv.toDataURL('image/jpeg',0.75),nota:'',res:'',saldo:null,ganancia:null,pips:null,pendiente:true});
      calendario();entradas();
    };
    im.src=r.result;
  };
  r.readAsDataURL(file);
}

/* ---------- estadísticas ---------- */
function rango(p,ref){
  const y=ref.getFullYear(),m=ref.getMonth(),d=ref.getDate();
  if(p==='dia')return{ini:new Date(y,m,d),fin:new Date(y,m,d)};
  if(p==='semana'){const o=(ref.getDay()+6)%7;return{ini:new Date(y,m,d-o),fin:new Date(y,m,d-o+6)}}
  if(p==='mes')return{ini:new Date(y,m,1),fin:new Date(y,m+1,0)};
  return{ini:new Date(y,0,1),fin:new Date(y,11,31)};
}
function tituloRango(p,r){
  const i=r.ini,f=r.fin,corto=x=>MESES[x.getMonth()].slice(0,3);
  if(p==='dia')return i.getDate()+' de '+MESES[i.getMonth()]+' de '+i.getFullYear();
  if(p==='semana')return 'Semana del '+i.getDate()+' '+corto(i)+' al '+f.getDate()+' '+corto(f)+' '+f.getFullYear();
  if(p==='mes')return MESES[i.getMonth()]+' '+i.getFullYear();
  return String(i.getFullYear());
}
function opsDeCuenta(id,ini,fin){
  const mapa=estado.datos[id]||{},out=[];
  Object.keys(mapa).filter(k=>k>=ini&&k<=fin).forEach(k=>mapa[k].filter(conDatos).forEach(e=>out.push(e)));
  return out;
}
function resumenOps(ops){
  const total=ops.reduce((a,e)=>a+e.ganancia,0);
  const pct=ops.reduce((a,e)=>a+(pctOp(e)||0),0);
  const pips=ops.reduce((a,e)=>a+(typeof e.pips==='number'?e.pips:0),0);
  const gan=ops.filter(e=>e.ganancia>0).length,per=ops.filter(e=>e.ganancia<0).length;
  return{total,pct,pips,gan,per,be:ops.length-gan-per,n:ops.length};
}
const clasePN=n=>n>0?'pos':n<0?'neg':'';

function tarjeta(titulo,valor,clase,grande){
  const t=document.createElement('div');t.className='tarjeta'+(grande?' grande':'');
  const s=document.createElement('small');s.textContent=titulo;
  const v=document.createElement('strong');v.textContent=valor;if(clase)v.className=clase;
  t.appendChild(s);t.appendChild(v);return t;
}

/* círculo de estadísticas (dona) */
function donut(segs,totalFijo,centro,sub){
  const NS='http://www.w3.org/2000/svg',R=52,C=2*Math.PI*R;
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('viewBox','0 0 140 140');svg.setAttribute('class','donut');
  function circulo(color){
    const c=document.createElementNS(NS,'circle');
    c.setAttribute('cx','70');c.setAttribute('cy','70');c.setAttribute('r',String(R));
    c.setAttribute('fill','none');c.setAttribute('stroke',color);c.setAttribute('stroke-width','14');
    c.setAttribute('transform','rotate(-90 70 70)');
    return c;
  }
  svg.appendChild(circulo('rgba(139,151,179,0.15)'));
  const total=totalFijo||segs.reduce((a,s)=>a+s.valor,0);
  let desde=0;const animar=[];
  if(total>0)segs.forEach(s=>{
    if(s.valor<=0)return;
    const largo=C*s.valor/total,c=circulo(s.color);
    c.setAttribute('stroke-dasharray','0 '+C);
    c.setAttribute('stroke-dashoffset',String(-desde));
    svg.appendChild(c);animar.push([c,largo]);
    desde+=largo;
  });
  function texto(y,tam,color,peso,contenido){
    const t=document.createElementNS(NS,'text');
    t.setAttribute('x','70');t.setAttribute('y',String(y));t.setAttribute('text-anchor','middle');
    t.setAttribute('font-size',String(tam));t.setAttribute('fill',color);t.setAttribute('font-weight',peso);
    t.setAttribute('font-family','Segoe UI, Arial, sans-serif');
    t.textContent=contenido;svg.appendChild(t);
  }
  texto(76,24,'#e6ebf5','bold',centro);
  texto(94,11,'#8b97b3','normal',sub);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    animar.forEach(([c,l])=>c.setAttribute('stroke-dasharray',l+' '+(C-l)));
  }));
  return svg;
}
function anillo(titulo,svg,leyenda){
  const d=document.createElement('div');d.className='anillo';
  const s=document.createElement('small');s.textContent=titulo;
  d.appendChild(s);d.appendChild(svg);
  if(leyenda){
    const l=document.createElement('div');l.className='leyenda';
    leyenda.forEach(([color,txt])=>{
      const it=document.createElement('span');
      const i=document.createElement('i');i.style.background=color;
      it.appendChild(i);it.appendChild(document.createTextNode(txt));l.appendChild(it);
    });
    d.appendChild(l);
  }
  return d;
}

function estadisticas(){
  const r=rango(periodo,refS);
  document.getElementById('titStats').textContent=tituloRango(periodo,r);
  const ini=fmt(r.ini),fin=fmt(r.fin);
  const todas=cuentaStats==='todas';
  const ids=todas?estado.cuentas.map(c=>c.id):[cuentaStats];
  const porCuenta=ids.map(id=>({id,ops:opsDeCuenta(id,ini,fin)}));
  const ops=[].concat(...porCuenta.map(x=>x.ops));
  const cont=document.getElementById('tarjetas');cont.innerHTML='';
  if(!ops.length){
    const v=document.createElement('div');v.className='vacio-stats';
    v.textContent='No hay operaciones con ganancia o pérdida guardadas en este periodo.';
    cont.appendChild(v);return;
  }
  const R=resumenOps(ops);
  const mejor=Math.max(...ops.map(e=>e.ganancia)),peor=Math.min(...ops.map(e=>e.ganancia));
  const acierto=R.gan/R.n*100;

  const resumen=document.createElement('div');resumen.className='resumen';
  resumen.appendChild(tarjeta('Resultado',usd(R.total),clasePN(R.total),true));
  resumen.appendChild(tarjeta('Porcentaje',signo(R.pct)+formato(R.pct,2)+'%',clasePN(R.pct),true));
  resumen.appendChild(tarjeta('Pips',signo(R.pips)+formato(R.pips,1),clasePN(R.pips),true));
  cont.appendChild(resumen);

  const anillos=document.createElement('div');anillos.className='anillos';
  anillos.appendChild(anillo('% de acierto',
    donut([{valor:acierto,color:'#22c55e'}],100,formato(acierto,0)+'%',R.gan+' de '+R.n),null));
  anillos.appendChild(anillo('Ganadas, perdidas y break even',
    donut([{valor:R.gan,color:'#22c55e'},{valor:R.per,color:'#ef4444'},{valor:R.be,color:'#22d3ee'}],0,String(R.n),'operaciones'),
    [['#22c55e',R.gan+' ganadas'],['#ef4444',R.per+' perdidas'],['#22d3ee',R.be+' break even']]));
  cont.appendChild(anillos);

  const met=document.createElement('div');met.className='metricas';
  met.appendChild(tarjeta('Operaciones',String(R.n)));
  met.appendChild(tarjeta('Mejor operación',usd(mejor),clasePN(mejor)));
  met.appendChild(tarjeta('Peor operación',usd(peor),clasePN(peor)));
  cont.appendChild(met);

  if(todas){
    const caja=document.createElement('div');caja.className='por-cuenta';
    const h=document.createElement('h3');h.textContent='Detalle por cuenta';caja.appendChild(h);
    const tb=document.createElement('table');
    const cab=document.createElement('tr');
    ['Cuenta','Operaciones','Resultado','Porcentaje'].forEach(t=>{const th=document.createElement('th');th.textContent=t;cab.appendChild(th)});
    tb.appendChild(cab);
    porCuenta.forEach(x=>{
      const rs=resumenOps(x.ops),tr=document.createElement('tr');
      const celdas=[[nombreCuenta(x.id),''],[String(rs.n),''],
        [rs.n?usd(rs.total):'-',rs.n?clasePN(rs.total):''],
        [rs.n?signo(rs.pct)+formato(rs.pct,2)+'%':'-',rs.n?clasePN(rs.pct):'']];
      celdas.forEach(([t,c])=>{const td=document.createElement('td');td.textContent=t;if(c)td.className=c;tr.appendChild(td)});
      tb.appendChild(tr);
    });
    caja.appendChild(tb);cont.appendChild(caja);
  }
}
function mover(dir){
  const y=refS.getFullYear(),m=refS.getMonth(),d=refS.getDate();
  if(periodo==='dia')refS=new Date(y,m,d+dir);
  else if(periodo==='semana')refS=new Date(y,m,d+7*dir);
  else if(periodo==='mes')refS=new Date(y,m+dir,1);
  else refS=new Date(y+dir,0,1);
  estadisticas();
}

/* ---------- pestañas ---------- */
const vistaDiario=document.getElementById('vistaDiario'),vistaStats=document.getElementById('vistaStats');
const tabDiario=document.getElementById('tabDiario'),tabStats=document.getElementById('tabStats');
tabDiario.onclick=()=>{
  vistaStats.hidden=true;vistaDiario.hidden=false;
  tabDiario.classList.add('activa');tabStats.classList.remove('activa');
  pintarCuentas();calendario();entradas();
};
tabStats.onclick=()=>{
  descartarPendientes();
  const [a,m,d]=diaSel.split('-');refS=new Date(+a,+m-1,+d);
  cuentaStats=estado.activa;
  vistaDiario.hidden=true;vistaStats.hidden=false;
  tabStats.classList.add('activa');tabDiario.classList.remove('activa');
  pintarCuentas();estadisticas();
};
document.querySelectorAll('.per').forEach(b=>{
  b.onclick=()=>{
    periodo=b.dataset.p;
    document.querySelectorAll('.per').forEach(x=>x.classList.toggle('activa',x===b));
    estadisticas();
  };
});
document.getElementById('antS').onclick=()=>mover(-1);
document.getElementById('sigS').onclick=()=>mover(1);

/* ---------- subir capturas y navegación ---------- */
const zona=document.getElementById('zona'),archivo=document.getElementById('archivo');
document.getElementById('btnSubir').onclick=()=>archivo.click();
archivo.onchange=()=>{[...archivo.files].forEach(agregar);archivo.value=''};
zona.ondragover=e=>e.preventDefault();
zona.ondrop=e=>{e.preventDefault();[...e.dataTransfer.files].forEach(agregar)};
document.addEventListener('paste',e=>{
  if(vistaDiario.hidden)return;
  [...e.clipboardData.items].forEach(it=>{if(it.type.startsWith('image/'))agregar(it.getAsFile())});
});
document.getElementById('ant').onclick=()=>{mes--;if(mes<0){mes=11;anio--}calendario()};
document.getElementById('sig').onclick=()=>{mes++;if(mes>11){mes=0;anio++}calendario()};

window.addEventListener('beforeunload',e=>{
  if(Object.values(datos).some(l=>l.some(x=>x.pendiente))){e.preventDefault();e.returnValue=''}
});

pintarCuentas();calendario();entradas();