// Input handling
const keys = {};
const aimInput = {
    upHeld: false,
    downHeld: false,
    upStartedAt: 0,
    downStartedAt: 0,
    lastUpStepAt: 0,
    lastDownStepAt: 0,
    repeatDelayMs: 180,
    repeatIntervalMs: 50
};

function clearLocalInput() {
    for (const key of Object.keys(keys)) delete keys[key];
    resetAimInput();
    if (chargeInput.owner === 1 && !online.active) {
        player1.charging = false;
        player1.power = 0;
        chargeInput.releaseQueued = false;
        chargeInput.owner = null;
        setChargingSoundActive(false);
    }
    if (!online.active) setEngineSoundMoving(false);
}

window.addEventListener('blur', clearLocalInput);
document.addEventListener('visibilitychange', () => {
    soloClock.reset();
    if (document.hidden) clearLocalInput();
});

function resetAimInput() {
    aimInput.upHeld = false;
    aimInput.downHeld = false;
    aimInput.upStartedAt = 0;
    aimInput.downStartedAt = 0;
    aimInput.lastUpStepAt = 0;
    aimInput.lastDownStepAt = 0;
}

function applyAimStep(player, direction) {
    const isUp = direction === 'up';
    const delta = player.aimFacing === -1
        ? (isUp ? -1 : 1)
        : (isUp ? 1 : -1);
    player.angle = clampPlayerLocalAngle(player, player.angle + delta);
}

function updateAimInput(player, canControlCurrentTurn) {
    if (!canControlCurrentTurn || game.waitingForTurn || game.endSlowMo || keys['ArrowLeft'] || keys['ArrowRight']) {
        return;
    }

    const now = gameplayNow();

    if (aimInput.upHeld && !aimInput.downHeld) {
        if (aimInput.upStartedAt === 0) {
            aimInput.upStartedAt = now;
            aimInput.lastUpStepAt = now;
            applyAimStep(player, 'up');
        } else if (now - aimInput.upStartedAt >= aimInput.repeatDelayMs
            && now - aimInput.lastUpStepAt >= aimInput.repeatIntervalMs) {
            applyAimStep(player, 'up');
            aimInput.lastUpStepAt = now;
        }
    }

    if (aimInput.downHeld && !aimInput.upHeld) {
        if (aimInput.downStartedAt === 0) {
            aimInput.downStartedAt = now;
            aimInput.lastDownStepAt = now;
            applyAimStep(player, 'down');
        } else if (now - aimInput.downStartedAt >= aimInput.repeatDelayMs
            && now - aimInput.lastDownStepAt >= aimInput.repeatIntervalMs) {
            applyAimStep(player, 'down');
            aimInput.lastDownStepAt = now;
        }
    }
}

const chargeInput = {
    releaseQueued: false,
    owner: null
};

function isSpaceKey(event) {
    return event.code === 'Space' || event.key === ' ' || event.key === 'Space' || event.key === 'Spacebar';
}

function isUltimateKey(event) {
    return event.code === 'KeyE' || event.key === 'e' || event.key === 'E';
}
function isSecondaryWeaponKey(event) {
    return event.code === 'KeyW' || event.key === 'w' || event.key === 'W';
}

window.addEventListener('keydown', (e) => {
    if (!game.isRunning) return;
    if (e.repeat && !online.active) {
        if (isSpaceKey(e) || e.key.startsWith('Arrow')) e.preventDefault();
        return;
    }
    keys[e.key] = true;

    // Prevent default browser scrolling for arrow keys
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
    }

    if (e.key === 'ArrowUp' && !aimInput.upHeld) {
        aimInput.upHeld = true;
        aimInput.upStartedAt = 0;
        aimInput.lastUpStepAt = 0;
    }

    if (e.key === 'ArrowDown' && !aimInput.downHeld) {
        aimInput.downHeld = true;
        aimInput.downStartedAt = 0;
        aimInput.lastDownStepAt = 0;
    }

    if (isSpaceKey(e) && game.isRunning && !projectile) {
        e.preventDefault();
        const canControlTurn = isLocalTurnOwner();
        if (!canControlTurn || game.waitingForTurn || game.endSlowMo) {
            return;
        }
        const currentPlayerObj = game.currentPlayer === 1 ? player1 : player2;
        if (!currentPlayerObj.charging && currentPlayerObj.power < 100) {
            currentPlayerObj.charging = true;
            chargeInput.owner = game.currentPlayer;
            chargeInput.releaseQueued = false;
            setChargingSoundActive(true);
        }
    }

    if (isUltimateKey(e) || isSecondaryWeaponKey(e)) {
        e.preventDefault();
        selectAmmo(isUltimateKey(e));
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
    if (!game.isRunning) return;

    // Prevent default browser scrolling for arrow keys
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
    }

    if (e.key === 'ArrowUp') {
        aimInput.upHeld = false;
        aimInput.upStartedAt = 0;
        aimInput.lastUpStepAt = 0;
    }

    if (e.key === 'ArrowDown') {
        aimInput.downHeld = false;
        aimInput.downStartedAt = 0;
        aimInput.lastDownStepAt = 0;
    }

    if (isSpaceKey(e) && game.isRunning) {
        e.preventDefault();
        const canControlTurn = isLocalTurnOwner();
        if (!canControlTurn || game.waitingForTurn || game.endSlowMo) {
            return;
        }
        const currentPlayerObj = game.currentPlayer === 1 ? player1 : player2;
        if (currentPlayerObj.charging) {
            chargeInput.releaseQueued = true;
        }
    }
});

function moveFromKeyboard(player, opponent) {
    const direction = Number(!!keys.ArrowRight) - Number(!!keys.ArrowLeft);
    if (!direction) return;
    setPlayerFacing(player, direction);
    const nextX = player.x + direction * 1.2;
    if (nextX <= 50 || nextX >= WORLD_WIDTH - 50 || Math.abs(nextX - opponent.x) <= 100) return;
    player.x = nextX;
    const surface = getSurfaceBelowY(nextX, player.y + 40 - SURFACE_SNAP_GRACE);
    // Gravity smooths body tilt for both riders. Use the raw slope only for fuel.
    const uphill = direction * surface.slope < 0;
    player.fuel = Math.max(0, player.fuel - (uphill ? 3 : 1.5));
}
