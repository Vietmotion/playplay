// The court is painted once. Actors and effects use the live game coordinates.
function createArena(c){
    const {ink,white,red,yellow,pink,blue,mint,tau,oval,box,path,burst,text,eye}=PlayplayArt(c);
    const skills={
        nova:['NOVA!', '#00bfa5'], rope:['LASSO',yellow], blast:['POP!',blue], doubleblast:['DOUBLE POP',pink],
        healing:['+20 HP',mint], dash:['DASH',mint]
    };
    // Load once. Keep the original Canvas drawings available while loading or if a file is missing.
    const images = {};
    for (const name of [
        'backgrounds/court',
        'effects/lasso',
        'enemies/fast',
        'enemies/fury',
        'enemies/large',
        'enemies/mega',
        'enemies/normal',
        'items/blast',
        'items/doubleblast',
        'items/healing',
        'items/nova',
        'items/rope',
        'player/hero',
        'player/hurt',
        'ui/dash-panel',
        'ui/dash',
        'ui/score',
        'ui/wave',
        'ui/weapon'
    ]) {
        const image = new Image();
        const isCourt = name === 'backgrounds/court';
        image.onload = () => {
            if(isCourt){
                images[name] = image;
                return;
            }
            // One shared raster per SVG. Allow extra resolution for the large boss.
            const scale = name === 'enemies/mega' ? 3 : 2;
            const bitmap = document.createElement('canvas');
            bitmap.width = image.naturalWidth * scale;
            bitmap.height = image.naturalHeight * scale;
            bitmap.getContext('2d').drawImage(image,0,0,bitmap.width,bitmap.height);
            images[name] = bitmap;
        };
        image.src = 'img/' + name + (isCourt ? '.png' : '.svg');
    }
    function stamp(name,x,y,w,h){
        if(!images[name])return false;
        c.drawImage(images[name],x,y,w,h);
        return true;
    }
    const court=document.createElement('canvas');
    court.width=c.canvas.width; court.height=c.canvas.height;
    const g=court.getContext('2d');
    g.fillStyle='#80c5ff'; g.fillRect(0,0,1400,950);
    g.fillStyle='#69b8fb';
    for(let y=0;y<950;y+=22)for(let x=y%44?11:0;x<1400;x+=22){
        g.beginPath();g.arc(x,y,2,0,tau);g.fill();
    }
    g.strokeStyle='#afe0ff';g.lineWidth=6;
    g.beginPath();g.roundRect(34,34,1332,882,65);g.stroke();
    g.beginPath();g.arc(700,475,204,0,tau);g.stroke();
    g.setLineDash([18,16]);g.beginPath();g.moveTo(700,35);g.lineTo(700,915);g.stroke();
    for(const x of [34,1366]){
        g.setLineDash([]);g.beginPath();g.arc(x,475,155,-Math.PI/2,Math.PI/2,x>700);g.stroke();
    }
    g.translate(700,475);g.rotate(-.14);
    PlayplayArt(g).text('playplay',0,0,80,'#a5d9ff');
    const effects=[];
    function pop(x,y,label,color){
        effects.push({x,y,label,color,born:game.time});
    }
    // Pre-render the silhouettes; pupils and tilt still follow the player.
    function enemySprite(radius,kind,color){
        const sprite=document.createElement('canvas');
        sprite.width=sprite.height=radius*4;
        const g=sprite.getContext('2d');
        const {oval,box,burst,path}=PlayplayArt(g);
        g.translate(radius*2,radius*2);
        g.scale(radius/20,radius/20);
        if(kind==='fury')burst(0,0,28,6,color,3,.68);
        else if(kind==='fast')burst(0,0,26,9,color,3,.71);
        else if(kind==='large')box(-20,-20,40,40,8,color);
        else oval(0,0,21,20,color);
        if(kind==='mega')path([-13,-16,-16,-31,-6,-24,0,-35,7,-24,16,-31,13,-16],yellow,2);
        for(const x of [-8,8])oval(x,-4,8,8.8,white,2.4);
        path([-16,-13,0,-7,16,-13],null,4);
        box(-9,7,18,6,3,white,2);
        path([0,7,0,13],null,1.5);
        sprite.asset='enemies/'+kind;
        return sprite;
    }
    const fury=enemySprite(22,'fury','#ff692e'), normal=enemySprite(15,'normal',red), fast=enemySprite(15,'fast',yellow),
          large=enemySprite(30,'large','#af88ff'), mega=enemySprite(60,'mega',pink);
    // Interpolate only the rendered positions. Collision checks use the simulation state.
    let blend=1;
    const drawX=a=>a.x+((a.previousX??a.x)-a.x)*(1-blend);
    const drawY=a=>a.y+((a.previousY??a.y)-a.y)*(1-blend);
    function actor(a,hero,t){
        const r=a.radius, step=Math.sin(t*.23+a.x*.02);
        const angle=Math.atan2(player.y-a.y,player.x-a.x);
        const dx=hero?player.lookX:Math.cos(angle), dy=hero?player.lookY:Math.sin(angle);
        c.save();c.translate(drawX(a),drawY(a));
        oval(0,r*1.15,r,.26*r,'#17345665',0);
        c.scale(r/20,r/20);
        if(hero){
            for(const side of [-1,1]){
                const lift=player.moving?side*step*6:0;
                path([side*8,12,side*11,22+lift],null,5);
                box(side*12-9,18+lift,18,10,5,blue,2.5);
                oval(side*22,5-lift,6,7,white,2.5);
            }
        }
        c.rotate(step*.09);
        if(hero){
            if(stamp(a.hitFlash?'player/hurt':'player/hero',-40,-40,80,80)){
                for(const [x,y,r] of [[-13,-8,7.8],[0,-11,8.4],[13,-8,7.8]])
                    oval(x+dx*r*.46,y+dy*r*.46,r*.39,r*.49,ink,0);
            }else{
            oval(0,0,21,20,a.hitFlash?pink:white);
            eye(-13,-8,7.8,dx,dy);eye(0,-11,8.4,dx,dy);eye(13,-8,7.8,dx,dy);
            oval(0,7,11,8,ink,0);box(-6,0,6,5,1,white,0);box(1,0,6,5,1,white,0);
            oval(4,13,6,5,red,1.7);
            }
        }else{
            const sprite=a.isFury?fury:a.isMega?mega:a.isLarge?large:a.isFast?fast:normal;
            c.drawImage(images[sprite.asset]||sprite,-40,-40,80,80);
            oval(-8+dx*3.68,-4+dy*3.68,3.12,3.92,ink,0);
            oval(8+dx*3.68,-4+dy*3.68,3.12,3.92,ink,0);
        }
        c.restore();
        if(hero||a.maxHealth>1){
            const ratio=Math.max(0,a.health/a.maxHealth);
            const y=Math.min(939,drawY(a)+r+(hero?20:10));
            box(drawX(a)-26,y,52,9,4,ink,0);
            box(drawX(a)-24,y+2,48*ratio,5,2,hero?(ratio>.3?mint:red):white,0);
        }
    }
    function icon(type,x,y){
        if(stamp(type==='dash'?'ui/dash':'items/'+type,x-27,y-27,54,54))return;
        c.save();c.translate(x,y);
        box(-23,-23,46,46,12,skills[type][1]);
        if(type==='rope'){
            oval(-2,-3,11,9,null,4);path([3,4,12,14],null,4);
        }else if(type==='healing'){
            box(-5,-15,10,30,1,ink,0);box(-15,-5,30,10,1,ink,0);
        }else if(type==='dash'){
            for(const x of [-10,2])path([x,-9,x+8,0,x,9],null,5);
        }else if(type==='nova'){oval(0,0,17,17,null,3,white);burst(0,0,13,6,white,2);}
        else if(type==='blast')burst(0,0,17,7,white);
        else {burst(-6,5,12,6,white,2);burst(6,-5,12,6,white,2);}
        c.restore();
    }
    const sparks=[];
    function hit({x,y},color){
        sparks.push({x,y,color,born:game.time});
    }
    function drawHits(){
        for(let i=sparks.length-1;i>=0;i--){
            const spark=sparks[i], t=(game.time-spark.born)/13;
            if(t>=1){ sparks.splice(i,1); continue; }
            c.save();
            c.translate(spark.x,spark.y);
            c.globalAlpha=1-t*t;
            c.rotate(.35);
            for(let j=0;j<5;j++){
                c.rotate(tau/5);
                box(6+19*t,-1.5,10*(1-t),3,1,spark.color,1);
            }
            c.restore();

        }
    }
    function attack(){
        c.save();c.translate(drawX(player),drawY(player));
        if(sword.isSwinging){
            const angle=tau*sword.swingProgress/sword.swingDuration;
            c.rotate(angle);
            oval(0,0,sword.range,sword.range,'#ffed3733',2,white);
            for(const [w,color] of [[13,ink],[7,yellow]]){
                c.beginPath();c.arc(0,0,sword.range,-2.9,0);c.lineTo(0,0);c.strokeStyle=color;c.lineWidth=w;c.stroke();
            }
            if(!stamp("effects/lasso",sword.range-20,-20,40,40))burst(sword.range,0,17,6,white);
        }
        for(const wave of [nova.blastEffect,blast.blastEffect,...doubleBlast.blastEffects]){
            if(!wave)continue;
            const p=wave.progress/wave.duration;
            c.globalAlpha=1-p;
            if(wave===nova.blastEffect){
                const reach=nova.blastRadius*wave.progress/(wave.duration-1);
                oval(0,0,reach,reach,'#53ffdc66',9,white);
                burst(0,0,reach*.9,12,'#53ffdca0',3,.65);
                continue;
            }
            const r=blast.blastRadius;
            burst(0,0,r,18,wave===blast.blastEffect?'#fffdf580':'#ffaaccaa',3,.85);
            oval(0,0,r*p,r*p,null,10,white);
        }
        c.restore();
    }
    function hud(){
        const type=game.currentWeapon;
        const weapon={nova,rope:sword,blast,doubleblast:doubleBlast}[type];
        const charges=weapon.swingsLeft??weapon.blastsLeft;
        const wait=weapon.cooldown+(weapon.isSwinging?sword.swingDuration-sword.swingProgress+sword.cooldownDuration:0);
        c.save();
        // Fade only the badge covering an actor or pickup.
        function avoid(x,y,w){
            const overlaps=a=>a.x+a.radius>=x && a.x-a.radius<=x+w && Math.abs(a.y-y)<a.radius+34;
            c.globalAlpha=overlaps(player)||enemies.some(overlaps)||powerUps.some(overlaps) ? .25 :1;
        }
        avoid(20,48,220);
        if(!stamp("ui/score",18,16,224,62))box(20,18,220,58,17,yellow);
        text('SCORE',38,48,20,ink,'left');text(game.score,220,48,30,ink,'right');
        avoid(1050,48,330);
        if(!stamp("ui/wave",1048,16,334,62))box(1050,18,330,58,17,white);
        text('WAVE '+game.wave,1122,48,23);text('ENEMIES '+enemies.length,1283,48,22);

        function badge(x,w,type,label,key,progress){
            avoid(x,899,w);
            if(!stamp(type==="dash"?"ui/dash-panel":"ui/weapon",x-2,867,w+4,65))box(x,869,w,61,17,ink);
            icon(type,x+32,899);
            text(label,x+66,897,20,white,'left');
            text(key,x+w-16,897,16,skills[type][1],'right');
            if(progress>0)box(x+64,915,(w-80)*progress,5,2,skills[type][1],0);
        }
        badge(20,336,type,charges?skills[type][0]+'  ×'+charges:'GRAB A PICKUP',charges?'SPACE':'',charges?Math.max(0,1-wait/weapon.cooldownDuration):0);
        badge(1150,230,'dash','DASH','SHIFT',1-player.dashWait/100);
        c.restore();
    }
    return {pop,hit,draw(alpha=1){
        blend=alpha;
        if(!game.isRunning)return;
        c.drawImage(images['backgrounds/court']||court,0,0,1400,950);
        for(const item of powerUps){
            oval(item.x,item.y+26,20,4,'#17345655',0);
            icon(item.type,item.x,item.y+3*Math.sin(game.time*.09));
        }
        for(const e of enemies)actor(e,false,game.time-1+alpha);
        attack();
        drawHits();
        for(const p of particles){
            c.save();c.translate(p.x,p.y);c.rotate(p.life*9);
            const size=8*p.life;
            box(-size,-size/2,size*2,size,1,p.color,1.5);c.restore();
        }
        actor(player,true,game.time-1+alpha);
        for(let i=effects.length-1;i>=0;i--){
            const fx=effects[i], life=32-(game.time-fx.born);
            if(life<=0){ effects.splice(i,1); continue; }
            c.save();c.translate(Math.max(75,Math.min(1325,fx.x)),Math.max(90,fx.y-55-(32-life)));
            c.rotate(-.13);c.globalAlpha=Math.min(1,life/10);
            c.scale(1,.6);burst(0,0,72,11,fx.color,3,.72);c.scale(1,1/.6);
            text(fx.label,0,1,20);c.restore();

        }
        hud();
    }};
}
