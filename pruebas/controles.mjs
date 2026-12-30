import { p, b, s, lleva, foto, err } from './ver.mjs';
const ok=(n,c,d='')=>console.log(c?'bien':'MAL ',n,d), av=n=>p.evaluate(n=>{for(let i=0;i<n;i++){window.__sinDibujo=i<n-1;__juego.avanza(1/60)}window.__sinDibujo=1},n), J=f=>p.evaluate(f);
const T=(t,pts)=>p.evaluate(([t,pts])=>{const z=document.querySelector('#zona'),A=window.__d||(window.__d=new Map()),q=new Map(pts.map(a=>[a[2],a]));const e=(n,[x,y,id])=>z.dispatchEvent(new PointerEvent(n,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}));for(const[id,a]of A)if(!q.has(id)){e('pointerup',a);A.delete(id)}for(const[id,a]of q){e(A.has(id)?'pointermove':'pointerdown',a);A.set(id,a)}},[t,pts]);
await p.tap('#entra'); await av(200); ok('entra y arranca la cuenta', await J(()=>__juego.carrera.salida<=0&&!document.querySelector('#juego').classList.contains('portada')));
await T('touchStart',[[720,300,1]]); await av(120); ok('pulgar derecho da gas', await J(()=>__juego.moto.kmh>50), await J(()=>__juego.moto.kmh.toFixed(0)+' km/h'));
await T('touchStart',[[720,300,1],[120,300,2]]); await T('touchMove',[[720,300,1],[170,350,2]]); await av(20); const y=await J(()=>({y:__juego.moto.yaw,l:__juego.moto.lean,g:__juego.moto.ctl.giro,p:__juego.moto.ctl.peso})); await foto('c-toque'); ok('izquierdo gira a la derecha e inclina a la vez que el gas', y.g>.4&&y.p<-.3&&y.l>.2, JSON.stringify(y)); 
await T('touchEnd',[[720,300,1]]); ok('soltar el izquierdo conserva el gas', await J(()=>{__juego.avanza(.016);return __juego.moto.ctl.gas===1&&__juego.moto.ctl.giro===0}));
await lleva(440,1.5); await J(()=>{for(let i=0;i<300&&!(__juego.moto.enAire&&__juego.moto.aire>.2&&__juego.moto.vy>3);i++)__juego.paso()}); await av(1);
await T('touchMove',[[720,270,1]]); await T('touchMove',[[722,240,1]]); ok('deslizar arriba en el aire = Pino', await J(()=>__juego.moto.truco&&__juego.moto.truco.nombre)==='Pino'); await av(12); await foto('c-truco');
const m0=await J(()=>__juego.moto.medidor); await av(90); ok('truco completo sube el medidor', await J(()=>__juego.moto.medidor)>m0, m0+' → '+await J(()=>__juego.moto.medidor)); await T('touchEnd',[]);
await lleva(440,1.5); await J(()=>{const m=__juego.moto;for(let i=0;i<900&&!(m.enAire&&m.aire>1.2);i++)__juego.paso();m.truca('aba')}); await av(90); ok('truco a medias = caída', await J(()=>__juego.moto.caido>0||__juego.moto.inmune>-3)&&await J(()=>/Al agua/.test(document.querySelector('#mensaje').textContent))); await foto('c-cae');
// teclado
await p.keyboard.down('KeyW'); await p.keyboard.down('KeyD'); await p.keyboard.down('Space'); await av(15); ok('teclado', await J(()=>{const c=__juego.moto.ctl;return c.gas===1&&c.giro>.5&&c.peso===-1})); for(const k of ['KeyW','KeyD','Space'])await p.keyboard.up(k);
// panel
await p.tap('#bPanel'); await av(5); await foto('c-panel'); const a=await J(()=>{const i=document.querySelector('#p-olaAltura');i.value=2;i.dispatchEvent(new Event('input',{bubbles:true}));return __juego.A.olaAltura}); ok('panel cambia las olas', a===2); await av(200); await foto('c-temporal'); await p.click('#pRepon'); ok('valores iniciales', await J(()=>__juego.A.olaAltura)===1); await p.tap('#pCierra');
// vertical
await J(()=>document.fullscreenElement&&document.exitFullscreen()); await p.waitForTimeout(400);
await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(150); await T('touchStart',[[90,700,1]]); await av(20); ok('en vertical el gas funciona girado', await J(()=>__juego.ctl.vertical&&__juego.moto.ctl.gas===1)); await T('touchStart',[[90,700,1],[90,150,2]]); await T('touchMove',[[90,700,1],[90,205,2]]); await av(2); ok('en vertical dirige', await J(()=>__juego.moto.ctl.giro>.7), await J(()=>__juego.moto.ctl.giro.toFixed(2))); await av(10); await foto('c-vertical'); await T('touchEnd',[]);
await p.setViewportSize({width:1280,height:720}); await p.waitForTimeout(150); await av(10); await foto('c-pc');
console.log('fin ctl',err.filter(e=>!/ReadPixels/.test(e)));await b.close();s.close();
