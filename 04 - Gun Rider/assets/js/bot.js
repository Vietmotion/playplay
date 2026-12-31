function simulateBotShotError(actor, target, localAngle, power, effectiveWind) {
    const launchPower = power / 3.8;
    const worldAngle = localAngle + actor.groundAngle;
    const angleRad = (worldAngle * Math.PI) / 180;
    let x = actor.x;
    let y = actor.y - 20;
    let vx = Math.cos(angleRad) * launchPower;
    let vy = -Math.sin(angleRad) * launchPower;
    let bestDistanceSq = Infinity;

    for (let step = 0; step < 180; step++) {
        vy += 0.5;
        vx += effectiveWind * 0.015;
        x += vx;
        y += vy;

        const dx = x - target.x;
        const dy = y - (target.y - 20);
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq < bestDistanceSq) {
            bestDistanceSq = distanceSq;
        }

        if (x < -80 || x > WORLD_WIDTH + 80 || y > WORLD_HEIGHT + 80) {
            break;
        }
    }

    return bestDistanceSq;
}

// Bot AI
function botCalculateMove(context = getBotTurnActors()) {
    if (!context) {
        return;
    }
    const actor = context.actor;
    const target = context.target;

    // Decide on target position (move closer or find better ground)
    const distanceToEnemy = Math.abs(actor.x - target.x);

    // Try to get to optimal range (350-550 pixels away)
    if (distanceToEnemy > 600) {
        game.botTargetX = actor.x + (target.x > actor.x ? 120 : -120) + (Math.random() - 0.5) * 60;
    } else if (distanceToEnemy < 300) {
        game.botTargetX = actor.x + (target.x > actor.x ? -90 : 90) + (Math.random() - 0.5) * 70;
    } else {
        game.botTargetX = actor.x + (Math.random() - 0.5) * 70;
    }

    // Keep within bounds
    game.botTargetX = Math.max(150, Math.min(WORLD_WIDTH - 150, game.botTargetX));

    // Calculate angle and power to hit current target
    const dx = target.x - actor.x;
    const dy = target.y - actor.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    setPlayerFacingWithoutMirroring(actor, dx >= 0 ? 1 : -1);

    // Wind compensation (rough)
    const effectiveWind = getEffectiveWind();
    const baseWorldAngle = Math.atan2(-dy, dx) * 180 / Math.PI;
    const baseLocalAngle = clampPlayerLocalAngle(actor, baseWorldAngle - actor.groundAngle + effectiveWind * 0.08);
    const basePower = Math.max(40, Math.min(100, (distance / 7) + 28 + Math.abs(effectiveWind) * 0.2));

    let bestAngle = baseLocalAngle;
    let bestPower = basePower;
    let bestScore = Infinity;
    const angleOffsets = [-18, -12, -6, 0, 6, 12, 18];
    const powerOffsets = [-15, -10, -5, 0, 5, 10, 15];

    for (const angleOffset of angleOffsets) {
        const candidateAngle = clampPlayerLocalAngle(actor, baseLocalAngle + angleOffset);
        for (const powerOffset of powerOffsets) {
            const candidatePower = Math.max(40, Math.min(100, basePower + powerOffset));
            const score = simulateBotShotError(actor, target, candidateAngle, candidatePower, effectiveWind);
            if (score < bestScore) {
                bestScore = score;
                bestAngle = candidateAngle;
                bestPower = candidatePower;
            }
        }
    }

    game.botCalculatedAngle = bestAngle;
    game.botCalculatedPower = bestPower;
}

function updateBot(dt = 1) {
    const context = getBotTurnActors();
    if (!game.botThinking || !context) return;

    const actor = context.actor;
    const target = context.target;

    game.botMoveTimer++;

    // Phase 1: Move to target position (first 60 frames)
    if (game.botMoveTimer < 60 && actor.fuel > 0) {
        const diff = game.botTargetX - actor.x;
        if (Math.abs(diff) > 5) {
            const moveDirection = diff > 0 ? 1 : -1;
            setPlayerFacingWithoutMirroring(actor, moveDirection);
            const newX = actor.x + moveDirection * 3;

            // Check bounds and distance to current target
            if (newX > 50 && newX < WORLD_WIDTH - 50 && Math.abs(newX - target.x) > 100) {
                actor.x = newX;
                // Don't snap Y, let gravity handle it
                actor.fuel = Math.max(0, actor.fuel - 2);
            } else {
                game.botMoveTimer = 60; // Skip to next phase if can't move
            }
        }
    }

    // Phase 2: Adjust angle (frames 60-90)
    if (game.botMoveTimer >= 60 && game.botMoveTimer < 90) {
        if (game.botMoveTimer === 60) {
            botCalculateMove(context);
        }
        setPlayerFacingWithoutMirroring(actor, target.x >= actor.x ? 1 : -1);
        const angleDiff = game.botCalculatedAngle - actor.angle;
        if (Math.abs(angleDiff) > 2) {
            actor.angle += angleDiff > 0 ? 2 : -2;
            actor.angle = clampPlayerLocalAngle(actor, actor.angle);
        }
    }

    // Phase 3: Charge and fire (frames 90+)
    if (game.botMoveTimer >= 90) {
        if (!actor.charging) {
            actor.charging = true;
            actor.power = 0;
        }

        if (actor.power < game.botCalculatedPower) {
            actor.power = Math.min(game.botCalculatedPower, actor.power + CHARGE_RATE_PER_TICK * dt);
        } else {
            // Fire!
            fire(actor, { usesUltimate: isUltimateReady(actor) });
            actor.charging = false;
            game.botThinking = false;
        }
    }
}
