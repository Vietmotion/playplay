function resolveArmedWeaponMode(player, options = {}) {
    const requestedMode = String(options.weaponMode || '').trim().toLowerCase();
    if (requestedMode === WEAPON_MODES.SECONDARY || requestedMode === WEAPON_MODES.ULTIMATE) {
        return requestedMode;
    }
    if (requestedMode === WEAPON_MODES.PRIMARY) {
        return WEAPON_MODES.PRIMARY;
    }

    if (Boolean(options.usesUltimate) && isUltimateReady(player)) {
        return WEAPON_MODES.ULTIMATE;
    }
    if (player && player.ultimateQueued && isUltimateReady(player)) {
        return WEAPON_MODES.ULTIMATE;
    }
    if (player && player.secondaryQueued) {
        return WEAPON_MODES.SECONDARY;
    }
    return WEAPON_MODES.PRIMARY;
}

function buildProjectileFromWeapon(player, weaponConfig) {
    const worldAngle = getPlayerGlobalAngle(player);
    const angleRad = (worldAngle * Math.PI) / 180;
    const velocity = player.power / 3.8;
    const travelAngle = Math.atan2(-Math.sin(angleRad) * velocity, Math.cos(angleRad) * velocity);
    const horizontalFacing = player === player2 ? -1 : 1;

    return {
        x: player.x,
        y: player.y - 20,
        vx: Math.cos(angleRad) * velocity,
        vy: -Math.sin(angleRad) * velocity,
        renderAngle: travelAngle,
        horizontalFacing,
        radius: 8 * Math.max(0.5, Number(weaponConfig.radiusMultiplier) || 1),
        isUltimate: weaponConfig.mode === WEAPON_MODES.ULTIMATE,
        solo: online.active ? null : weaponConfig.solo,
        weaponMode: weaponConfig.mode,
        weaponSpriteKey: weaponConfig.spriteKey || 'projectile1',
        spriteNativeDirection: Number(weaponConfig.spriteDirection) === 1 ? 1 : -1,
        spriteFlipY: Boolean(weaponConfig.spriteFlipY),
        behavior: weaponConfig.behavior || 'direct',
        blastPowerMultiplier: Math.max(0.2, Number(weaponConfig.blastPowerMultiplier) || 1),
        damageMultiplier: Math.max(0.2, Number(weaponConfig.damageMultiplier) || 1),
        groundBreakMultiplier: Math.max(0.1, Number(weaponConfig.groundBreakMultiplier) || 1),
        platformBreakMultiplier: Math.max(0.1, Number(weaponConfig.platformBreakMultiplier) || 1),
        stickyDelayMs: Math.max(0, Number(weaponConfig.stickyDelayMs) || 0),
        stickyFlashHz: Math.max(1, Number(weaponConfig.stickyFlashHz) || 10),
        ownerUid: online.active ? (online.localUid || online.combat.currentTurnUid || null) : null,
        ownerPlayer: game.currentPlayer,
        trail: []
    };
}

function queueStickyMineFromProjectile(x, y, surfaceHint = 'ground') {
    if (!projectile) {
        return;
    }

    const now = gameplayNow();
    const delayMs = Math.max(120, Number(projectile.stickyDelayMs) || 1000);
    activeStickyMines.push({
        x,
        y,
        ownerPlayer: projectile.ownerPlayer,
        solo: projectile.solo,
        placedAtMs: now,
        detonateAtMs: now + delayMs,
        stickyFlashHz: Math.max(1, Number(projectile.stickyFlashHz) || 10),
        radius: Math.max(3, Number(projectile.radius) || 8),
        renderAngle: Number.isFinite(projectile.renderAngle) ? projectile.renderAngle : 0,
        horizontalFacing: Number(projectile.horizontalFacing) === -1 ? -1 : 1,
        spriteNativeDirection: Number.isFinite(projectile.spriteNativeDirection) ? projectile.spriteNativeDirection : -1,
        spriteFlipY: Boolean(projectile.spriteFlipY),
        isUltimate: Boolean(projectile.isUltimate),
        weaponMode: projectile.weaponMode || WEAPON_MODES.SECONDARY,
        weaponSpriteKey: projectile.weaponSpriteKey || 'projectile2',
        blastPowerMultiplier: Math.max(0.2, Number(projectile.blastPowerMultiplier) || 1),
        damageMultiplier: Math.max(0.2, Number(projectile.damageMultiplier) || 1),
        groundBreakMultiplier: Math.max(0.1, Number(projectile.groundBreakMultiplier) || 1),
        platformBreakMultiplier: Math.max(0.1, Number(projectile.platformBreakMultiplier) || 1),
        impactSurface: surfaceHint
    });
}

function detonateStickyMine(mine) {
    if (!mine) {
        return;
    }

    const surface = getSurfaceBelowY(mine.x, mine.y - 4);
    const attachedToPlatform = mine.impactSurface === 'platform';
    const explosionY = (!attachedToPlatform && surface && surface.source === 'ground') ? surface.y : mine.y;
    playOneShot(impactGroundSound, sfxCue.impactGround);
    createExplosion(mine.x, explosionY, mine.blastPowerMultiplier);

    if (attachedToPlatform || isPointInPlatform(mine.x, mine.y) || (surface && surface.source === 'platform')) {
        createPlatformCrater(mine.x, mine.y, mine.platformBreakMultiplier, mine.renderAngle);
    }

    if (!attachedToPlatform && surface && surface.source === 'ground') {
        createCrater(mine.x, surface.y, mine.groundBreakMultiplier, mine.renderAngle);
    }

    const previousImpact = activeImpactProfile;
    activeImpactProfile = mine;
    checkHit(mine.x, explosionY, mine);
    activeImpactProfile = previousImpact;

    game.cameraHoldX = Math.max(0, Math.min(WORLD_WIDTH, mine.x));
    game.cameraHoldY = Math.max(-CAMERA_TOP_OVERSCAN, Math.min(WORLD_HEIGHT, explosionY));
}

function updateStickyMines() {
    if (!activeStickyMines.length) {
        return;
    }

    const now = gameplayNow();
    for (let i = activeStickyMines.length - 1; i >= 0; i--) {
        const mine = activeStickyMines[i];
        if (now >= mine.detonateAtMs) {
            detonateStickyMine(mine);
            activeStickyMines.splice(i, 1);
        }
    }
}

function fire(player, options = {}) {
    setChargingSoundActive(false);
    chargeInput.releaseQueued = false;
    chargeInput.owner = null;

    const requestedMode = resolveArmedWeaponMode(player, options);
    const loadout = getWeaponLoadoutForPlayer(player);
    const fallbackWeapon = loadout[WEAPON_MODES.PRIMARY];
    const selectedWeapon = loadout[requestedMode] || fallbackWeapon;
    const weapon = (selectedWeapon.requiresEnergy && !isUltimateReady(player)) ? fallbackWeapon : selectedWeapon;

    if (weapon.mode === WEAPON_MODES.ULTIMATE) {
        player.energy = 0;
    }
    player.ultimateQueued = false;

    // Check if this shot will be the final shot (opponent will die)
    const otherPlayer = player === player1 ? player2 : player1;
    const estimatedDamage = getDamageWithModifiers(!online.active && weapon.solo
        ? weapon.solo.direct : 28 * (weapon.damageMultiplier || 1));
    const isFinalShot = otherPlayer.health - estimatedDamage <= 0;

    // Play shot sound with slow-mo effect if it's the final shot
    if (isFinalShot && shotSound.playbackRate !== undefined) {
        shotSound.playbackRate = 0.7;
        playOneShot(shotSound, sfxCue.shot);
        setTimeout(() => { shotSound.playbackRate = 1; }, 200);
    } else {
        shotSound.playbackRate = 1;
        playOneShot(shotSound, sfxCue.shot);
    }

    projectile = buildProjectileFromWeapon(player, weapon);
    if (player === player1 && !online.active) {
        document.getElementById('soloControlsHint').hidden = true;
    }

    if (online.active && !online.applyingRemoteAction) {
        sendOnlineAction(player, weapon.mode);
    }

    player.power = 0;
}

function updateProjectile(dt = 1) {
    if (!projectile) return;

    // Add to trail
    projectile.trail.push({ x: projectile.x, y: projectile.y });
    if (projectile.trail.length > 20) projectile.trail.shift();

    // Physics
    const effectiveWind = getEffectiveWind();
    projectile.vy += 0.5 * dt; // Gravity
    projectile.vx += effectiveWind * 0.015 * dt; // Wind (half)

    projectile.renderAngle = Math.atan2(projectile.vy, projectile.vx);

    // Integrate velocity once. Check the path before moving past thin surfaces.
    const dx = projectile.vx * dt;
    const dy = projectile.vy * dt;
    const steps = online.active ? 1 : Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    const startX = projectile.x;
    const startY = projectile.y;
    for (let i = 1; i <= steps && projectile; i++) {
        projectile.x = startX + dx * (i / steps);
        projectile.y = startY + dy * (i / steps);
        resolveProjectileContact();
    }
}

function resolveProjectileContact() {
    if (isPointInPlatform(projectile.x, projectile.y)) {
        if (projectile.behavior === 'sticky') {
            queueStickyMineFromProjectile(projectile.x, projectile.y, 'platform');
            game.cameraHoldX = Math.max(0, Math.min(WORLD_WIDTH, projectile.x));
            game.cameraHoldY = Math.max(-CAMERA_TOP_OVERSCAN, Math.min(WORLD_HEIGHT, projectile.y));
            projectile = null;
            switchTurn();
            return;
        }

        playOneShot(impactGroundSound, sfxCue.impactGround);
        const blastPower = getProjectileMultiplier('blastPowerMultiplier', 1);
        const platformBreak = getProjectileMultiplier('platformBreakMultiplier', 1);
        createExplosion(projectile.x, projectile.y, blastPower);
        createPlatformCrater(projectile.x, projectile.y, platformBreak, projectile.renderAngle);
        checkHit(projectile.x, projectile.y);
        game.cameraHoldX = Math.max(0, Math.min(WORLD_WIDTH, projectile.x));
        game.cameraHoldY = Math.max(-CAMERA_TOP_OVERSCAN, Math.min(WORLD_HEIGHT, projectile.y));
        projectile = null;
        switchTurn();
        return;
    }

    // Check terrain collision
    const groundY = getTerrainHeight(projectile.x);
    if (projectile.y >= groundY) {
        if (projectile.behavior === 'sticky') {
            queueStickyMineFromProjectile(projectile.x, groundY, 'ground');
            game.cameraHoldX = Math.max(0, Math.min(WORLD_WIDTH, projectile.x));
            game.cameraHoldY = Math.max(-CAMERA_TOP_OVERSCAN, Math.min(WORLD_HEIGHT, groundY));
            projectile = null;
            switchTurn();
            return;
        }

        playOneShot(impactGroundSound, sfxCue.impactGround);
        const blastPower = getProjectileMultiplier('blastPowerMultiplier', 1);
        const groundBreak = getProjectileMultiplier('groundBreakMultiplier', 1);
        createExplosion(projectile.x, groundY, blastPower);
        createCrater(projectile.x, groundY, groundBreak, projectile.renderAngle);
        checkHit(projectile.x, groundY);
        game.cameraHoldX = Math.max(0, Math.min(WORLD_WIDTH, projectile.x));
        game.cameraHoldY = Math.max(-CAMERA_TOP_OVERSCAN, Math.min(WORLD_HEIGHT, groundY));
        projectile = null;
        switchTurn();
        return;
    }

    // Check player collision
    if (isOnlineMultiParticipantCombat()) {
        let hitState = null;
        const attackerUid = online.combat.currentTurnUid;
        for (const uid of (online.combat.turnOrder || [])) {
            if (uid === attackerUid) {
                continue;
            }
            const state = online.combat.playerStates[uid];
            if (!state || !state.alive) {
                continue;
            }
            if (Math.hypot(projectile.x - state.x, projectile.y - state.y) < getProjectilePlayerHitRadius()) {
                hitState = state;
                break;
            }
        }

        if (hitState) {
            playOneShot(impactVehicleSound, sfxCue.impactVehicle);
            const damage = getProjectileDirectHitDamage();
            hitState.health = Math.max(0, hitState.health - damage);
            addEnergyByUid(attackerUid, ENERGY_GAIN_ON_HIT);
            addEnergyByUid(hitState.uid, ENERGY_GAIN_ON_HIT_TAKEN);

            const hitSeat = online.combat.seatUids[1] === hitState.uid
                ? 1
                : (online.combat.seatUids[2] === hitState.uid ? 2 : 0);
            if (hitSeat) {
                const checkPlayer = hitSeat === 1 ? player1 : player2;
                checkPlayer.health = hitState.health;
                const knockbackDir = Math.sign(checkPlayer.x - projectile.x);
                checkPlayer.vx = knockbackDir * 3;
                checkPlayer.vy -= 2;
                checkPlayer.shake = 15;
            }

            game.cameraShake = 12;
            createExplosion(projectile.x, projectile.y, getProjectileMultiplier('blastPowerMultiplier', 1));
            game.cameraHoldX = Math.max(0, Math.min(WORLD_WIDTH, projectile.x));
            game.cameraHoldY = Math.max(-CAMERA_TOP_OVERSCAN, Math.min(WORLD_HEIGHT, projectile.y));
            projectile = null;

            if (hitState.health <= 0) {
                hitState.alive = false;
                hitState.health = 0;
                triggerDeathFade(hitState);
                applySeatPlayerStateFromCombatState(hitState);
                if (getAliveCountBySide(normalizeTeamSide(hitState.side)) === 0) {
                    const winnerSide = oppositeTeamSide(normalizeTeamSide(hitState.side));
                    endGame(winnerSide === 'left' ? 1 : 2);
                } else {
                    switchTurn();
                }
            } else {
                switchTurn();
            }
            return;
        }
    } else {
        const checkPlayer = game.currentPlayer === 1 ? player2 : player1;
        const dx = projectile.x - checkPlayer.x;
        const dy = projectile.y - checkPlayer.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < getProjectilePlayerHitRadius()) {
            playOneShot(impactVehicleSound, sfxCue.impactVehicle);
            const damage = getProjectileDirectHitDamage();
            checkPlayer.health = Math.max(0, checkPlayer.health - damage);
            addEnergyToPlayer(game.currentPlayer === 1 ? player1 : player2, ENERGY_GAIN_ON_HIT);
            addEnergyToPlayer(checkPlayer, ENERGY_GAIN_ON_HIT_TAKEN);

            // Apply knockback effect - push away from projectile
            const knockbackDir = Math.sign(checkPlayer.x - projectile.x);
            checkPlayer.vx = knockbackDir * 3; // Horizontal knockback
            checkPlayer.vy -= 2; // Upward knockback

            // Trigger character shake
            checkPlayer.shake = 15;

            // Trigger camera shake
            game.cameraShake = 12;

            createExplosion(projectile.x, projectile.y, getProjectileMultiplier('blastPowerMultiplier', 1));
            game.cameraHoldX = Math.max(0, Math.min(WORLD_WIDTH, projectile.x));
            game.cameraHoldY = Math.max(-CAMERA_TOP_OVERSCAN, Math.min(WORLD_HEIGHT, projectile.y));
            projectile = null;

            if (checkPlayer.health <= 0) {
                triggerDeathFade(checkPlayer);
                endGame(game.currentPlayer);
            } else {
                switchTurn();
            }
            return;
        }
    }

    // Check boundaries
    if (projectile.x < 0 || projectile.x > WORLD_WIDTH || projectile.y > WORLD_HEIGHT) {
        game.cameraHoldX = Math.max(0, Math.min(WORLD_WIDTH, projectile.x));
        game.cameraHoldY = Math.max(-CAMERA_TOP_OVERSCAN, Math.min(WORLD_HEIGHT, projectile.y));
        projectile = null;
        switchTurn();
    }
}

// Ground impacts below a rider's feet are already 40 px from their center.
// Keep full splash damage up to that distance, then taper toward the rim.
function applySoloBlast(x, y, source) {
    const profile = source?.solo;
    const radius = profile?.range ?? 60 * (source?.blastPowerMultiplier ?? 1);
    const peak = profile?.splash ?? 10 * (source?.damageMultiplier ?? 1);
    const shooter = source?.ownerPlayer === 1 ? player1 : source?.ownerPlayer === 2 ? player2 : null;
    let hit = false;
    for (const target of [player1, player2]) {
        const distance = Math.hypot(target.x - x, target.y - y);
        if (distance >= radius) continue;
        hit = true;
        const falloff = profile ? Math.max(0, (distance - 40) / (radius - 40)) : 0;
        const damage = getDamageWithModifiers(Math.round(peak * (1 - 0.75 * falloff)));
        target.health = Math.max(0, target.health - damage);
        if (target !== shooter) {
            addEnergyToPlayer(target, ENERGY_GAIN_ON_HIT_TAKEN);
            if (shooter) addEnergyToPlayer(shooter, ENERGY_GAIN_ON_HIT);
        }
        target.vx = Math.sign(target.x - x) * 2 * (1 - 0.75 * falloff);
        target.vy -= 1.25 * (1 - 0.75 * falloff);
        target.shake = 12;
        game.cameraShake = 10;
        if (target.health <= 0) {
            triggerDeathFade(target);
            endGame(target === player1 ? 2 : 1);
        }
    }
    if (hit) playOneShot(impactVehicleSound, sfxCue.impactVehicle);
}
