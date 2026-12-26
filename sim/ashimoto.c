/* IDEA-084 足もと将棋：5×5と8×8の釣り合いと、毎日の盤の作り方を確かめる
 * ビルド：gcc -O3 ashimoto.c -o ashimoto
 * 対戦：./ashimoto play 盤の大きさ 先手の読み 後手の読み 対局数 検査の深さ 王の重み [種]
 *         検査の深さ：この手数以内にどちらかが必ず勝てる盤を捨てる（0=捨てない）
 *         王の重み：CPU が王の進み具合を形勢に入れる強さ（駒1個=100）
 * 検査：./ashimoto screen 盤の大きさ 盤の数 検査の深さ 王の重み 1枚あたりの対局数 読み [種]
 * 盤と、そこから指せる手順の数（検算用）：./ashimoto show 盤の大きさ 検査の深さ [種]
 * 盤のデータ作り：./ashimoto gen 盤の大きさ 欲しい枚数 検査の深さ 王の重み 1枚あたりの対局数 読み [種]
 *   合格した盤（必勝なし・先手の勝率40〜60%）を1行に1枚、JSON で出す（絵 0=直進1 1=斜め1 2=直進2 3=桂馬、マス番号順）
 * 盤の大きさは 5・7・8（2026-12-26 オーナー：8×8 をやめて 7×7 に）。盤は中心で180度回すと同じ。4種類の絵は同じ数（5×5・7×7 は真ん中の1マスだけ余る） */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
static uint64_t S=88172645463325252ULL;static inline int rn(int n){S^=S<<13;S^=S>>7;S^=S<<17;return (int)((S>>20)%n);}
static int n,NN,KE,sq[64],mt[4][64][8],mc[4][64];static uint64_t Z[2][2][64],ZS;
typedef struct{int8_t o[64];int k[2],c[2],s,w;}G;typedef struct{int8_t f,t;}M;
static void init(int N){n=N;NN=n*n;int D[4][8][2]={{{1,0},{-1,0},{0,1},{0,-1}},{{1,1},{1,-1},{-1,1},{-1,-1}},{{2,0},{-2,0},{0,2},{0,-2}},{{2,1},{2,-1},{-2,1},{-2,-1},{1,2},{1,-2},{-1,2},{-1,-2}}};
 for(int y=0;y<4;y++)for(int f=0;f<NN;f++)for(int i=0;i<(y==3?8:4);i++){int r=f/n+D[y][i][0],c=f%n+D[y][i][1];if(r>=0&&c>=0&&r<n&&c<n)mt[y][f][mc[y][f]++]=r*n+c;}
 for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int i=0;i<64;i++){rn(2);Z[a][b][i]=S*0x9E3779B97F4A7C15ULL;}rn(2);ZS=S*0x9E3779B97F4A7C15ULL;}
static void board(){int h=NN/2,t[32];for(int i=0;i<h;i++)t[i]=i%4;for(int i=h-1;i>0;i--){int j=rn(i+1),x=t[i];t[i]=t[j];t[j]=x;}for(int i=0;i<h;i++)sq[i]=sq[NN-1-i]=t[i];if(NN&1)sq[h]=rn(4);}
static int P7[8]={3,1,2,4,5,7,13},m7=7; /* 7×7：王 d1、駒 b1 c1 e1 f1 a2 g2（環境変数 L7 で変えられる："3,1,2,4,5,7,13" 最初が王） */
static void start(G*g){static int P5[]={2,1,3,5,9},P8[]={4,1,2,3,5,6,8,15};int*P=n==5?P5:n==7?P7:P8,m=n==5?5:n==7?m7:8;memset(g,0,sizeof*g);for(int i=0;i<m;i++){g->o[P[i]]=1;g->o[NN-1-P[i]]=2;}g->k[0]=P[0];g->k[1]=NN-1-P[0];g->c[0]=g->c[1]=m;}
static inline int gen(G*g,M*m,int cap){int k=0,me=g->s+1;for(int f=0;f<NN;f++)if(g->o[f]==me){int y=sq[f];for(int i=0;i<mc[y][f];i++){int t=mt[y][f][i];if(g->o[t]!=me&&(g->o[t]!=0)==cap)m[k++]=(M){f,t};}}return k;}
static inline int prog(int s,int p){return s?n-1-p/n:p/n;}
static inline void mk(G*g,M m){int s=g->s,e=g->o[m.t];g->o[m.t]=s+1;g->o[m.f]=0;if(e)g->c[!s]--;if(g->k[s]==m.f)g->k[s]=m.t;if(e&&m.t==g->k[!s])g->w=s+1;else if(prog(!s,g->k[!s])==n-1)g->w=2-s;g->s=!s;}
static inline int ev(G*g){int s=g->s;return 100*(g->c[s]-g->c[!s])+KE*(prog(s,g->k[s])-prog(!s,g->k[!s]));}
static uint64_t hs(G*g){uint64_t h=g->s?ZS:0;for(int i=0;i<NN;i++)if(g->o[i])h^=Z[g->o[i]-1][i==g->k[g->o[i]-1]][i];return h;}
typedef struct{uint64_t h;int16_t v;int8_t d,fl;M m;}E;static E*tt;
#define TM ((1u<<21)-1)
#define W 9000
static long long nd;static uint64_t salt;
static int ab(G*g,int d,int a,int b,int p){nd++;if(g->w)return g->w==g->s+1?W-p:-(W-p);if(d<=0)return ev(g);
 uint64_t h=hs(g)^salt;E*e=&tt[h&TM];M hm={-1,-1};if(e->h==h){hm=e->m;if(e->d==d&&abs(e->v)<W-300&&(e->fl==0||(e->fl==1&&e->v>=b)||(e->fl==2&&e->v<=a)))return e->v;}
 M m[256];int k=gen(g,m,1);k+=gen(g,m+k,0);if(!k)return -(W-p);for(int i=1;i<k;i++)if(m[i].f==hm.f&&m[i].t==hm.t){for(int j=i;j>0;j--)m[j]=m[j-1];m[0]=hm;break;}
 int a0=a,bs=-20000;M bm=m[0];for(int i=0;i<k;i++){G c=*g;mk(&c,m[i]);int v=-ab(&c,d-1,-b,-a,p+1);if(v>bs)bs=v,bm=m[i];if(v>a)a=v;if(a>=b)break;}*e=(E){h,bs,d,bs<=a0?2:bs>=b?1:0,bm};return bs;}
static M pick(G*g,int D){M m[256];int k=gen(g,m,1);k+=gen(g,m+k,0);for(int j=k-1;j>0;j--){int x=rn(j+1);M t=m[j];m[j]=m[x];m[x]=t;}if(!D)return m[0];int bs=-20000;M b=m[0];for(int j=0;j<k;j++){G h=*g;mk(&h,m[j]);int x=-ab(&h,D-1,-20000,-bs,1);if(x>bs)bs=x,b=m[j];}return b;}
/* 0=必勝なし 1=先手 2=後手 */
static int forced(int D){int K=KE;KE=0;int r=0;for(int d=1;d<=D&&!r;d++){G g;start(&g);int x=ab(&g,d,-20000,20000,0);r=x>W-300?1:x<-W+300?2:0;}KE=K;return r;}
static void fresh(int D){do{board();salt=((uint64_t)rn(1<<30)<<32)|rn(1<<30);}while(D&&forced(D));}
static int game(int a,int b,int*len,int*cap,int*why){G g;start(&g);static uint64_t H[400];int p=0,L=n==5?200:300,m0=g.c[0]*2;while(p<L){M m[256];if(gen(&g,m,1)+gen(&g,m,0)==0){*why=2;g.w=2-g.s;break;}int e=g.s;mk(&g,pick(&g,g.s?b:a));p++;if(g.w){*why=g.w==e+1?0:1;break;}H[p]=hs(&g);int q=0;for(int i=1;i<=p;i++)q+=H[i]==H[p];if(q>=3)break;}*len=p;*cap=m0-g.c[0]-g.c[1];return g.w;}
static long long pf(G*g,int d){if(g->w||!d)return 1;M m[256];int k=gen(g,m,1);k+=gen(g,m+k,0);long long r=0;for(int i=0;i<k;i++){G h=*g;mk(&h,m[i]);r+=pf(&h,d-1);}return r;}
static int cmp(const void*a,const void*b){return*(int*)a-*(int*)b;}
int main(int c,char**v){tt=calloc(TM+1,sizeof(E));int N=atoi(v[2]);if(getenv("L7")){char*q=getenv("L7");m7=0;while(*q){P7[m7++]=atoi(q);while(*q&&*q!=',')q++;if(*q)q++;}}
 if(v[1][0]=='p'){int a=atoi(v[3]),b=atoi(v[4]),K=atoi(v[5]),D=atoi(v[6]);KE=atoi(v[7]);if(c>8)S^=atoll(v[8])*0x9E3779B97F4A7C15ULL;init(N);int w[3]={0},y[3]={0},sh=0;double L=0,C=0;static int Q[100000];for(int i=0;i<K;i++){fresh(D);int l,q,z=0,r=game(a,b,&l,&q,&z);w[r]++;if(r)y[z]++;L+=l;C+=q;sh+=l<10;Q[i]=l;}qsort(Q,K,4,cmp);
  printf("%d×%d 読み%d-%d 検査%d 重み%d %d局: 先手%.1f%% 後手%.1f%% 引分%.1f%% 手数 平均%.1f 中央%d 9割%d 10手未満%.1f%% 取り%.1f 王取り%.0f%% 奥%.0f%% 手なし%d\n",N,N,a,b,D,KE,K,100.*w[1]/K,100.*w[2]/K,100.*w[0]/K,L/K,Q[K/2],Q[K*9/10],100.*sh/K,C/K,100.*y[0]/K,100.*y[1]/K,y[2]);}
 else if(v[1][0]=='s'&&v[1][1]=='c'){int B=atoi(v[3]),D=atoi(v[4]);KE=atoi(v[5]);int K=atoi(v[6]),d=atoi(v[7]);if(c>8)S^=atoll(v[8])*0x9E3779B97F4A7C15ULL;init(N);int f[3]={0},bk[5]={0},ok=0;for(int i=0;i<B;i++){fresh(0);int r=forced(D);f[r]++;if(r||!K)continue;double s=0;for(int j=0;j<K;j++){int l,q,z,x=game(d,d,&l,&q,&z);s+=x==1?1:x?0:.5;}s/=K;int k=(int)(s*5);if(k>4)k=4;bk[k]++;ok+=s>=.4&&s<=.6;}
  printf("%d×%d %d枚 %d手以内の必勝: 先手%d 後手%d なし%d | 先手の勝率 0-20:%d 20-40:%d 40-60:%d 60-80:%d 80-100:%d | 40〜60%%の盤 %d\n",N,N,B,D,f[1],f[2],f[0],bk[0],bk[1],bk[2],bk[3],bk[4],ok);}
 else if(v[1][0]=='g'){int B=atoi(v[3]),D=atoi(v[4]);KE=atoi(v[5]);int K=atoi(v[6]),d=atoi(v[7]);if(c>8)S^=atoll(v[8])*0x9E3779B97F4A7C15ULL;init(N);int got=0,tried=0;while(got<B){fresh(0);tried++;if(forced(D))continue;double s=0;for(int j=0;j<K;j++){int l,q,z,x=game(d,d,&l,&q,&z);s+=x==1?1:x?0:.5;}s/=K;if(s<.4||s>.6)continue;got++;printf("{\"n\":%d,\"tiles\":[",N);for(int i=0;i<NN;i++)printf("%d%s",sq[i],i<NN-1?",":"");printf("],\"senteRate\":%.3f,\"games\":%d}\n",s,K);fflush(stdout);}fprintf(stderr,"%d枚中 %d枚合格\n",tried,got);}
 else{int D=atoi(v[3]);if(c>4)S^=atoll(v[4])*0x9E3779B97F4A7C15ULL;init(N);fresh(D);const char*q[]={"十","×","＋","桂"};for(int r=n-1;r>=0;r--){for(int k=0;k<n;k++)printf("%s ",q[sq[r*n+k]]);puts("");}G g;start(&g);printf("手順の数 1〜4手:");for(int d=1;d<5;d++)printf(" %lld",pf(&g,d));puts("");}
}
