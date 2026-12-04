const usuario=new URLSearchParams(location.search).get('u');
if(!usuario)location.href='index.html';
const KEY='diarioTrading_'+usuario;
const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
let datos={};
try{datos=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const hoy=new Date();
let mes=hoy.getMonth(),anio=hoy.getFullYear(),diaSel=fmt(hoy);

document.getElementById('volver').textContent='Diario de '+usuario+' · Cambiar de usuario';

function fmt(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}

function persistir(){
  const limpio={};
  for(const k in datos){
    const lista=datos[k].filter(e=>!e.pendiente);
    if(lista.length)limpio[k]=lista;
  }
  try{localStorage.setItem(KEY,JSON.stringify(limpio))}catch(e){alert('La memoria del navegador está llena. Borra capturas viejas.')}
}

function descartarPendientes(){
  for(const k in datos){
    datos[k]=datos[k].filter(e=>!e.pendiente);
    if(!datos[k].length)delete datos[k];
  }
}

function calendario(){
  document.getElementById('titMes').textContent=MESES[mes]+' '+anio;
  const cont=document.getElementById('dias');cont.innerHTML='';
  const inicio=(new Date(anio,mes,1).getDay()+6)%7;
  const total=new Date(anio,mes+1,0).getDate();
  for(let i=0;i<inicio;i++){const v=document.createElement('div');v.className='dia vacio';cont.appendChild(v)}
  for(let d=1;d<=total;d++){
    const clave=fmt(new Date(anio,mes,d));
    const b=document.createElement('button');
    b.className='dia'+(clave===fmt(hoy)?' hoy':'')+(clave===diaSel?' sel':'');
    b.textContent=d;
    const p=document.createElement('div');p.className='puntos';
    (datos[clave]||[]).filter(e=>!e.pendiente).slice(0,4).forEach(e=>{const s=document.createElement('span');s.className='punto '+(e.res||'breakeven');p.appendChild(s)});
    b.appendChild(p);
    b.onclick=()=>{descartarPendientes();diaSel=clave;calendario();entradas()};
    cont.appendChild(b);
  }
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
    const t=document.createElement('textarea');t.placeholder='Escribe tu comentario...';t.value=e.nota;
    const f=document.createElement('div');f.className='fila';
    const s=document.createElement('select');
    [['','Break even'],['ganancia','Ganancia'],['perdida','Pérdida']].forEach(o=>{const op=document.createElement('option');op.value=o[0];op.textContent=o[1];s.appendChild(op)});
    s.value=e.res;
    const g=document.createElement('button');g.className='guardar';g.textContent='Guardar';
    g.onclick=()=>{
      e.nota=t.value;e.res=s.value;delete e.pendiente;
      persistir();calendario();
      if(aviso){aviso.remove();aviso=null}
      g.textContent='Guardado ✓';
      setTimeout(()=>{g.textContent='Guardar'},1500);
    };
    const x=document.createElement('button');x.className='borrar';x.textContent='Borrar';
    x.onclick=()=>{if(confirm('¿Borrar esta captura?')){datos[diaSel].splice(i,1);persistir();calendario();entradas()}};
    f.appendChild(s);f.appendChild(g);f.appendChild(x);
    c.appendChild(img);c.appendChild(t);c.appendChild(f);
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
      (datos[diaSel]=datos[diaSel]||[]).push({img:cv.toDataURL('image/jpeg',0.75),nota:'',res:'',pendiente:true});
      calendario();entradas();
    };
    im.src=r.result;
  };
  r.readAsDataURL(file);
}

const zona=document.getElementById('zona'),archivo=document.getElementById('archivo');
document.getElementById('btnSubir').onclick=()=>archivo.click();
archivo.onchange=()=>{[...archivo.files].forEach(agregar);archivo.value=''};
zona.ondragover=e=>e.preventDefault();
zona.ondrop=e=>{e.preventDefault();[...e.dataTransfer.files].forEach(agregar)};
document.addEventListener('paste',e=>{[...e.clipboardData.items].forEach(it=>{if(it.type.startsWith('image/'))agregar(it.getAsFile())})});
document.getElementById('ant').onclick=()=>{mes--;if(mes<0){mes=11;anio--}calendario()};
document.getElementById('sig').onclick=()=>{mes++;if(mes>11){mes=0;anio++}calendario()};

window.addEventListener('beforeunload',e=>{
  if(Object.values(datos).some(l=>l.some(x=>x.pendiente))){e.preventDefault();e.returnValue=''}
});

calendario();entradas();