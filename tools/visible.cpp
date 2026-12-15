// Offline exterior filter. Keep triangles seen from at least one direction
// before welding panels so cockpit details don't consume the traffic LOD.
#include <cmath>
#include <vector>
#include <algorithm>
extern "C" void visible(int n,const double *pos,unsigned char *mask,double zoom){
 constexpr int R=480;
 std::vector<int> id(R*R);
 std::vector<float> depth(R*R);
 for(int i=0;i<18;i++){
  double p=i*2*M_PI/9+(i>8?.23:0),q=i>8?.65:.015;
  std::fill(id.begin(),id.end(),-1);std::fill(depth.begin(),depth.end(),-1e5f);
  for(int j=0;j<n;j++){
   double x[3],y[3],z[3];
   for(int k=0;k<3;k++){
    const double* v=pos+j*9+k*3;
    double f=v[0]*sin(p)+v[2]*cos(p);
    x[k]=R*.5+zoom*(v[0]*cos(p)-v[2]*sin(p));
    y[k]=R*.5+zoom*((v[1]-.85)*cos(q)-f*sin(q));
    z[k]=(v[1]-.85)*sin(q)+f*cos(q);
   }
   double dx=x[1]-x[0],dy=y[1]-y[0],ex=x[2]-x[0],ey=y[2]-y[0],det=dx*ey-dy*ex;
   if(std::abs(det)<.04)continue;
   int x0=std::max(0,(int)*std::min_element(x,x+3)),y0=std::max(0,(int)*std::min_element(y,y+3));
   int x1=std::min(R-1,(int)*std::max_element(x,x+3)),y1=std::min(R-1,(int)*std::max_element(y,y+3));
   for(int v=y0;v<=y1;v++)for(int u=x0;u<=x1;u++){
    double a=u+.5-x[0],b=v+.5-y[0],s=(a*ey-b*ex)/det,t=(b*dx-a*dy)/det;
    if(s<0||t<0||s+t>1)continue;
    double d=z[0]+(z[1]-z[0])*s+(z[2]-z[0])*t;
    if(d>depth[v*R+u]){id[v*R+u]=j;depth[v*R+u]=d;}
   }
  }
  for(int k:id)if(k>=0)mask[k]=1;
 }
}
