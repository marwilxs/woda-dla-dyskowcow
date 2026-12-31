const S=require('./silnik.js'),A=require('assert');const D=S.DZIEN;let n=0;
const bl=(a,b,t,m)=>{n++;A(Math.abs(a-b)<=t,`${m}: ${a} zamiast ${b}`)};
const M={start:'2026-10-23',dl:100,szer:60,wys:50,netto:240,wystroj:'ozdobne',oslona:'szczeliny',pokojT:20.75,pokojRH:50,profil:'dorosle',ile:9,dlRyb:12,pokarmy:[{typ:'serce',jak:'krazek',d:12,h:.5,szt:1}],napow:true,metoda:'sol',mineral:'discusfood',roEC:10};
const T=Date.parse('2026-12-23T23:00');
// przykłady z opracowania
bl(S.gramy(M.pokarmy[0]),59,.6,'krążek');bl(S.karmienie(M).b,10.5,.1,'białko');bl(S.karmienie(M).no3,18.6,.5,'NO3 z karmienia');
bl(S.karmienie({dl:1,netto:300,pokarmy:[{typ:'inny',proc:45,jak:'g',g:10}]}).no3,6.4,.1,'10 g suchego');
for(const[p,f]of[[6,.0007],[7,.007],[8,.0656]])bl(S.udzialNH3(p,28)/f,1,.03,'NH3 pH '+p);
const par=(t,r,h)=>S.parowanieWzor({dl:100,szer:100,oslona:'otwarte',pokojT:r,pokojRH:h,cele:{temp:t}});
for(const[t,r,h,e]of[[26,24,60,6.1],[28,22,50,9.5],[30,22,40,12.4],[28,24,60,7.7]])bl(par(t,r,h),e,.2,'parowanie');
bl(S.parowanieWzor({...M,oslona:'otwarte'}),6.2,.8,'parowanie z pomiarem');
let w=S.przepis({profil:'dorosle',metoda:'kran',kranEC:600,roEC:10,kranGH:12,kranNO3:20},100);bl(w.udzialRO,.593,.002,'udział RO');bl(w.ec,250,.1,'EC mieszanki');bl(w.no3,8.1,.1,'NO3 mieszanki');
w=S.przepis({profil:'dorosle',mineral:'dennerle',metoda:'sol',roEC:10},100);bl(w.skladniki[1].ile,17.1,.1,'Dennerle');bl(w.gh,3.4,.05,'GH');bl(w.kh,2.2,.05,'KH');
w=S.przepis({profil:'dorosle',metoda:'zwiazki',roEC:0},100);[100,3.9,4.65,4.4,6].forEach((v,i)=>bl(w.skladniki[i].ile,v,.06,'związki '+i));bl(w.ec,262,3,'EC związków');
A(S.przepis({profil:'dorosle',metoda:'sol'},100).brak);
// przyrost NO3 odzyskany z symulacji z podmianami
{let C=10,l=[{t:T-7*D,typ:'pomiar',no3:10}];for(let i=1;i<=7;i++){C+=4;if(i===3||i===5){C*=.75;l.push({t:T-(7-i)*D,typ:'podmiana',l:60})}}l.push({t:T,typ:'pomiar',no3:C});bl(S.przyrost(M,l).g,4,.001,'przyrost')}
// plan z pomiarów: 10 mg/l tygodniowo przy limicie 20 => 50% co 7 dni
{const l=[{t:T-7*D,typ:'pomiar',no3:5,ph:7,nh4:0,no2:0},{t:T,typ:'pomiar',no3:15,ph:7,nh4:0,no2:0,ec:260}];const p=S.plan(M,l,T);bl(p.x,.5,.001,'x');bl(p.n,7,0,'n');A.equal(p.zrodlo,'pomiary');A.equal(S.dojrzalosc(l).stan,'dojrzaly')}
{const l=[{t:T-7*D,typ:'pomiar',no3:0},{t:T,typ:'pomiar',no3:20,ph:7,nh4:0,no2:0,ec:260}];const p=S.plan(M,l,T);bl(p.x*7/p.n,1,.35,'20/tydz.')}
// kwaśna woda, brak testu NH4
const wm=[{t:T,typ:'pomiar',ec:1300,ph:5.5,temp:28.5},{t:T-2*D,typ:'pomiar',parow:6,oslona:'otwarte'}];
{const p=S.plan(M,wm,T);bl(p.l,30,0,'litry');bl(p.n,1,0,'codziennie');A(p.kwas);bl(S.parowanie(M,wm).l,2.4,.01,'przeliczone parowanie');}
// wysoka NO3 i NO2: limity i alarm
{const l=[...wm,{t:T,typ:'pomiar',no3:200,nh4:0,no2:.1,ph:7,kh:3}];const p=S.plan(M,l,T);A(p.x<=.3&&p.n===1);bl(p.x,.248,.003,'limit EC')}
{const l=[{t:T,typ:'pomiar',ph:8,nh4:.5,temp:28}];A(S.ostrzezenia(M,l,T)[0].tytul.includes('Toksyczny'))}
// pomiar przewodności zapisany razem z podmianą jest ważniejszy niż rozcieńczanie
{const l=[{t:T-2*36e5,typ:'pomiar',ec:1404}],e=x=>S.plan(M,[...l,{t:T-36e5,typ:'podmiana',l:30,...x}],T).EC;bl(e({ecW:1280}),1388.5,2,'nowa woda');bl(e({ec:1280}),1280,1,'po podmianie');bl(e({ec:1280,ecW:412}),1280,1,'oba pola');A(S.ostrzezenia(M,[...l,{t:T-36e5,typ:'podmiana',l:30,ec:1280}],T).some(o=>/Przewodność 1\s?28\d/.test(o.tytul)))}
// przewodność rośnie między pomiarami, także bez podmiany; tempo z pomiarów i z karmienia
{const e=(d,ec,x)=>({t:T-d*D,typ:'pomiar',ec,...x}),p=l=>S.plan(M,l,T),pd=(d,x)=>({t:T-d*D,typ:'podmiana',l:60,...x}),kar=S.karmienie(M).no3,z0={...M,pokarmy:[]},rate=(l,z=z0,no3=0)=>S.przyrostEC(z,l,250,no3);
bl(p([e(0,1280)]).EC,1280,0,'świeży wynik');bl(p([e(1,1280)]).EC,1280+kar,.01,'dzień bez podmiany');A(p([e(2,1280)]).EC>p([e(1,1280)]).EC);bl(p([e(60,1280)]).EC,1280+14*kar,.01,'najwyżej 2 tygodnie');
bl(rate([e(6,1000),e(0,1080)]).g,10,.01,'80 przez 6 dni i 2 dni szacunku 0');bl(rate([e(6,1000),e(0,1080)],M,40/3).g,40/3,.01,'zgodne źródła');
{let C=1000;const l=[e(6,1000)];for(let i=1;i<=6;i++){C+=20;if(i===2||i===4){C=S.poPodmianie(C,250,.25);l.push(pd(6-i))}}bl(rate([...l,e(0,C)],z0,20).g,20,.01,'podmiany po drodze')}
bl(rate([e(2,1000),e(.01,1100),e(0,1040)]).g,rate([e(2,1000),e(0,1040)]).g,.001,'poprawiony wynik');A.equal(rate([e(5,1000),e(0,700)]).g,0);bl(rate([e(1,300),e(0,1300)]).g,65,.01,'limit 5%');
A.equal(S.przyrostEC(z0,[e(4,1000),pd(2),e(0,900)],null,0).dni,0);
const q=S.prognoza(p([e(0,1280)]),3,{x:0,n:1});bl(q.zwyczaj[3].ec,1280+3*kar,.01,'prognoza bez podmian');A(S.ostrzezenia(M,[e(2,1280)],T).some(o=>/Przewodność około 1/.test(o.tytul)));n+=5}
// kwaśna woda bez NH4: przepis z domu bez sody, po NH4 = 0 soda wraca
{const zd={...M,metoda:'dom',zapasy:{ro:true,cacl2:true,mgso4:true,nahco3:true}},so=l=>{const p=S.plan(zd,l,T);return[p.bezSody,S.przepis(p.zw,30).skladniki.some(s=>s.co.includes('Soda'))]};A.deepEqual(so([{t:T,typ:'pomiar',ph:5.5,ec:1280}]),[true,false]);A.deepEqual(so([{t:T,typ:'pomiar',ph:5.5,ec:1280,nh4:0}]),[false,true]);A.deepEqual(so([{t:T,typ:'pomiar',ph:7}]),[false,true]);n+=3}
// gotowe akwaria: litry producenta i powierzchnia delty
{const L=require('./akwaria.js').LISTA;A.equal(new Set(L.map(x=>x.id)).size,L.length);for(const x of L){A(S.KSZTALTY[x.ksztalt],x.id);const p=S.powierzchnia(x);A(p>0&&p<=x.dl*x.szer,x.id);A(x.poj<=x.dl*x.szer*x.wys/1000*1.03,'za dużo litrów '+x.id);if(x.ksztalt==='prostokat')A(x.poj>=x.dl*x.szer*x.wys/1000*.79,'za mało litrów '+x.id)}
const d=L.find(x=>x.nazwa.startsWith('Delta, 80 l'));bl(S.brutto(d),80,0,'delta');bl(S.powierzchnia(d),2000,1,'powierzchnia delty');bl(S.litry({...d,wystroj:'ozdobne'}),64,0,'delta netto');bl(S.brutto({dl:57,szer:57,wys:40,ksztalt:'narozne'}),80,1,'delta bez litrów');bl(S.brutto({dl:100,szer:60,wys:50}),300,0,'prostokąt');bl(S.parowanieWzor({...M,...d,oslona:'otwarte'})/S.parowanieWzor({...M,oslona:'otwarte'}),1/3,.001,'parowanie delty')}
// „Ogranicz glony”: cele, pierwszeństwo bezpieczeństwa ryb, fosforany
{const on={...M,rosliny:true,glony:{on:true,godz:10}},s=(d,x)=>({t:T-d*D,typ:'pomiar',...x}),dobra={ph:7,nh4:0,no2:0,ec:260};
bl(S.cele(on).no3,10,0,'cel NO3');bl(S.cele({...on,cele:{no3:5}}).no3,5,0,'niższy własny cel');bl(S.cele(M).no3,20,0,'bez przełącznika');A.equal(S.glony(M,[],T),null);
const l=[s(7,{no3:5}),s(0,{no3:12,...dobra})],p=S.plan(on,l,T),b=S.plan(M,l,T);A(p.x/p.n>b.x/b.n&&p.x<=.505,'częstsze podmiany');A(!S.ostrzezenia(on,l,T).some(o=>/Azotany/.test(o.tytul)),'cel dla glonów to nie alarm');
for(const zle of[{ph:5.5},{ph:7,no2:.1,nh4:0},{ph:7,no2:0,nh4:1.5}]){const q=[s(7,{no3:5,po4:.1}),s(0,{no3:30,po4:3,ec:260,...zle})],a=S.plan(on,q,T),c=S.plan(M,q,T);A(a.glonyStop);A.deepEqual([a.l,a.n,a.termin],[c.l,c.n,c.termin]);n++}
let q=S.plan(on,[s(4,{po4:.2}),s(0,{po4:.8,...dobra})],T);bl(q.gP,.15,.001,'przyrost PO4');A(q.przezPO4&&!q.po4Nierealne);
q=S.plan(on,[s(4,{po4:0}),s(0,{po4:4,...dobra})],T);A(q.po4Nierealne);const w0=S.plan(M,[s(0,dobra)],T);A.deepEqual([q.x,q.n],[w0.x,w0.n]);
A(S.plan({...on,metoda:'samkran',kranEC:300,kranNO3:15},[s(0,dobra)],T).glonyWoda);
const g=S.glony(on,l,T);A(/Skróć światło z 10 do 6/.test(g.rady[0].tytul));A(!S.glony({...on,profil:'mlode'},[s(0,{no3:30,...dobra})],T).rady.some(r=>/pokarm/.test(r.tytul)));A(S.glony(on,[s(0,{no3:2,...dobra})],T).rady.some(r=>/niżej nie schodź/.test(r.tytul)));n+=9}
// raport stanu: cele, nieaktualne wyniki, ogólna ocena
{const x={...M,ile:4,pokarmy:[{typ:'granulat',jak:'g',g:2}]},d={typ:'pomiar',ph:7,nh4:0,no2:0,no3:10,kh:3,temp:28.5,ec:300},st=(o,z=x)=>S.raport(z,[{t:T,...d,...o}],T).stan,w=(k,z=x)=>S.raport(z,[{t:T,...d}],T).wiersze.find(q=>q.k===k);
A.equal(st({}),'ok');A.equal(st({no2:.2}),'alarm');A.equal(st({no3:30}),'uwaga');A.equal(S.raport(x,[],T).stan,'brak');A.equal(S.raport(x,[{t:T-90*D,...d}],T).stan,'brak');A(S.raport(x,[{t:T-90*D,...d}],T).wiersze.every(q=>q.v===null||q.stary));
A.deepEqual(w('no3').cel,[0,20]);A.deepEqual(w('no3',{...x,glony:{on:true}}).cel,[0,10]);A.deepEqual(w('ec',{...x,cele:{ec:200}}).cel,[200,200]);A(!w('po4')&&w('po4',{...x,glony:{on:true}}));n+=10}
// testy Zooleka: kompletne karty, wyniki z kropli i odczyt koloru
{const Z=require('./testy.js'),t=k=>Z.LISTA.find(x=>x.id===k);const wi=Z.wiedza(),wh=wi.map(x=>x.h).join('');A.equal(wi.length,4);for(const x of Z.LISTA)A(wh.includes(`#testy/${x.id}"`),x.id);A(!/undefined|NaN/.test(wh));n+=3;A.equal(new Set(Z.LISTA.map(x=>x.id)).size,15);
for(const x of Z.LISTA){A(!x.k||S.POLA.includes(x.k),x.id);A(/^https:\/\/zoolek\.pl\/.+\.pdf$/.test(Z.instrukcja(x)));A(!x.barwy||x.barwy.length===x.skala.length);A(!x.uklad||(x.uklad.length===x.skala.length&&x.uklad[0]===0&&x.uklad.at(-1)===1&&x.uklad.every((v,i)=>!i||v>x.uklad[i-1])),x.id);A.equal(!!x.licz,x.kroki.some(k=>k[0]==='licz'),x.id);if(x.licz)A.deepEqual(x.kroki.filter(k=>k[0]==='licz').map(k=>k[3]),Object.keys(x.licz))}
const w=(k,l,m=1)=>Object.fromEntries(t(k).wynik(l,m).map(q=>[q[1],Math.round(q[2]*100)/100]));A.deepEqual(w('ghkh',{a:3,b:8},.5),{KH:1.5,GH:4});A.deepEqual(w('camg',{a:12,b:6}),{Ca:30,Mg:18,GH:8.4});A.deepEqual(w('co2',{a:9}),{'CO₂':18});A.deepEqual(w('ca',{a:21}),{Ca:420});A.deepEqual(w('mg',{a:10,b:40}),{Mg:1200});
for(const[i,a,b]of[[0,4.5,9],[1,6,8]]){const q=t('ph').skale[i];A.equal(q[1].length,12);A.equal(q[2].length,12);A.equal(q[1][1],a);A.equal(q[3].length,2);A.equal(q[1].at(i?-1:-2),b)}A.deepEqual(Z.wartosci('0 0,1; 0,5'),[0,.1,.5]);A.equal(Z.wartosci('0 5 1'),null);A.equal(Z.wartosci('0 x 1'),null);
// kolory ze zdjęcia skali NH₃ w dziennym świetle, cień po prawej stronie
const pola=[[219,216,85],[165,208,136],[167,214,177],[149,209,182],[135,199,182],[33,102,102],[4,51,61]],biele=[[232,238,237],[234,240,240],[234,240,240],[231,237,237],[216,223,222],[177,179,176]],o=(fiolka,bielF,x)=>Z.odczyt({pola,biele,fiolka,bielF,p3:true,...x});
let r=o([2,145,112],biele[4]);A(r.poz>4&&r.poz<5&&r.pewnosc==='niska','między 5 a 7, niepewnie');A(r.od<=4&&r.do>=5);
pola.forEach((c,i)=>{const b=i<6?biele[i]:biele[5],q=o(c,b);A(Math.abs(q.poz-i)<=.5&&q.pewnosc==='dobra','pole '+i+': '+q.poz)});
A.equal(o([2,145,112],biele[4],{pola:pola.map(c=>[c[0]*.8,c[1]*.58,c[2]*.93]),biele:biele.map(()=>[189,138,221])}).blad,'swiatlo');A.equal(o([2,145,112],biele[4],{biele:biele.map(()=>[20,20,20])}).blad,'ciemno');A.equal(o([2,145,112],biele[4],{biele:biele.map(()=>[120,120,120])}).blad,'biel');n+=40}
// historia danych: pierwotne wartości zostają, a każdy dzień liczy się z danych, które wtedy obowiązywały
{const A0={...M,utw:T-10*D},hist=(...z)=>({pierw:{t:A0.utw,pierw:true,pola:{ile:9,dlRyb:12,pokarmy:M.pokarmy,filtry:[{typ:'kubelek',nazwa:'A',zmierzony:450}]}},...Object.fromEntries(z.map((w,i)=>['z'+i,w]))}),por=s=>[{...M.pokarmy[0],szt:s}],no3=(d,v,x)=>({t:T-d*D,typ:'pomiar',no3:v,...x});
const z1={...A0,pokarmy:por(1/3),ile:8,hist:hist({t:T-4*D,pola:{pokarmy:por(1/3)}},{t:T-2*D,pola:{ile:8}},{t:T-D,us:true,pola:{ile:99}})};
A.equal(S.zNa(z1,T-5*D).pokarmy[0].szt,1);A.equal(S.zNa(z1,T-3*D).ile,9);A.equal(S.zNa(z1,T),z1);A.equal(S.polaNa(z1,T).ile,8);
// 4 dni pełnej porcji i 4 dni jednej trzeciej dają to samo tempo na porcję
const ob=S.obciazenie(z1),pelne=S.obciazenie(A0).teraz;bl(ob.calka(T-8*D,T)*ob.teraz,4*pelne+4*ob.teraz,.001,'obciążenie');bl(S.przyrost(z1,[no3(8,10),no3(0,10+.2*(4*pelne+4*ob.teraz))]).g,.2*ob.teraz,.001,'tempo po zmianie porcji');
bl(S.obciazenie({...A0,pokarmy:por(0),hist:hist({t:T-D,pola:{pokarmy:por(0)}})}).teraz,.15*pelne,.001,'głodówka');
A(S.swiezaZmiana({...A0,filtry:[{typ:'kubelek',nazwa:'B'}],hist:hist({t:T-D,pola:{filtry:[{typ:'kubelek',nazwa:'B'}]}})},T).filtr);A.equal(S.swiezaZmiana({...A0,filtry:[{typ:'kubelek',nazwa:'A',zmierzony:360}],hist:hist({t:T-D,pola:{filtry:[{typ:'kubelek',nazwa:'A',zmierzony:360}]}})},T).filtr,null);
A(S.srednica({...A0,dlRyb:6},T+270*D)>13);bl(S.srednica(z1,A0.utw),12,0,'średnica');
// codzienne przeliczenie: azot i przewodność rosną, pH spada, ostrzeżenia zostają
const w=[no3(0,100,{nh4:6,no2:.02,kh:0,ph:5.5,ec:1030})],p=d=>S.plan(M,w,T+d*D),a=p(0),b=p(1),c=p(3);
for(const k of['no3','nh4','no2','ec'])A(a.sz[k]<b.sz[k]&&b.sz[k]<c.sz[k],k);A(b.sz.ph<5.5&&c.sz.ph<b.sz.ph&&p(60).sz.ph>=5);bl(b.nh3,b.nh4A*S.udzialNH3(5.5,28.5),1e-9,'NH3 z pH z testu');
const q=S.plan(M,[no3(0,10,{nh4:1.05,no2:0,ph:7}),{t:T+D/2,typ:'podmiana',l:120}],T+D);A(q.sz.nh4<1&&q.alarm,'podmiana nie wycisza testu');A.equal(S.plan(M,[no3(0,10,{nh4:0,no2:0,ph:7})],T+5*D).sz.nh4,0);
A.equal(S.dni(z1,w,[T-5*D,T+D]).map(x=>x.ile).join(),'9,8');n+=20}
// puste i skrajne dane nie dają NaN
for(const z of [{},{profil:'heckel'},{...M,metoda:'samkran'},{...M,pokarmy:[],ile:0},{...M,mineral:null}]){const p=S.plan(z,[],T);JSON.stringify(p,(k,v)=>{if(typeof v==='number')A(isFinite(v),k+' '+v);return v});S.ostrzezenia(z,[],T);S.prognoza(p,14,{x:.1,n:2.5});S.harmonogram(z,[],T);S.filtracja(z);S.raport(z,[],T);n++}
// kostka i składniki z domu
bl(S.gramy({jak:'kostka',dl:3,szer:2,h:1,szt:2}),12.6,.001,'kostka');
{const D0={profil:'dorosle',metoda:'dom',roEC:10},d=(q,x={})=>S.przepis({...D0,...x,zapasy:q},100),il=(w,t)=>w.skladniki.find(s=>s.co.includes(t))?.ile??0;
let w=d({ro:true,cacl2:true,k2so4:true,mgso4:true,nahco3:true});A(!w.brak&&w.werdykt==='Da się z tego, co masz');bl(il(w,'wapnia'),7.8,.1,'CaCl2');bl(il(w,'magnezu'),4.4,.1,'MgSO4');bl(il(w,'Soda'),6,.1,'soda');bl(w.gh,4,.01,'GH dom');bl(w.kh,2,.01,'KH dom');bl(w.ec,269,3,'EC dom');A(!w.skladniki.some(s=>s.co.includes('potasu')));
const tw={kranGH:16,kranKH:12,kranEC:600};
w=d({ro:true,kran:true,mgso4:true},tw);A(!w.brak&&w.kran>10&&w.kran<35,'kranówka zamiast wapnia '+w.kran);bl(il(w,'RO')+il(w,'Kran'),100,.001,'suma wody');
w=d({ro:true});A.deepEqual(w.zakupy,['nahco3','cacl2']);w=d({ro:true,mgso4:true,nahco3:true});A.deepEqual(w.zakupy,['cacl2']);
w=d({kran:true},tw);A.deepEqual(w.zakupy,['ro']);w=d({kran:true},{kranGH:4,kranKH:2,kranEC:200});A.equal(w.werdykt,'Da się na samej kranówce');
w=d({kran:true,ro:true});A(w.bezTestu&&w.zakupy.length);A(d({}).pusto);A(d(undefined).pusto);
w=d({ro:true,butelka:true,butCa:120,butMg:30,butHCO3:450});A(!w.brak&&il(w,'butelk')>5,'woda butelkowana');
for(const profil of Object.keys(S.PROFILE)){w=d({ro:true,cacl2:true,mgso4:true,nahco3:true},{profil});A(!w.brak,'zestaw domowy '+profil);const p=S.PROFILE[profil];A(w.ec<=p.ec[1]&&w.ec>=p.ec[0]*.9,profil+' EC '+w.ec)}
{const t=Date.now();S.plan({...M,metoda:'dom',zapasy:{butelka:true,butCa:10,butMg:2,butHCO3:30}},[],T);A(Date.now()-t<400,'za wolno')}}
{const P=require('./sponsorzy.js'),fs=require('fs');for(const[k,,u]of P.LISTA)A(fs.existsSync(__dirname+'/logo-'+k+'.webp')&&u.startsWith('https://'));A.equal(P.grzalka(240),'250 W');A.equal(P.grzalka(400),'2 × 200 W');
// filtry sponsorów: pojemność według producenta i obrót 2–4 razy na godzinę, przy regulacji do 6
for(let B=30;B<=3000;B+=10){const V=B*.8;for(const x of P.dobierz(V,B)){A(B/x.szt<=x.do&&B/x.szt>=(x.od??0),x.p[0]+' '+B);A(x.obrot>=2&&x.obrot<=(x.reg?6:4),x.p[0]+' obrót '+x.obrot)}}
A.deepEqual(P.dobierz(240,300).map(x=>x.p[0]),['Aquael Ultra 1400','Aquael Ultramax 1500','Diversa Exus 1200']);A.equal(P.dobierz(1600,2000)[0].szt,2);A.deepEqual(P.dobierz(0,0),[]);A.deepEqual(P.dobierz(20,25),[]);A.equal(P.filtry(S,{}),null);
// minerały: przy kwaśnej wodzie z NH₄ i bez świeżych testów nic nie podnosi pH
{const m=(o,x={})=>{const z={...M,metoda:'sol',mineral:'saltygh',...x},p=S.plan(z,o?[{t:T,typ:'pomiar',...o}]:[],T);return P.mineraly(S,z,p,S.przepis(p.zw,60),60)},alk=l=>l.find(x=>x.p===P.P.aqualkal);
A(alk(m({ph:5.5,nh4:6})).stop);A(alk(m({ph:5.5})).stop);A(alk(m({ph:7,nh4:1})).stop);A(alk(m(null)).stop);const ok=alk(m({ph:7,nh4:0}));A(!ok.stop&&/ 4 ml/.test(ok.po),ok.po);
A(!alk(m({ph:7,nh4:0},{mineral:'saltyghkh'})));A(/6 ml na 60 l/.test(m({ph:7,nh4:0})[0].po));A.equal(m(null,{metoda:'samkran'}),null);n+=14}for(const z of[{},M])A(!/NaN|undefined/.test(JSON.stringify(P.polecane(S,z,[]))));n+=4}
// przywracanie: wraca najstarsza zapamiętana wartość, a historia i dane pierwotne zostają
{const C=require('./cofanie.js'),w=(t,l)=>({aq:'a',typ:'podmiana',t,l}),pierw={t:T-9*D,pierw:true,pola:{ile:9}},z1={t:T-2*D,pola:{ile:5}},a={id:'a',nazwa:'B',ile:5,lok:'x',hist:{pierw,z1}},W=[{id:'w1',...w(T-D,30)},{id:'w3',...w(T,40)}];
const l=[{t:T,aq:'a',co:'dodaj',przed:{wp:{w3:null}}},{t:T-1000,co:'usun',przed:{wp:{w2:w(T-3*D,20)}}},{t:T-2000,co:'popraw',przed:{wp:{w1:w(T-D,25)}}},{t:T-2*D,co:'dane',przed:{zb:{ile:9,'hist.z1':null,'hist.pierw':null,lok:'y'}}},{t:T-3*D,co:'nazwa',przed:{zb:{nazwa:'A'}}},{t:T-4*D,co:'dane',przed:{zb:{ile:7}}}];
let r=C.roznice(a,W,l.slice(0,3));A.deepEqual(r,{zb:{},wp:{w1:w(T-D,25),w2:w(T-3*D,20),w3:null}});
r=C.roznice(a,W,l);A.equal(r.zb.ile,7);A.equal(r.zb.nazwa,'A');A.deepEqual(r.zb['hist.z1'],{...z1,us:true});A(!('hist.pierw'in r.zb)&&!('lok'in r.zb));
const o=C.obecne(a,W,r);A.deepEqual(o.wp,{w1:w(T-D,30),w2:null,w3:w(T,40)});
// cofnięcie przywrócenia oddaje dokładnie poprzedni stan
const b={...a,nazwa:'A',ile:7,hist:{pierw,z1:r.zb['hist.z1']}},Wb=[{id:'w1',...r.wp.w1},{id:'w2',...r.wp.w2}],p=C.roznice(b,Wb,[{t:T,co:'przywroc',przed:o}]);A.deepEqual(p.zb,{nazwa:'B',ile:5,'hist.z1':z1});A.deepEqual(p.wp,o.wp);
A(C.puste(C.roznice(a,W,[{t:T,co:'cofnij',przed:o}])));A.equal(C.swieze(l.map(e=>({...e,t:e.t-27.5*D})),T).length,4);n+=11}
console.log(n,'sprawdzeń OK');

// Numer w stopce musi zgadzać się z najnowszym wpisem w ZMIANY.md
{
// Zepsute dane od innej osoby nie mogą wywrócić obliczeń, a dobre zostają bez zmian.
{
  const S = require('./silnik.js'), teraz = Date.now();
  const dobre = { dl: 120, szer: 50, wys: 50, profil: 'dorosle', ile: 5, pokarmy: [{ typ: 'granulat', jak: 'g', g: 5 }], filtry: [], hist: { p: { t: 1, pierw: true, pola: { ile: 4 } } }, cele: {}, zapasy: {} };
  if (JSON.stringify(S.czyste(dobre)) !== JSON.stringify(dobre)) throw new Error('czyste zmienia dobre dane');
  for (const zle of [{ pokarmy: 'x' }, { pokarmy: [null] }, { filtry: 5 }, { profil: 'zzz' }, { hist: 'x' }, { hist: { a: null } }, { hist: { a: { t: 2, pola: { pokarmy: 'x' } } } }, { cele: 'x' }])
    S.raport(S.czyste({ ...dobre, ...zle }), S.dobreWpisy([{ typ: 'pomiar', t: 'x' }, { typ: 'pomiar', t: teraz, no3: 'x' }]), teraz);
}

  const fs = require('fs'), stopka = fs.readFileSync(__dirname + '/index.html', 'utf8').match(/id="wersja">wersja ([\d.]+)</)?.[1], zmiany = fs.readFileSync(__dirname + '/ZMIANY.md', 'utf8').match(/^## ([\d.]+)/m)?.[1];
  if (!stopka || stopka !== zmiany) { console.error(`Wersja w stopce (${stopka}) i w ZMIANY.md (${zmiany}) różnią się`); process.exit(1); }
  const pliki = [...fs.readFileSync(__dirname + '/index.html', 'utf8').matchAll(/(?:<script src|stylesheet" href)="(?!https:)([^"]+)"/g)].map(m => m[1]);
  if (!pliki.length || pliki.some(p => !/\.(js|css)\?v=/.test(p) || !p.endsWith('?v=' + stopka))) { console.error('Skrypty i style w index.html muszą mieć ?v=' + stopka, pliki); process.exit(1); }
  console.log('wersja ' + stopka);
}

// Każdy tekst ma tłumaczenie w każdym języku, z tymi samymi miejscami na wartości i znacznikami
{
  const J = require('./jezyk.js'), klucze = require('./klucze.js'), znaczniki = s => (s.match(/\{\d+\}|<\/?\w+>/g) || []).sort().join();
  for (const kod of Object.keys(J.LISTA).filter(k => k !== 'pl')) {
    for (const k of Object.keys(J.slownik)) delete J.slownik[k];
    require(`./jezyk-${kod}.js`);
    const zle = klucze.filter(k => !J.slownik[k] || znaczniki(k) !== znaczniki(J.slownik[k]));
    if (zle.length) { console.error(`Język ${kod}, brak albo zły zapis:\n` + zle.join('\n')); process.exit(1); }
    console.log(`język ${kod}: ${klucze.length} tekstów`);
  }
}
