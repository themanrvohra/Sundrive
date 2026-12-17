// Build-time, deterministic quadric edge collapse. Face labels live on the
// original triangles throughout reduction. Weld adjoining panels just once,
// before moving any vertices, to avoid gaps between different materials.
#include <algorithm>
#include <array>
#include <cmath>
#include <queue>
#include <vector>

namespace {
struct Point {
    double x,y,z;
    Point operator+(Point b)const{return {x+b.x,y+b.y,z+b.z};}
    Point operator-(Point b)const{return {x-b.x,y-b.y,z-b.z};}
    Point operator*(double t)const{return {x*t,y*t,z*t};}
    Point cross(Point b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    double dot(Point b)const{return x*b.x+y*b.y+z*b.z;}
    double length()const{return std::sqrt(dot(*this));}
};
struct Quadric {
    // Symmetric plane error matrix in four rows.
    Point a{},b{},c{},d{};
    double e=0;
    void plane(Point p,Point n,double weight){
        double h=-n.dot(p);
        a=a+n*(weight*n.x);
        b=b+n*(weight*n.y);
        c=c+n*(weight*n.z);
        d=d+n*(weight*h);
        e+=weight*h*h;
    }
    Quadric operator+(const Quadric&q)const{return {a+q.a,b+q.b,c+q.c,d+q.d,e+q.e};}
    double error(Point p)const{
        return p.dot({a.dot(p),b.dot(p),c.dot(p)})+2*d.dot(p)+e;
    }
    Point best(Point u,Point v)const{
        // A local trust region prevents poorly conditioned narrow slivers
        // from flaring out across the silhouette.
        Point mid=(u+v)*.5,out=mid;
        double det=a.dot(b.cross(c));
        if(det>1e-28){
            Point p=(b.cross(c)*d.x+c.cross(a)*d.y+a.cross(b)*d.z)*(-1./det);
            Point offset=p-mid,edge=v-u;
            if(offset.dot(offset)<=.36*edge.dot(edge))return p;
        }
        if(error(u)<error(out))out=u;
        if(error(v)<error(out))out=v;
        return out;
    }
};
struct Vertex {
    Quadric q;
    std::vector<int> faces;
    int generation=0;
};
struct Face {
    int v[3];
    bool has(int a)const{return a==v[0]||a==v[1]||a==v[2];}
};
struct Edge {
    int a,b;
    int ga,gb;
    Point target;
    double error;
    bool operator<(const Edge&t)const{
        if(error!=t.error)return error>t.error;
        return a==t.a?b>t.b:a>t.a;
    }
};
}

// pos is updated in place. Surviving faces keep their source index and
// winding, with discarded faces tagged -1.
extern "C" int collapse(Point* pos,int n,Face* faces,int m,
                        const int* labels,const double* weights,int target){
    std::vector<Vertex> verts(n);
    std::vector<Point> normals(m);
    std::priority_queue<Edge> queue;
    auto edge=[&](int a,int b){
        if(a>b)std::swap(a,b);
        auto &u=verts[a],&v=verts[b];
        Quadric q=u.q+v.q;
        Point p=q.best(pos[a],pos[b]);
        queue.push({a,b,u.generation,v.generation,p,std::max(0.,q.error(p))});
    };
    for(int i=0;i<m;i++){
        Face &f=faces[i];
        Point a=pos[f.v[0]],b=pos[f.v[1]],c=pos[f.v[2]];
        Point area=(b-a).cross(c-a);
        double length=area.length();
        Point normal=normals[i]=area*(1./std::max(length,1e-16));
        double weight=weights[i]*length;
        for(int k:f.v){
            auto&v=verts[k];
            v.faces.push_back(i);
            v.q.plane(a,normal,weight);
            // Mild area-weighted tie breaker for planar runs.
            v.q.plane(pos[k],{1,0,0},weight*.0008);
            v.q.plane(pos[k],{0,1,0},weight*.0008);
            v.q.plane(pos[k],{0,0,1},weight*.0008);
        }
    }
    // Orthogonal planes penalize drifting across glazing seams, edge
    // trim and panel openings, even when the main surfaces are flat.
    for(int i=0;i<m;i++)for(int j=0;j<3;j++){
        int a=faces[i].v[j],b=faces[i].v[(j+1)%3];
        double penalty=.012;
        for(int k:verts[a].faces)if(k!=i&&faces[k].has(b)){
            penalty=labels[k]!=labels[i]?.017:
                    std::abs(normals[i].dot(normals[k]))<.73?.002:0.;
            break;
        }
        if(!penalty)continue;
        Point side=(pos[b]-pos[a]).cross(normals[i]);
        double length=side.length();
        if(length<1e-12)continue;
        side=side*(1./length);
        verts[a].q.plane(pos[a],side,length*penalty*weights[i]);
        verts[b].q.plane(pos[a],side,length*penalty*weights[i]);
    }
    for(int i=0;i<m;i++)for(int j=0;j<3;j++){
        int a=faces[i].v[j],b=faces[i].v[(j+1)%3];
        bool first=true;
        for(int k:verts[a].faces)if(k<i&&faces[k].has(b)){first=false;break;}
        if(first)edge(a,b);
    }
    int left=m;
    std::vector<int> neighbors;
    while(left>target&&!queue.empty()){
        Edge e=queue.top();
        queue.pop();
        int a=e.a,b=e.b;
        auto &u=verts[a],&v=verts[b];
        if(u.generation!=e.ga||v.generation!=e.gb)continue;
        // Face lists contain stale entries from earlier collapses. Ignore
        // them even when an old vertex survives multiple merges.
        for(int i:v.faces){
            auto &f=faces[i];
            if(f.v[0]<0)continue;
            if(f.has(a)){
                f.v[0]=-1;
                left--;
            } else {
                for(int &k:f.v)if(k==b)k=a;
                u.faces.push_back(i);
            }
        }
        pos[a]=e.target;
        u.q=u.q+v.q;
        u.generation++;
        v.generation++;
        neighbors.clear();
        int count=0;
        for(int i:u.faces)if(faces[i].v[0]>=0){
            u.faces[count++]=i;
            for(int k:faces[i].v)if(k!=a)neighbors.push_back(k);
        }
        u.faces.resize(count);
        std::sort(neighbors.begin(),neighbors.end());
        auto end=std::unique(neighbors.begin(),neighbors.end());
        for(auto it=neighbors.begin();it!=end;++it)edge(a,*it);
    }
    return left;
}
