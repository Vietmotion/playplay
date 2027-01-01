window.addEventListener('load', async () => {
    const output = document.createElement('pre');
    output.id = 'result';
    document.body.append(output);
    const passed = [];
    function check(condition, name) {
        if (!condition) throw Error(name);
        passed.push(name);
    }
    function key(type, key) {
        window.dispatchEvent(new KeyboardEvent(type, {key, cancelable: true}));
    }
    function tick(count) {
        for (let i = 0; i < count; i++) {
            soloClock.ticks++;
            update();
        }
    }
    function finishScan() {
        const bar = battleHud.root;
        const visible = () => bar.getBoundingClientRect().height > 0 && !bar.hidden;
        check(visible() && battleHud.pass.disabled && battleHud.sticky.disabled && battleHud.ultimate.disabled, 'intro HUD visible and locked');
        game.prematchScan.startedAt -= 6000;
        update();
        check(visible() && game.prematchScan.phase === 'return', 'return HUD visible');
        game.prematchScan.returnStartedAt -= 2000;
        update();
        draw();
    }
    try {
        let seed = 927;
        Math.random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
        await mapReady;
        check(!performance.getEntriesByType('resource').some(r => r.name.includes('Full-Map-')), 'deferred preview');
        check(imageMapState.ready && BASE_WATER_LEVEL === 537 && platformBodies.length === 2, 'Banhkeo');
        check(!window.gunRiderMusic && shotSound.src.startsWith('data:'), 'menu audio');
        showSoloSetupFrame();
        await loadMusic();
        check(bgmSound.src.startsWith('data:') && killingTimeBgmSound.src.startsWith('data:'), 'music');
        await startSinglePlayerBotMatch();
        finishScan();
        check(game.isRunning && !online.active, 'solo start');
        // Drive onto a change of slope. Only gravity should adjust the body tilt.
        const probe = {...player1, x:1200, y:getTerrainHeight(1200)-40, vx:0, vy:0};
        const startTilt = probe.groundAngle = getTerrainSlope(probe.x) + 18;
        keys.ArrowRight = true;
        moveFromKeyboard(probe, {x:2100});
        delete keys.ArrowRight;
        check(probe.groundAngle === startTilt, 'steering preserves suspension');
        updatePlayerGravity(probe);
        const tiltStep = Math.abs(probe.groundAngle - startTilt);
        check(tiltStep > 0 && tiltStep <= 3, 'smooth body tilt');
        const panel = document.getElementById('controls');
        const hint = document.getElementById('soloControlsHint');
        check(panel.offsetWidth && panel.getBoundingClientRect().bottom < hint.getBoundingClientRect().top, 'top HUD clearance');
        const openingWind = wind.strength;
        check(Number.isInteger(openingWind) && openingWind !== 0 && wind.nextShiftMs >= 45000
            && wind.nextShiftMs <= 60000, 'opening wind');
        check(windShiftSound.src.startsWith('data:audio/mpeg'), 'wind audio');
        const originalPlay = windShiftSound.play;
        let cues = 0;
        windShiftSound.play = () => { cues++; return Promise.resolve(); };
        wind.nextShiftMs = gameplayNow() + 100;
        key('keydown',' ');
        tick(20);
        check(wind.strength === openingWind && player1.charging, 'fixed wind during aim');
        key('keyup',' ');
        tick(2);
        check(wind.strength === openingWind && projectile, 'fixed wind in flight');
        for (let t=0;game.currentPlayer===1 && t<400;t++) tick(1);
        check(game.currentPlayer===2 && wind.strength===openingWind && cues===0, 'same wind for bot');
        for (let t=0;game.currentPlayer===2 && t<800;t++) tick(1);
        check(game.currentPlayer===1 && wind.strength * openingWind < 0
            && Math.abs(wind.strength)!==Math.abs(openingWind) && cues===1, 'one wind cue on round change');
        windShiftSound.play = originalPlay;
        resetMatchState();
        initTerrain();
        startGameCore();
        const savedWind = wind.strength;
        for (const [speed, direction] of [[-7,'left'],[0,'calm'],[10,'right']]) {
            wind.strength = speed;
            updateWindIndicator();
            check(document.getElementById('windArrow').dataset.direction === direction
                && document.getElementById('windValue').textContent === String(Math.abs(speed)), 'wind '+direction);
        }
        wind.strength = savedWind;
        updateWindIndicator();
        game.turnTimeLeft = 3;
        updateTurnTimer();
        check(document.getElementById('turnTimer').classList.contains('urgent'), 'turn warning');
        const hud = battleHud;
        check(!hud.root.hidden && hud.ultimate.disabled && !hud.sticky.disabled, 'HUD initial state');
        hud.sticky.click();
        check(player1.secondaryQueued && hud.sticky.getAttribute('aria-pressed') === 'true', 'W click');
        player1.energy = player1.maxEnergy;
        updateBattleHud();
        hud.ultimate.click();
        check(player1.ultimateQueued && hud.ultimate.getAttribute('aria-pressed') === 'true'
            && hud.sticky.getAttribute('aria-pressed') === 'false', 'E click and priority');
        hud.ultimate.click();
        hud.pass.click();
        check(game.waitingForTurn && hud.sticky.disabled && hud.pass.disabled, 'pass turn');
        for (const fps of [30,60,120,144]) {
            resetMatchState();
            initTerrain();
            startGameCore();
            key('keydown','ArrowRight');
            const startX = player1.x;
            for (let frame = 0; frame <= fps; frame++) soloClock.advance(frame*1000/fps, update);
            check(Math.abs(player1.x - startX - 72) < 1e-6, fps+' fps movement');
            key('keyup','ArrowRight');
            key('keydown',' ');
            for (let frame = 1; frame <= fps; frame++) soloClock.advance(1000 + frame*1000/fps, update);
            check(Math.abs(player1.power - 54) < 1e-6, fps+' fps power');
            check(hud.value.textContent === '54%' && hud.pass.disabled, fps+' fps charge HUD');
            window.dispatchEvent(new Event('blur'));
            resetMatchState();
            initTerrain();
            startGameCore();
            for (let frame = 0; frame < fps*12; frame++) {
                soloClock.advance(frame*1000/fps, update);
            }
            check(!game.waitingForTurn && game.turnTimeLeft > 0, fps+' fps before deadline');
            soloClock.advance(12000, update);
            check(game.waitingForTurn && soloClock.ticks === 720 && game.matchElapsedMs === 12000, fps+' fps timeout');
        }
        resetMatchState();
        initTerrain();
        startGameCore();
        key('keydown','ArrowRight');
        key('keydown',' ');
        tick(10);
        check(player1.charging && player1.power > 0, 'charge');
        window.dispatchEvent(new Event('blur'));
        check(!keys.ArrowRight && !player1.charging && !player1.power && !projectile, 'blur');
        key('keydown','ArrowUp');
        tick(1);
        key('keyup','ArrowUp');
        check(player1.angle === 46, 'aim');
        key('keydown',' ');
        tick(60);
        key('keyup',' ');
        tick(1);
        draw();
        check(projectile?.weaponMode === 'primary', 'primary');
        let sawBot = false;
        for (let i=0; i<900 && game.isRunning; i++) {
            tick(1);
            if (game.currentPlayer === 2 && projectile) sawBot = true;
            if (sawBot && game.currentPlayer === 1) break;
        }
        check(sawBot && game.currentPlayer === 1, 'bot turn');
        resetMatchState();
        initTerrain();
        startGameCore();
        key('keydown','w');
        player1.power = 70;
        fire(player1);
        check(projectile.behavior === 'sticky', 'W');
        const realPlatforms = platformBodies;
        platformBodies = [{points:[{x:500,y:40},{x:502,y:40},{x:502,y:60},{x:500,y:60}]}];
        Object.assign(projectile,{x:490,y:50,vx:24,vy:0});
        updateProjectile();
        platformBodies = realPlatforms;
        check(!projectile && activeStickyMines[0]?.impactSurface === 'platform', 'thin platform');
        tick(59);
        check(activeStickyMines.length === 1, 'fuse');
        tick(1);
        check(!activeStickyMines.length, 'detonation');
        resetMatchState();
        initTerrain();
        startGameCore();
        player1.energy = player1.maxEnergy;
        key('keydown','e');
        player1.power = 90;
        fire(player1);
        check(projectile.isUltimate && player1.energy === 0, 'E');
        tick(1);
        draw();
        soloClock.ticks = 7199;
        tick(1);
        check(killingTime.active, 'Killing Time');
        endGame(1);
        tick(90);
        check(hud.root.hidden, 'HUD hidden at end');
        check(!game.isRunning && document.getElementById('gameOverScreen').style.display === 'flex', 'end');
        await playAgain();
        finishScan();
        check(!killingTime.active && !projectile && !game.winner && player1.health === player1.maxHealth, 'rematch');
        for (const side of ['surfaceTop','surfaceBottom']) {
            initTerrain();
            const island = platformBodies[0];
            const x = Math.round((island.surfaceTop.findIndex(Number.isFinite)
                + island.surfaceTop.findLastIndex(Number.isFinite)) / 2);
            const midY = (island.surfaceTop[x] + island.surfaceBottom[x]) / 2;
            for (let shot = 0; shot < 4; shot++) {
                const hit = platformBodies.find(p => Number.isFinite(p.surfaceTop[x]));
                if (!hit) break;
                createPlatformCrater(x, hit[side][x], 2);
            }
            const pieces = platformBodies.filter(p => p.textureKey === island.textureKey);
            check(pieces.length === 2 && !isPointInPlatform(x, midY)
                && !pieces.some(p => Number.isFinite(p.surfaceTop[x])), side+' open gap');
            check(pieces.every(p => p.points.every(pt => Number.isFinite(pt.y))), side+' finite edges');
            const left = pieces[0];
            const edge = left.surfaceTop.findLastIndex(Number.isFinite);
            check(left.surfaceBottom[edge] < left.surfaceBottom[edge-5]
                && left.surfaceTop[edge] > left.surfaceTop[edge-5], side+' rounded tip');
        }
        initTerrain();
        function cutSample(angle) {
            terrain.forEach(p => p.y = 380);
            createCrater(1200, 380, 1, angle);
            const depths = terrain.map(p => p.y - 380);
            const area = depths.reduce((sum,d) => sum + d, 0);
            const center = depths.reduce((sum,d,x) => sum + d * (x - 1200), 0) / area;
            return {center, deepest:Math.max(...depths), depths};
        }
        const vertical = cutSample(Math.PI / 2);
        const right = cutSample(0);
        const left = cutSample(Math.PI);
        check(left.center < -12 && right.center > 12 && Math.abs(vertical.center) < 10, 'impact direction');
        check(vertical.deepest > right.deepest && vertical.deepest > left.deepest, 'grazing shot depth');
        check(right.depths.every((d,x) => d >= 0 && (Math.abs(x-1200) < 120 || d === 0)), 'local removal only');
        soloClock.ticks++;
        const varied = cutSample(0);
        check(varied.depths.some((d,x) => Math.abs(d-right.depths[x]) > 1), 'secondary blast variation');
        initTerrain();
        const sampleX = 1200;
        const baseline = getTerrainHeight(sampleX);
        createCrater(sampleX, baseline, 0.4);
        const stickyDepth = getTerrainHeight(sampleX) - baseline;
        check(groundBufferDirty && stickyDepth > 0, 'crater');
        draw();
        check(!groundBufferDirty, 'ground redraw');
        initTerrain();
        check(getTerrainHeight(sampleX) === baseline, 'restore ground');
        createCrater(sampleX, baseline);
        check(getTerrainHeight(sampleX) - baseline > stickyDepth, 'W smaller crater');
        player1.y = WATER_LEVEL;
        tick(1);
        tick(48);
        check(game.winner === 2 && getDeathFadeAlpha(player1) === 0, 'water death');
        tick(42);
        for (let match = 0; match < 10; match++) {
            resetMatchState();
            initTerrain();
            startGameCore(false, match % 2 === 0);
            if (player1.y + 40 >= WATER_LEVEL || player2.y + 40 >= WATER_LEVEL) throw Error('wet spawn');
            let turns = 0;
            for (let frame = 0; frame < 24000 && game.isRunning; frame++) {
                if (game.currentPlayer === 1 && !game.endSlowMo && !game.waitingForTurn && !projectile) {
                    player1.power = 50 + Math.random() * 50;
                    player1.angle = 15 + Math.random() * 55;
                    player1.secondaryQueued = turns++ % 3 === 1;
                    fire(player1, {usesUltimate: isUltimateReady(player1)});
                }
                tick(1);
                if (frame % 600 === 0) draw();
                if (![player1.x,player1.y,player2.x,player2.y,game.turnTimeLeft,WATER_LEVEL].every(Number.isFinite)) throw Error('invalid physics');
            }
            check(!game.isRunning && game.winner && turns > 0, 'match '+(match+1));
        }
        resetMatchState();
        Object.assign(player1, {x:600,y:390});
        Object.assign(player2, {x:1080,y:390});
        const mine = {solo:CATRKET_WEAPONS.secondary.solo, ownerPlayer:1};
        checkHit(600,430,mine);
        check(player1.health === 82 && player1.energy === 0 && player2.energy === 0,'self hit energy');
        checkHit(1080,430,mine);
        check(player2.health === 82 && player1.energy === 16 && player2.energy === 6,'mine credit');
        checkHit(1080,430,null);
        check(player1.energy === 16 && player2.health === 72,'meteor independent');
        killingTime.activeEffects.doubleDamage = true;
        checkHit(1080,430,mine);
        check(player2.health === 36,'double splash');
        player1.energy = 0;
        fire(player1,{weaponMode:'ultimate'});
        check(projectile.weaponMode === 'primary','E requires full energy');
        const balance = [];
        for (const [range, basePower] of [[480,46],[300,35],[800,65]]) {
            // Same 45-degree shots on a flat range, including undershoots and overshoots.
            soundUnlocked = false;
            for (const mode of ['primary', 'secondary', 'ultimate']) {
                seed = 410;
                const hits = [];
                for (let step = 0; step <= 80; step++) {
                    resetMatchState();
                    game.currentPlayer = 1;
                    platformBodies = [];
                    terrain.forEach(point => point.y = 430);
                    Object.assign(player1, {x:600, y:390, angle:45, groundAngle:0, power:basePower + step/4, energy:100});
                    Object.assign(player2, {x:600+range, y:390, groundAngle:0});
                    fire(player1, {weaponMode:mode});
                    for (let t=0; projectile && t<200; t++) updateProjectile();
                    if (projectile) throw Error('shot timeout');
                    soloClock.ticks += 61;
                    updateStickyMines();
                    hits.push(100-player2.health);
                }
                const average = values => (values.reduce((a,b)=>a+b,0)/values.length).toFixed(2);
                balance.push({range,mode, hits:hits.filter(Boolean).length, avg:average(hits),
                    peak:Math.max(...hits).toFixed(2),center:average(hits.slice(37,46))});
            }
            const [normal,sticky,ultimate] = balance.slice(-3);
            check(sticky.hits > normal.hits && +sticky.peak < +normal.peak, 'W coverage '+range);
            check(+ultimate.peak === 48 && +ultimate.avg > +normal.avg, 'E advantage '+range);
        }
        passed.push(JSON.stringify(balance));
        changeSoloSetup();
        check(!game.isRunning && document.getElementById('soloSetupFrame').classList.contains('active'), 'setup');
        output.textContent = 'PASS '+passed.join(', ');
    } catch (err) { output.textContent = passed.join(', ')+' FAIL '+err.stack; }
});
