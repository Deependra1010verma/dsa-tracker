// Author-run C++17 checks only. No input, network, or learner code.
// Each line of output is compared with a protected case in immutable triple order.
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <deque>
#include <functional>
#include <iostream>
#include <map>
#include <numeric>
#include <set>
#include <string>
#include <vector>
using namespace std;
using V=vector<int>;
using Edge=array<int,3>;
int answers=0;
void emit(int x){ cout<<x<<'\n'; ++answers; }
int pop(int x){return __builtin_popcount(unsigned(x));}
template<class F>int pairs(const V& v,F accept){
 int sum=0;
 for(int i=0;i<int(v.size());++i)for(int j=0;j<i;++j)sum+=accept(v[i],v[j]);
 return sum;
}
int matching(V a,V b){
 if(a.empty())return 0;
 int x=a.back();a.pop_back();
 int best=matching(a,b);
 for(int i=0;i<int(b.size());i++)if(abs(b[i]-x)<=1){
   V c=b;c.erase(c.begin()+i);best=max(best,1+matching(a,c));
 }
 return best;
}
int regions(vector<string> g){
 int n=int(g.size()),m=int(g.front().size()),count=0;
 function<void(int,int)> visit=[&](int i,int j){
  if(i<0||j<0||i>=n||j>=m||g[i][j]!='1')return;
  g[i][j]='0';visit(i+1,j);visit(i-1,j);visit(i,j+1);visit(i,j-1);
 };
 for(int i=0;i<n;i++)for(int j=0;j<m;j++)if(g[i][j]=='1'){count++;visit(i,j);}
 return count;
}
vector<V> paths(int n,vector<Edge> edges,bool undirected,bool bottleneck=false){
 vector<V> d(n,V(n,999));for(int i=0;i<n;i++)d[i][i]=0;
 for(auto [u,v,w]:edges){d[u][v]=w;if(undirected)d[v][u]=w;}
 for(int k=0;k<n;k++)for(int i=0;i<n;i++)for(int j=0;j<n;j++)
  d[i][j]=min(d[i][j],bottleneck?max(d[i][k],d[k][j]):d[i][k]+d[k][j]);
 return d;
}
// Enumerate legal serial prefixes rather than implementing indegree elimination.
int orders(int n,vector<pair<int,int>> edges,int& longest,int done=0){
 longest=max(longest,pop(done));if(pop(done)==n)return 1;
 int ways=0;
 for(int i=0;i<n;i++)if(!(done>>i&1)){
  bool ready=true;
  for(auto [u,v]:edges)if(v==i&&!(done>>u&1))ready=false;
  if(ready)ways+=orders(n,edges,longest,done|(1<<i));
 }
 return ways;
}
int sales(const V& prices,int day,bool hold,bool blocked){
 if(day==int(prices.size()))return hold?-999:0;
 int best=sales(prices,day+1,hold,false);
 if(hold)best=max(best,prices[day]+sales(prices,day+1,false,true));
 else if(!blocked)best=max(best,sales(prices,day+1,true,false)-prices[day]);
 return best;
}
// Cross-check each new multiple-answer exercise with two permitted strategies.
void alternatives(){
 V packages{1,9,5,5,5,9};
 map<int,int> counts;
 int total=0;
 for(int x:packages){total+=counts[10-x];counts[x]++;}
 int byRun=0;
 for(auto [v,n]:counts)if(v<=5)
   byRun+=v==5?n*(n-1)/2:n*counts[10-v];
 assert(byRun==total && total==pairs(packages,[](int a,int b){return a+b==10;}));
 auto coverage=[](vector<pair<int,int>> spans){
   map<int,int> change;
   int end=-1,width=0;
   V machines;
   sort(spans.begin(),spans.end());
   for(auto [a,b]:spans){
     width+=max(0,b-max(end,a));end=max(end,b);
     auto next=min_element(machines.begin(),machines.end());
     if(next==machines.end()||*next>a)machines.push_back(b);
     else *next=b;
     ++change[a];--change[b];
   }
   int prev=0,live=0,peak=0,covered=0;
   for(auto [t,delta]:change){
     if(live)covered+=t-prev;
     live+=delta;prev=t;peak=max(live,peak);
   }
   assert(width==covered && peak==int(machines.size()));
 };
 coverage({{1,4},{2,6},{6,8},{10,12}});
 coverage({{0,2},{1,4},{2,5},{4,6},{4,7}});
 for(int mask=0;mask<243;mask++){
   V a;int z=mask;
   for(int i=0;i<5;i++){a.push_back(z%3);z/=3;}
   auto limited=[&](int k){
     if(k<0)return 0;
     int l=0,sum=0,ans=0;
     for(int r=0;r<5;r++){
       sum+=a[r];while(sum>k)sum-=a[l++];
       ans+=r-l+1;
     }
     return ans;
   };
   for(int k=0;k<=10;k++){
     int sum=0,ans=0;map<int,int> f{{0,1}};
     for(int x:a){sum+=x;ans+=f[sum-k];f[sum]++;}
     assert(ans==limited(k)-limited(k-1));
   }
 }
 const vector<V> tree{{1,2},{0,3},{0,5},{1,4},{3},{2}};
 int diameter=0;
 function<int(int,int)> height=[&](int u,int from){
   int arm=0;
   for(int v:tree[u])if(v!=from){
     int h=height(v,u)+1;diameter=max(diameter,h+arm);arm=max(arm,h);
   }
   return arm;
 };
 height(0,-1);
 auto far=[&](int start){
   deque<int> q{start};V d(6,-1);d[start]=0;int u=start;
   while(!q.empty()){
     u=q.front();q.pop_front();
     for(int v:tree[u])if(d[v]<0){d[v]=d[u]+1;q.push_back(v);}
   }
   return pair<int,int>{u,d[u]};
 };
 assert(diameter==far(far(0).first).second);
 V p(12);iota(p.begin(),p.end(),0);
 function<int(int)> root=[&](int x){return x==p[x]?x:root(p[x]);};
 vector<string> field{"1100","0101","1011"};
 int land=0;
 for(int i=0;i<12;i++)if(field[i/4][i%4]=='1'){
   land++;
   for(int j:{i-4,i-1})if(j>=0&&(j==i-4||i%4)&&field[j/4][j%4]=='1'&&root(i)!=root(j)){
     p[root(i)]=root(j);land--;
   }
 }
 assert(land==regions(field));
 iota(p.begin(),p.end(),0);
 vector<Edge> edges{{0,1,4},{1,3,4},{0,2,1},{2,3,6},{1,2,3}};
 sort(edges.begin(),edges.end(),[](Edge a,Edge b){return a[2]<b[2];});
 int threshold=0;
 for(auto [a,b,c]:edges){
   p[root(a)]=root(b);
   if(root(0)==root(3)){threshold=c;break;}
 }
 assert(threshold==paths(4,edges,true,true)[0][3]);
 V dp(201);
 for(int n=1;n<=200;n++){
   dp[n]=dp[n-1]+2;
   if(n>=3)dp[n]=min(dp[n],dp[n-3]+4);
   assert(dp[n]==4*(n/3)+2*(n%3));
 }
}
int main(){
 alternatives();
 // Equal records, complementary weights, multiset equivalence by direct comparisons.
 emit(pairs({4,2,4,4,2,7},equal_to<int>()));
 emit(pairs({1,9,5,5,5,9},[](int a,int b){return a+b==10;}));
 vector<string> ports{"112","121","122","212","221","111"};
 int groups=0;
 for(int i=0;i<6;i++){int first=6,num=0;
  for(int j=0;j<6;j++)if(is_permutation(ports[i].begin(),ports[i].end(),ports[j].begin())){first=min(first,j);num++;}
  groups+=(first==i&&num>1);
 }
 emit(groups);
 emit(pairs({1,2,4,5,7},[](int a,int b){return a+b<=7;}));
 emit(matching({1,4,5,10},{2,3,6,9}));
 set<int> mags;for(int x:{-8,-3,-3,1,3,8,9})mags.insert(abs(x));emit(int(mags.size()));
 // Vector reconstruction and visited identities independently check pointer operations.
 V chain{8,2,4,6,1,9};reverse(chain.begin()+1,chain.begin()+5);emit(*(find(chain.begin(),chain.end(),1)+1));
 V next{0,2,3,4,5,6,4};set<int> seen;int node=1;while(seen.insert(node).second)node=next[node];emit(node);
 V circle{7,3,9,2,5};emit(circle[(circle.size()-1)/2]);
 V prices{8,4,4,6,9};int sum=0;
 for(int i=0;i<5;i++)for(int j=i+1;j<5;j++)if(prices[j]>prices[i]){sum+=j-i;break;}
 emit(sum);
 V bars{2,1,4,5,1,3};int best=0;
 for(int l=0;l<6;l++)for(int r=l;r<6;r++)best=max(best,(r-l+1) * *min_element(bars.begin()+l,bars.begin()+r+1));
 emit(best);
 V cpu(10,1);fill(cpu.begin()+2,cpu.begin()+7,2);cpu[4]=3;emit(count(cpu.begin(),cpu.end(),1));
 V times{1,3,4,8,9,10};sum=0;
 for(int t:times)for(int u:times)sum+=u<=t&&t-u<=4;
 emit(sum);
 V load{4,2,2,5,1,3};sum=0;
 for(int i=0;i<4;i++)sum+=*max_element(load.begin()+i,load.begin()+i+3);
 emit(sum);
 V jobs{2,1,3};sum=0;for(int i=0;jobs[0];i=(i+1)%3)if(jobs[i]){jobs[i]--;sum++;}
 emit(sum);
 V values{6,2,9,6,1,8};sort(values.rbegin(),values.rend());emit(values[2]);
 values={1,10,2,2,7,3,9};sort(values.begin(),values.end());emit(values[4]);
 V stream;sum=0;for(int x:{7,1,4,8,2}){stream.push_back(x);sort(stream.begin(),stream.end());sum+=stream[(stream.size()-1)/2];}
 emit(sum);
 string perm="ABCD";int ways=0;
 do{ways+=perm.find("AB")==string::npos&&perm.find("BA")==string::npos;}while(next_permutation(perm.begin(),perm.end()));emit(ways);
 V coins{2,2,3,5,7};set<V> combos;
 for(int mask=0;mask<32;mask++){V part;for(int j=0;j<5;j++)if(mask>>j&1)part.push_back(coins[j]);
 if(accumulate(part.begin(),part.end(),0)==7)combos.insert(part);}
 emit(int(combos.size()));
 string grid="ABBA";ways=0;auto adjacent=[](int i,int j){return (i^j)==1||(i^j)==2;};
 for(int a=0;a<4;a++)for(int b=0;b<4;b++)for(int c=0;c<4;c++)
  ways+=a!=c&&adjacent(a,b)&&adjacent(b,c)&&string{grid[a],grid[b],grid[c]}=="ABA";
 emit(ways);
 // Discretize the supplied integer endpoints. Exhaust every possible set of hitting points.
 auto occupancy=[](vector<pair<int,int>> spans){V slots(12);for(auto [a,b]:spans)for(int i=a;i<b;i++)slots[i]++;return slots;};
 auto slots=occupancy({{1,4},{2,6},{6,8},{10,12}});emit(count_if(slots.begin(),slots.end(),[](int x){return x>0;}));
 best=10;for(int mask=0;mask<1024;mask++){bool hit=true;for(auto [a,b]:vector<pair<int,int>>{{1,4},{2,3},{3,6},{7,9}}){
  bool ok=false;for(int x=a;x<=b;x++)ok|=(mask>>x&1);hit&=ok;
 }if(hit)best=min(best,pop(mask));}
 emit(best);
 slots=occupancy({{0,2},{1,4},{2,5},{4,6},{4,7}});emit(*max_element(slots.begin(),slots.end()));
 sum=0;for(string s:{"an","ant","and","art","as","bee"})sum+=s.substr(0,2)=="an";emit(sum);
 sum=0;for(string s:{"cat","cot","coat","cut","car"})sum+=s.size()==3&&s.front()=='c'&&s.back()=='t';emit(sum);
 best=0;for(int x:{1,4,9,10})best=max(best,x^6);emit(best);
 V counts(32);for(int x:{1,3,1,4,3,2,4,0})counts[x]++;
 sum=0;for(int i=0;i<5;i++)sum+=(counts[i]%2)<<i;emit(sum);
 map<int,int> freq;for(int x:{5,1,5,7,2,1})freq[x]++;
 sum=0;for(auto [x,n]:freq)if(n==1)sum+=x;emit(sum);
 int common=31;for(int i=26;i<=31;i++)common&=i;emit(common);
 // Enumerate all spans.
 string radio="ABACCBB",log="BCADBAC";V energy{1,0,2,1,0};
 best=0;int shortest=20;sum=0;
 for(int i=0;i<7;i++)for(int j=i+1;j<=7;j++){
  if(set<char>(radio.begin()+i,radio.begin()+j).size()<=2)best=max(best,j-i);
  if(count(log.begin()+i,log.begin()+j,'A')>=2&&count(log.begin()+i,log.begin()+j,'B'))shortest=min(shortest,j-i);
  if(j<=5)sum+=accumulate(energy.begin()+i,energy.begin()+j,0)==2;
 }
 emit(best);emit(shortest);emit(sum);
 V work{3,1,4,2,2};best=99;
 for(int mask=0;mask<16;mask++)if(pop(mask)<=2){
  int run=0,peak=0;for(int i=0;i<5;i++){run+=work[i];peak=max(peak,run);if(mask>>i&1)run=0;}best=min(best,peak);
 }
 emit(best);
 V sites{1,2,8,12,17};best=0;
 for(int i:sites)for(int j:sites)for(int k:sites)best=max(best,min(j-i,k-j));
 emit(best);
 sum=0;for(int x:{1,2,2,2,5,9})sum+=x>=2&&x<=5;emit(sum);
 auto dist=paths(6,{{0,1,1},{0,2,1},{1,3,1},{3,4,1},{2,5,1}},true);
 best=0;for(auto row:dist)best=max(best,*max_element(row.begin(),row.end()));emit(best);
 best=0;for(V seq:vector<V>{{2,6,12,10,15},{2,6,12},{2},{12},{15}})if(is_sorted(seq.begin(),seq.end()))best=max(best,int(seq.size()));emit(best);
 values={8,3,1,6,4,7,10,14};sort(values.begin(),values.end());emit(values[3]);
 V riders{2,3,4,6,7,8};best=6;
 do{int trips=0;for(int i=0;i<6;){int w=riders[i++];if(i<6&&w+riders[i]<=10)i++;trips++;}best=min(best,trips);}while(next_permutation(riders.begin(),riders.end()));emit(best);
 V ids{0,1,2,3},dur{3,2,2,1},limit{3,4,4,5};best=0;
 do{int time=0,done=0;for(int i:ids){time+=dur[i];if(time>limit[i])break;done++;}best=max(best,done);}while(next_permutation(ids.begin(),ids.end()));emit(best);
 V fuel{-2,1,-1,3,-1};best=-1;
 for(int i=0;i<5;i++){int tank=0;for(int j=0;j<5;j++){tank+=fuel[(i+j)%5];if(tank<0)break;}if(tank>=0){best=i;break;}}
 emit(best);
 emit(regions({"1100","0101","1011"}));
 dist=paths(9,{{0,1,1},{1,2,1},{2,3,1},{4,5,1},{5,6,1},{6,7,1},{7,8,1}},true);
 best=0;for(int v=0;v<9;v++)best=max(best,min(dist[0][v],dist[6][v]));emit(best);
 dist=paths(7,{{0,2,1},{1,2,1},{2,3,1},{4,1,1},{3,5,1},{6,5,1}},false);
 sum=0;for(auto row:dist)sum+=row[3]<999;emit(sum);
 int longest=0;orders(6,{{0,1},{1,2},{2,1},{2,3},{4,5}},longest);emit(longest);
 V durations{4,2,3,5,1};best=0;
 for(auto path:vector<V>{{0,2,4},{1,2,4},{1,3,4}}){sum=0;for(int i:path)sum+=durations[i];best=max(best,sum);}
 emit(best);
 emit(orders(4,{{0,1},{0,2},{1,3},{2,3}},longest)==1);
 dist=paths(7,{{0,1,1},{2,3,1},{1,3,1},{0,2,1},{5,6,1}},true);
 sum=0;for(int i=0;i<7;i++)sum+=count(dist[i].begin(),dist[i].begin()+i,999)==i;emit(sum);
 vector<string> land{"000","000"};sum=0;
 for(int i:{0,2,4,1,1}){land[i/3][i%3]='1';sum+=regions(land);}
 emit(sum);
 sum=0;for(auto [a,b,t]:vector<Edge>{{0,2,5},{0,3,6},{0,1,2},{1,3,8}}){
 vector<Edge> eligible;for(auto e:vector<Edge>{{0,1,2},{1,2,5},{0,2,8},{2,3,5}})if(e[2]<t)eligible.push_back(e);
 sum+=paths(4,eligible,true)[a][b]<999;}
 emit(sum);
 emit(paths(4,{{0,1,8},{0,2,2},{2,1,1},{1,3,3},{2,3,9}},false)[0][3]);
 vector<Edge> flights{{0,1,1},{1,2,1},{0,2,6},{2,3,1},{1,3,9}};best=999;
 for(auto x:flights)for(auto y:flights)if(!x[0]&&x[1]==y[0]&&y[1]==3)best=min(best,x[2]+y[2]);
 emit(best);
 emit(paths(4,{{0,1,4},{1,3,4},{0,2,1},{2,3,6},{1,2,3}},true,true)[0][3]);
 best=999;for(int triples=0;triples<=2;triples++)best=min(best,4*triples+2*(8-3*triples));emit(best);
 emit(sales({1,2,3,0,2},0,false,false));
 V cuts{2,4,7};best=999;
 do{set<int> fence{0,10};sum=0;for(int x:cuts){auto it=fence.lower_bound(x);sum+=*it-*prev(it);fence.insert(x);}best=min(best,sum);}while(next_permutation(cuts.begin(),cuts.end()));emit(best);
 best=0;for(int m=0;m<8;m++){int a=m&1,b=m>>1&1,c=m>>2&1;if(2*a+3*b+4*c<=6)best=max(best,5*a+7*b+8*c);}
 emit(best);
 ways=0;for(int a=0;a<=5;a++)for(int b=0;b<=3;b++)for(int c=0;c<=2;c++)ways+=2*a+3*b+5*c==10;emit(ways);
 best=0;for(int m=0;m<16;m++){int a=m&1,b=m>>1&1,c=m>>2&1,d=m>>3&1;
 if(2*a+b+2*c+d<=4&&a+2*b+2*c+d<=4)best=max(best,pop(m));}
 emit(best);
 assert(answers==60);
 assert(matching({2,3},{1,2})==2 && regions({"10","01"})==2);
 assert(pairs({1,1,1},equal_to<int>())==3 && sales({5,1},0,false,false)==0);
}
