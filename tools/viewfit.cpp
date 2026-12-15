// Project triangles to a metric lookup grid. Max d toward viewer. Orthographic only.
#include <algorithm>
#include <cmath>
extern "C" void raster(int w,int h,float *depth,int *index,const float *v,const int* faces,int nf){
 for(int i=0;i<nf;i++){
  auto a=v+3*faces[3*i],b=v+3*faces[3*i+1],c=v+3*faces[3*i+2];
  float bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1];
  float ar=bx*cy-by*cx;
  if(std::abs(ar)<1.e-8f)continue;
  int minX=std::max(0,int(std::ceil(std::min({a[0],b[0],c[0]}))));
  int minY=std::max(0,int(std::ceil(std::min({a[1],b[1],c[1]}))));
  int maxX=std::min(w-1,int(std::floor(std::max({a[0],b[0],c[0]}))));
  int maxY=std::min(h-1,int(std::floor(std::max({a[1],b[1],c[1]}))));
  for(int y=minY;y<=maxY;y++)for(int x=minX;x<=maxX;x++){
   float u=((x-a[0])*cy-(y-a[1])*cx)/ar,v=((y-a[1])*bx-(x-a[0])*by)/ar;
   if(u<0||v<0||u+v>1)continue;
   float z=a[2]*(1-u-v)+b[2]*u+c[2]*v;
   if(z>depth[y*w+x]){depth[y*w+x]=z;index[y*w+x]=i;}
  }
 }
}
