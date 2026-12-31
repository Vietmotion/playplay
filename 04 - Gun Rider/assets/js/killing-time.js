function getDamageWithModifiers(baseDamage) {
    if (killingTime.activeEffects.doubleDamage) {
        return baseDamage * 2;
    }
    return baseDamage;
}

function showKillingTimeAnnouncement(text, durationMs = 2300) {
    killingTime.popupText = text;
    killingTime.popupUntilMs = gameplayNow() + durationMs;
}

function activateKillingTimeNow(nowMs = gameplayNow()) {
    if (killingTime.active) {
        return;
    }
    killingTime.active = true;
    killingTime.startedAtMs = nowMs;
    killingTime.nextEffectAtMs = nowMs + 1300;
    setGameplayBgmMode('killing-time');
    showKillingTimeAnnouncement('KILLING TIME', 2600);
}

function resetKillingTime() {
    killingTime.active = false;
    killingTime.startedAtMs = 0;
    killingTime.nextEffectAtMs = 0;
    killingTime.availableEffects = ['doubleDamage', 'meteors', 'risingWater', 'rapidTurns'];
    killingTime.activeEffects.doubleDamage = false;
    killingTime.activeEffects.meteors = false;
    killingTime.activeEffects.risingWater = false;
    killingTime.activeEffects.rapidTurns = false;
    killingTime.meteorSpawnAtMs = 0;
    killingTime.meteors = [];
    killingTime.waterRisePx = 0;
    killingTime.popupText = '';
    killingTime.popupUntilMs = 0;
    WATER_LEVEL = BASE_WATER_LEVEL;
    if (game.isRunning && !game.endSlowMo) {
        setGameplayBgmMode('normal');
    }
}

function activateRandomKillingTimeEffect(nowMs) {
    if (killingTime.availableEffects.length === 0) {
        return;
    }

    const pickIndex = Math.floor(Math.random() * killingTime.availableEffects.length);
    const effectKey = killingTime.availableEffects.splice(pickIndex, 1)[0];
    killingTime.activeEffects[effectKey] = true;

    if (effectKey === 'doubleDamage') {
        showKillingTimeAnnouncement('DOUBLE DAMAGE', 2200);
    } else if (effectKey === 'meteors') {
        killingTime.meteorSpawnAtMs = nowMs + 1200;
        showKillingTimeAnnouncement('METEOR SHOWER', 2200);
    } else if (effectKey === 'risingWater') {
        showKillingTimeAnnouncement('RISING WATER', 2200);
    } else if (effectKey === 'rapidTurns') {
        game.maxTurnTime = 8;
        game.turnTimeLeft = Math.min(game.turnTimeLeft, game.maxTurnTime);
        showKillingTimeAnnouncement('RAPID TURNS', 2200);
    }
}

function spawnMeteor() {
    const radius = 10 + Math.random() * 7;
    const x = 40 + Math.random() * (WORLD_WIDTH - 80);
    const speed = 5.2 + Math.random() * 2.6;
    killingTime.meteors.push({
        x,
        y: -70,
        vx: (Math.random() - 0.5) * 1.1,
        vy: speed,
        radius,
        damage: 14 + Math.random() * 10,
        glow: 1 + Math.random() * 0.6
    });
}

function updateMeteors(dt = 1) {
    if (!killingTime.activeEffects.meteors) {
        return;
    }

    for (let i = killingTime.meteors.length - 1; i >= 0; i--) {
        const meteor = killingTime.meteors[i];
        const previousY = meteor.y;
        meteor.vy += 0.06 * dt;
        meteor.x += meteor.vx * dt;
        meteor.y += meteor.vy * dt;

        const hitP1 = Math.hypot(meteor.x - player1.x, meteor.y - (player1.y - 8)) <= meteor.radius + 18;
        const hitP2 = Math.hypot(meteor.x - player2.x, meteor.y - (player2.y - 8)) <= meteor.radius + 18;

        if (hitP1 || hitP2) {
            const target = hitP1 ? player1 : player2;
            const winnerIfDead = target === player1 ? 2 : 1;
            const damage = getDamageWithModifiers(meteor.damage);
            target.health = Math.max(0, target.health - damage);
            target.vx += Math.sign(target.x - meteor.x || 1) * 3.2;
            target.vy -= 2.4;
            target.shake = 16;
            game.cameraShake = 14;
            createExplosion(meteor.x, meteor.y);
            playOneShot(impactVehicleSound, sfxCue.impactVehicle);
            killingTime.meteors.splice(i, 1);
            if (target.health <= 0) {
                endGame(winnerIfDead);
            }
            continue;
        }

        // Use top-most surface so flying islands are treated as ground for meteors.
        const surface = getSurfaceBelowY(meteor.x, -100000);
        const hitSurface = previousY <= surface.y && meteor.y >= surface.y;
        const hitWater = meteor.y >= WATER_LEVEL;

        if (hitSurface || hitWater) {
            const impactY = hitSurface ? surface.y : WATER_LEVEL;
            createExplosion(meteor.x, impactY);
            if (hitSurface && surface.source === 'ground') {
                createCrater(meteor.x, impactY);
            }
            if (hitSurface && surface.source === 'platform') {
                createPlatformCrater(meteor.x, impactY);
            }
            checkHit(meteor.x, impactY, null);
            playOneShot(impactGroundSound, sfxCue.impactGround);
            killingTime.meteors.splice(i, 1);
            continue;
        }

        if (meteor.y > WORLD_HEIGHT + 140 || meteor.x < -120 || meteor.x > WORLD_WIDTH + 120) {
            killingTime.meteors.splice(i, 1);
        }
    }
}

function updateKillingTime(dt = 1) {
    if (!game.isRunning || game.endSlowMo) {
        return;
    }

    const nowMs = gameplayNow();
    game.matchElapsedMs = Math.max(0, nowMs - game.matchStartedAtMs);

    if (!killingTime.active && game.matchElapsedMs >= killingTime.triggerAtMs) {
        activateKillingTimeNow(nowMs);
    }

    if (killingTime.active && nowMs >= killingTime.nextEffectAtMs) {
        activateRandomKillingTimeEffect(nowMs);
        killingTime.nextEffectAtMs = nowMs + killingTime.effectIntervalMs;
    }

    if (killingTime.activeEffects.risingWater) {
        const seconds = dt / 60;
        killingTime.waterRisePx += killingTime.waterRiseRatePerSec * seconds;
        WATER_LEVEL = Math.max(100, BASE_WATER_LEVEL - killingTime.waterRisePx);
    } else {
        WATER_LEVEL = BASE_WATER_LEVEL;
    }

    if (killingTime.activeEffects.meteors) {
        if (nowMs >= killingTime.meteorSpawnAtMs) {
            spawnMeteor();
            killingTime.meteorSpawnAtMs = nowMs + 1800 + Math.random() * 2400;
        }
        updateMeteors(dt);
    } else {
        killingTime.meteors.length = 0;
    }
}
