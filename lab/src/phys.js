/* The physics behind the scenes, without any drawing, so that test/physics.mjs can check it against known results. */
export const TAU=2*Math.PI;
/* free Gaussian packet, hbar=m=1, width s at t=0 */
export function packet(x,t,k,s){let a=1+(t/(2*s*s))**2,y=x-k*t,n=(TAU*s*s*a)**-.25,e=Math.exp(-y*y/(4*s*s*a)),th=k*x-k*k*t/2+y*y*t/(8*s**4*a)-.5*Math.atan(t/(2*s*s));return[n*e*Math.cos(th),n*e*Math.sin(th)]}
export const packetWidth=(t,s)=>s*Math.sqrt(1+(t/(2*s*s))**2);
export const fact=n=>{let r=1;for(;n>1;n--)r*=n;return r};
const lag=(n,a,x)=>{let p=1,q=1+a-x;if(!n)return 1;for(let k=1;k<n;k++){let r=((2*k+1+a-x)*q-(k+a)*p)/(k+1);p=q;q=r}return q};
/* hydrogen radial function, r in Bohr radii */
export const Rnl=(n,l,r)=>{let x=2*r/n;return Math.sqrt((2/n)**3*fact(n-l-1)/(2*n*fact(n+l)))*Math.exp(-x/2)*x**l*lag(n-l-1,2*l+1,x)};
export function legendre(l,m,x){let p=1;if(m>0){let s=Math.sqrt(Math.max(0,1-x*x)),f=1;for(let i=1;i<=m;i++){p*=f*s;f+=2}}if(l===m)return p;let q=x*(2*m+1)*p;for(let k=m+2;k<=l;k++){let r=(x*(2*k-1)*q-(k+m-1)*p)/(k-m);p=q;q=r}return q}
/* real spherical harmonic at a point of the unit sphere (z up) */
export function Y(l,m,x,y,z){let a=Math.abs(m),n=Math.sqrt((2*l+1)/(4*Math.PI)*fact(l-a)/fact(l+a)),p=n*legendre(l,a,z);if(!m)return p;let f=Math.atan2(y,x);return Math.SQRT2*p*(m>0?Math.cos(a*f):Math.sin(a*f))}
/* two-dimensional Schrodinger equation, staggered leapfrog, hbar=m=1 */
export class Wave2D{constructor(n,dx){this.n=n;this.dx=dx;let N=n*n;this.a=new Float32Array(N);this.b=new Float32Array(N);this.b0=new Float32Array(N);this.V=new Float32Array(N);this.wall=new Uint8Array(N);this.vmax=0;this.t=0}
 start(x0,y0,s,kx,ky){let{n,dx}=this,c=(n-1)/2,m=0;this.t=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let x=(i-c)*dx,y=(j-c)*dx,o=j*n+i,e=this.wall[o]||!i||!j||i===n-1||j===n-1?0:Math.exp(-((x-x0)**2+(y-y0)**2)/(4*s*s)),f=kx*x+ky*y;this.a[o]=e*Math.cos(f);this.b[o]=e*Math.sin(f);m+=e*e}m=1/Math.sqrt(m*dx*dx);for(let o=0;o<n*n;o++){this.a[o]*=m;this.b[o]*=m}this.dt=.8/(4/(dx*dx)+Math.max(0,this.vmax)/1);this.b0.set(this.b);this.half(this.b0,this.a,.5);this.half(this.b,this.a,-.5)}
 half(u,w,s){let{n,dx,V,wall}=this,k=.5/(dx*dx),d=s*this.dt;for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){let o=j*n+i;if(wall[o])continue;u[o]+=d*(k*(4*w[o]-w[o-1]-w[o+1]-w[o-n]-w[o+n])+V[o]*w[o])}}
 step(m=1){for(let q=0;q<m;q++){this.half(this.a,this.b,1);this.b0.set(this.b);this.half(this.b,this.a,-1);this.t+=this.dt}}
 dens(o){return this.a[o]*this.a[o]+this.b[o]*this.b0[o]}
 norm(f){let{n,dx}=this,s=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!f||f(i,j))s+=this.dens(j*n+i);return s*dx*dx}}
/* tight-binding chain of N atoms: levels in units of the bond strength */
export const chain=(N,t)=>Array.from({length:N},(_,i)=>-2*t*Math.cos((i+1)*Math.PI/(N+1)));
/* hydrogen molecule ion, one 1s orbital per proton (LCAO). R in Bohr radii, energies in hartree including proton repulsion */
export function h2p(R){let S=Math.exp(-R)*(1+R+R*R/3),J=-1/R+Math.exp(-2*R)*(1+1/R),K=-Math.exp(-R)*(1+R),H=-.5;return{S,plus:H+(J+K)/(1+S)+1/R,minus:H+(J-K)/(1-S)+1/R}}
/* spherical Bessel functions up to L */
export function sph(L,x){let j=[],y=[];y[0]=-Math.cos(x)/x;y[1]=-Math.cos(x)/(x*x)-Math.sin(x)/x;for(let l=1;l<L;l++)y[l+1]=(2*l+1)/x*y[l]-y[l-1];let M=L+16+Math.ceil(x),a=0,b=1e-30,o=[];for(let l=M;l>=0;l--){let c=(2*l+3)/x*b-a;if(l<=L)o[l]=c;a=b;b=c;if(Math.abs(b)>1e200){a/=1e200;b/=1e200;for(let i=l;i<=L;i++)o[i]/=1e200}}let j0=Math.sin(x)/x,j1=Math.sin(x)/(x*x)-Math.cos(x)/x,k=Math.abs(j0)>Math.abs(j1)?j0/o[0]:j1/o[1];for(let l=0;l<=L;l++)j[l]=o[l]*k;return{j,y}}
/* phase shifts: hard ball, or a square well/hill of strength V0 (hbar=2m=1: k^2 is the energy) */
export function shifts(k,a,V0,L){let q=sph(L+1,k*a),d=[];for(let l=0;l<=L;l++){let t;if(V0===Infinity)t=q.j[l]/q.y[l];else{let K2=k*k-V0,dl=(f,l,x)=>l?f[l-1]-(l+1)/x*f[l]:-f[1],g;if(K2>0){let K=Math.sqrt(K2),p=sph(L+1,K*a);g=K*dl(p.j,l,K*a)/p.j[l]}else{let K=Math.sqrt(-K2),x=K*a,i=isph(L+1,x);g=K*(l?i[l-1]/i[l]-(l+1)/x:i[1]/i[0])}t=(k*dl(q.j,l,k*a)-g*q.j[l])/(k*dl(q.y,l,k*a)-g*q.y[l])}d[l]=Math.atan(t)}return d}
function isph(L,x){let M=L+20+Math.ceil(x),a=0,b=1e-30,o=[];for(let l=M;l>=0;l--){let c=a+(2*l+3)/x*b;if(l<=L)o[l]=c;a=b;b=c;if(b>1e200){a/=1e200;b/=1e200;for(let i=l;i<=L;i++)o[i]/=1e200}}let k=Math.sinh(x)/x/o[0];return o.map(v=>v*k)}
export const sigma=(k,d)=>4*Math.PI/(k*k)*d.reduce((s,x,l)=>s+(2*l+1)*Math.sin(x)**2,0);
export function famp(k,d,c){let re=0,im=0,p0=1,p1=c;d.forEach((x,l)=>{let P=l===0?1:l===1?c:0;if(l>1){P=((2*l-1)*c*p1-(l-1)*p0)/l;p0=p1;p1=P}let s=Math.sin(x);re+=(2*l+1)*s*Math.cos(x)*P;im+=(2*l+1)*s*s*P});return[re/k,im/k]}
/* light bending: total deflection of a ray with impact parameter b, in units of the Schwarzschild radius */
export function bend(b){let u=0,v=1/b,f=0,h=.002;for(;f<60;f+=h){let a=u=>-u+1.5*u*u,k1=v,l1=a(u),k2=v+h/2*l1,l2=a(u+h/2*k1),k3=v+h/2*l2,l3=a(u+h/2*k2),k4=v+h*l3,l4=a(u+h*k3),un=u+h/6*(k1+2*k2+2*k3+k4);v+=h/6*(l1+2*l2+2*l3+l4);if(un<0)return f+h*u/(u-un)-Math.PI;u=un;if(u>=1)return Infinity}return Infinity}
/* spin: chance to leave a magnet at angle b "up" after leaving one at angle a "up" */
export const spinP=(a,b)=>Math.cos((a-b)/2)**2;
/* singlet pair measured at angles a and b; r1,r2 random numbers. returns +-1 each */
export const pair=(a,b,r1,r2)=>{let A=r1<.5?1:-1,same=Math.sin((a-b)/2)**2;return[A,r2<same?A:-A]};
/* finite square well of half-width a and depth V (hbar=m=1): bound energies measured from the bottom */
export function well(V,a){let z0=a*Math.sqrt(2*V),E=[];for(let n=0;;n++){let lo=n*Math.PI/2,hi=Math.min((n+1)*Math.PI/2,z0);if(lo>=z0)break;let f=z=>n%2?-1/Math.tan(z)-Math.sqrt(z0*z0-z*z)/z:Math.tan(z)-Math.sqrt(z0*z0-z*z)/z,A=lo+1e-9,B=hi-1e-9;for(let i=0;i<80;i++){let m=(A+B)/2;f(m)>0?B=m:A=m}E.push(((A+B)/2/a)**2/2)}return E}
/* chance to pass a barrier of height V and width L with energy E (hbar=m=1) */
export const pass=(E,V,L)=>{if(Math.abs(E-V)<1e-9)return 1/(1+E*L*L/2);if(E<V){let k=Math.sqrt(2*(V-E));return 1/(1+V*V*Math.sinh(k*L)**2/(4*E*(V-E)))}let k=Math.sqrt(2*(E-V));return 1/(1+V*V*Math.sin(k*L)**2/(4*E*(E-V)))};
/* Rabi: chance to be in the upper state */
export const rabi=(W,D,t)=>W*W/(W*W+D*D)*Math.sin(Math.sqrt(W*W+D*D)*t/2)**2;
/* qubit registers for the circuit builder: amplitudes as [re,im] pairs, qubit 0 is the leftmost */
const r2=Math.SQRT1_2;export const GATES={H:[[r2,0],[r2,0],[r2,0],[-r2,0]],X:[[0,0],[1,0],[1,0],[0,0]],Y:[[0,0],[0,-1],[0,1],[0,0]],Z:[[1,0],[0,0],[0,0],[-1,0]],S:[[1,0],[0,0],[0,0],[0,1]],T:[[1,0],[0,0],[0,0],[r2,r2]]};
const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],plus=(a,b)=>[a[0]+b[0],a[1]+b[1]];
export function gate(psi,n,g,q,ctrl=[]){let G=GATES[g],m=1<<(n-1-q),o=psi.map(x=>x.slice());for(let i=0;i<psi.length;i++){if(i&m)continue;if(ctrl.some(c=>!(i>>(n-1-c)&1)))continue;let a=psi[i],b=psi[i|m];o[i]=plus(mul(G[0],a),mul(G[1],b));o[i|m]=plus(mul(G[2],a),mul(G[3],b))}return o}
export const ket0=n=>Array.from({length:1<<n},(_,i)=>[i?0:1,0]);
export const probs=p=>p.map(a=>a[0]*a[0]+a[1]*a[1]);
/* ---- 2.1 ---- */
/* glow of a body of temperature T: Planck, per wavelength (nm), and the old theory; units: W/m²/nm of a black surface */
export const planck=(l,T)=>{let x=1.438776877e7/(l*T);return x>600?0:3.741771852e20/l**5/Math.expm1(x)},rayleigh=(l,T)=>3.741771852e20/l**5/(1.438776877e7/(l*T));
/* colour of that glow: analytic eye curves of Wyman, Sloan and Shirley (2013), then sRGB */
const lobe=(x,m,a,b)=>{let t=(x-m)*(x<m?a:b);return Math.exp(-.5*t*t)};
export const eye=l=>[1.056*lobe(l,599.8,.0264,.0323)+.362*lobe(l,442,.0624,.0374)-.065*lobe(l,501.1,.049,.0382),.821*lobe(l,568.8,.0213,.0247)+.286*lobe(l,530.9,.0613,.0322),1.217*lobe(l,437,.0845,.0278)+.681*lobe(l,459,.0385,.0725)];
const rgb=([X,Y,Z])=>{let r=[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z].map(v=>Math.max(0,v)),m=Math.max(...r)||1;return r.map(v=>Math.min(1,(v/m)**(1/2.2)))};
export const glowRGB=T=>{let s=[0,0,0];for(let l=380;l<=780;l+=5){let e=eye(l),p=planck(l,T);for(let i=0;i<3;i++)s[i]+=e[i]*p}return rgb(s)},lightRGB=l=>{if(l<380)return[.45,.35,.75];if(l>740)return[.45,.12,.12];return rgb(eye(Math.min(670,Math.max(415,l))))};
/* binding energy of a nucleus in MeV: measured for the lightest, liquid drop for the rest */
const LIGHT={'1,1':2.2246,'1,2':8.4818,'2,1':7.718,'2,2':28.2957,'3,3':31.9940,'3,4':39.2451,'4,5':58.1649,'5,5':64.7507,'5,6':76.2048,'6,6':92.1618,'6,7':97.1081,'7,7':104.6587,'8,8':127.6193};
export const bind=(Z,N)=>{let A=Z+N;if(A<2||!Z||!N)return 0;let q=LIGHT[Z+','+N];if(q)return q;let d=Z%2===0&&N%2===0?1:Z%2&&N%2?-1:0;return Math.max(0,15.75*A-17.8*A**(2/3)-.711*Z*(Z-1)/A**(1/3)-23.7*(N-Z)**2/A+d*11.18/Math.sqrt(A))},bestZ=A=>{let b=1,m=-1e9;for(let Z=1;Z<A;Z++){let v=bind(Z,A-Z)-.782*Z;if(v>m){m=v;b=Z}}return b};
/* fall around a mass, GM = 1: one step of the leapfrog */
export const kepler=(s,dt)=>{let g=()=>{let r=Math.hypot(s.x,s.y);return-1/r**3},k=g();s.vx+=k*s.x*dt/2;s.vy+=k*s.y*dt/2;s.x+=s.vx*dt;s.y+=s.vy*dt;k=g();s.vx+=k*s.x*dt/2;s.vy+=k*s.y*dt/2;return s};
/* speed of stars at r (kpc) in km/s: [all, stars and gas alone, dark halo of strength h alone]; the same numbers as the flat chart of the lesson */
export const starSpeed=(r,h)=>{let v=230*Math.sqrt((1-Math.exp(-r/3)*(1+r/3))*5.2/r),q=205*Math.sqrt(Math.max(0,h*(1-5/r*Math.atan(r/5))));return[Math.hypot(v,q),v,q]};
/* electron energies in the decay of the neutron: shape without the small pull of the proton */
export const betaShape=T=>T<=0||T>=.7823?0:Math.sqrt(T*T+2*T*.511)*(T+.511)*(.7823-T)**2;
/* a star of M suns while it burns hydrogen: the rough power laws of the lesson */
export const star=M=>{let L=M**3.5,T=Math.max(2600,Math.min(40000,5772*M**.55));return{L,T,R:Math.sqrt(L)*(5772/T)**2,t:1e10*M**-2.5,end:M<.5?0:M<8?1:M<20?2:3}};
/* pull between quarks: V in GeV, r in fm */
export const strong=r=>({V:-.4*.1973/r+.9*r,F:.4*.1973/r**2+.9});
