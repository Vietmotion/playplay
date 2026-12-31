/* Shared Canvas shapes. Each drawing uses its own local coordinates. */
window.PlayplayArt = function (c) {
    const ink='#121116', white='#fffdf5', red='#ff5049', yellow='#ffed37',
          pink='#ffaacc', blue='#55b6ff', mint='#72edb1', tau=2*Math.PI;
    c.lineCap=c.lineJoin='round';
    function paint(fill, width=3, stroke=ink) {
        if(fill){ c.fillStyle=fill; c.fill(); }
        if(width){ c.lineWidth=width; c.strokeStyle=stroke; c.stroke(); }
    }
    function oval(x,y,w,h,color,border,stroke){
        c.beginPath(); c.ellipse(x,y,w,h,0,0,tau); paint(color,border,stroke);
    }
    function box(x,y,w,h,r,color,border,stroke){
        c.beginPath(); c.roundRect(x,y,w,h,r); paint(color,border,stroke);
    }
    function path(points,fill,width,stroke){
        c.beginPath();
        for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
        if(fill)c.closePath();
        paint(fill,width,stroke);
    }
    function burst(x,y,r,n,color,width=3,inner=.55){
        const pts=[];
        for(let i=0;i<n*2;i++){
            const a=i*Math.PI/n, d=i%2?r*inner:r;
            pts.push(x+Math.cos(a)*d,y+Math.sin(a)*d);
        }
        path(pts,color,width);
    }
    function text(label,x,y,size,color=ink,align='center'){
        c.font='900 '+size+'px "Arial Black", Arial, sans-serif';
        c.textBaseline='middle'; c.textAlign=align; c.fillStyle=color;
        c.fillText(label,x,y);
    }
    function eye(x,y,r,dx,dy){
        oval(x,y,r,r*1.1,white,2.4);
        oval(x+dx*r*.46,y+dy*r*.46,r*.39,r*.49,ink,0);
    }
    return {ink,white,red,yellow,pink,blue,mint,tau,oval,box,path,burst,text,eye};
};
