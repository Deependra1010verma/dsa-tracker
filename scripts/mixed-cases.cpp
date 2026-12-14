// Author-only C++17 oracles. No stdin or learner execution.
#include <algorithm>
#include <cassert>
#include <iostream>
#include <numeric>
#include <map>
#include <string>
#include <vector>
using namespace std;
struct Edge { int a,b,w; };
int network(int n,vector<Edge> edges,bool rebate) {
  // Enumerate every subset and check reachability by repeated propagation.
  int best=1000000;
  for(int mask=0;mask<(1<<edges.size());++mask){
    int seen=1,sum=0,largest=0;
    for(int j=0;j<n;++j)for(size_t i=0;i<edges.size();++i)if(mask>>i&1){
      const auto [a,b,w]=edges[i];
      if(!j){sum+=w;largest=max(largest,w);}
      if((seen>>a&1)||(seen>>b&1))seen|=(1<<a)|(1<<b);
    }
    if(seen==(1<<n)-1)best=min(best,sum-(rebate?largest:0));
  }
  return best==1000000?-1:best;
}
int kruskal(int n,vector<Edge> edges,bool rebate){
  sort(edges.begin(),edges.end(),[](Edge x,Edge y){return x.w<y.w;});
  vector<int> group(n);iota(group.begin(),group.end(),0);
  int count=n,total=0;
  for(auto [a,b,w]:edges)if(group[a]!=group[b]){
    const int from=group[b],to=group[a];
    replace(group.begin(),group.end(),from,to);
    if(--count>1||!rebate)total+=w;
  }
  return count==1?total:-1;
}
int chain(vector<int> h,vector<int> v){
  int best=0;
  for(int mask=0;mask<(1<<h.size());++mask){
    int last=-1,score=0;
    for(size_t i=0;i<h.size();i++)if(mask>>i&1){
      if(h[i]<=last){score=-1;break;}
      score+=v[i];last=h[i];
    }
    best=max(best,score);
  }
  vector<int> dp=v;
  for(size_t i=0;i<h.size();i++)for(size_t j=0;j<i;j++)if(h[j]<h[i])dp[i]=max(dp[i],dp[j]+v[i]);
  assert(*max_element(dp.begin(),dp.end())==best);
  return best;
}
int common(string a,string b){
  int best=0;
  for(int mask=0;mask<(1<<a.size());++mask){
    size_t cursor=0;int len=0;
    for(size_t i=0;i<a.size();i++)if(mask>>i&1){
      auto j=b.find(a[i],cursor);if(j==string::npos){len=-1;break;}
      ++len;cursor=j+1;
    }
    best=max(best,len);
  }
  return best;
}
int span(const vector<int>& v,int target,bool longest){
 int answer=0,total=0,fast=0;
 map<int,int> counts{{0,1}},first{{0,0}};
 for(int r=1;r<=int(v.size());r++){
   int sum=0;
   for(int l=r-1;l>=0;--l){
     sum+=v[l];if(sum==target)answer=longest?max(answer,r-l):answer+1;
   }
   total+=v[r-1];
   if(longest){if(first.count(total-target))fast=max(fast,r-first.at(total-target));}
   else fast+=counts[total-target];
   first.emplace(total,r);counts[total]++;
 }
 assert(answer==fast);return answer;
}
int main(){
 vector<Edge> raw{{0,1,4},{0,2,5},{1,2,2},{1,3,7},{2,3,3}};
 vector<Edge> supply{{0,1,6},{0,2,2},{0,3,9},{1,2,3},{1,3,4},{1,3,8}};
 vector<Edge> discount{{0,1,8},{1,2,5},{0,2,6},{2,3,9},{1,3,12}};
 for(auto edges:{raw,supply,discount})for(bool free:{false,true})
   assert(network(4,edges,free)==kruskal(4,edges,free));
 // Exhaust all four-vertex graphs with each edge absent, tied at one or costing three.
 for(int code=0;code<729;code++){
   vector<Edge> edges;int k=code;
   for(int i=0;i<4;i++)for(int j=i+1;j<4;j++,k/=3)if(k%3)edges.push_back({i,j,k%3==1?1:3});
   for(bool free:{false,true})assert(network(4,edges,free)==kruskal(4,edges,free));
   vector<int> values; k=code;
   for(int i=0;i<6;i++,k/=3)values.push_back(k%3-1);
   span(values,0,true);span(values,1,false);
   for(int& x:values)x+=2;
   chain(values,{1,2,4,3,2,1});
 }
 // A cheapest spanning tree can have a longer path from the source.
 assert(network(3,{{0,1,2},{0,2,3},{1,2,2}},false)==4);
 assert(network(3,{{0,1,1}},false)==-1);
 assert(common("AB","BA")==1);
 int load[8]={},diff[8]={};
 for(auto [l,r,v]:vector<Edge>{{1,3,4},{3,5,2},{5,6,3}}){
   for(int d=l;d<=r;++d)load[d]+=v;
   diff[l]+=v;diff[r+1]-=v;
 }
 partial_sum(begin(diff),end(diff),begin(diff));assert(equal(load,load+7,diff));
 for(int answer:{network(4,raw,false),chain({4,1,3,3,2,5},{1,1,1,1,1,1}),span({3,-3,3,0},3,false),
    network(4,supply,false),chain({1,3,2,3,4},{4,11,2,3,5}),span({1,1,-1,1,-1,-1,1,1},0,true),
    network(4,discount,true),common("ABAC","BAAC"),*max_element(load+1,load+7)})cout<<answer<<'\n';
}
