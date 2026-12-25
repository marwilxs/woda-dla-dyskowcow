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
// puste i skrajne dane nie dają NaN
for(const z of [{},{profil:'heckel'},{...M,metoda:'samkran'},{...M,pokarmy:[],ile:0},{...M,mineral:null}]){const p=S.plan(z,[],T);JSON.stringify(p,(k,v)=>{if(typeof v==='number')A(isFinite(v),k+' '+v);return v});S.ostrzezenia(z,[],T);S.prognoza(p,14,{x:.1,n:2.5});S.harmonogram(z,[],T);S.filtracja(z);n++}
console.log(n,'sprawdzeń OK');

// Numer w stopce musi zgadzać się z najnowszym wpisem w ZMIANY.md
{
  const fs = require('fs'), stopka = fs.readFileSync(__dirname + '/index.html', 'utf8').match(/id="wersja">wersja ([\d.]+)</)?.[1], zmiany = fs.readFileSync(__dirname + '/ZMIANY.md', 'utf8').match(/^## ([\d.]+)/m)?.[1];
  if (!stopka || stopka !== zmiany) { console.error(`Wersja w stopce (${stopka}) i w ZMIANY.md (${zmiany}) różnią się`); process.exit(1); }
  console.log('wersja ' + stopka);
}
