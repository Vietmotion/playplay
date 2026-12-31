const battleHud = {
    root: document.getElementById('battleHud'),
    name: document.getElementById('pilotName'),
    pass: document.getElementById('passButton'),
    sticky: document.getElementById('stickySlot'),
    ultimate: document.getElementById('ultimateSlot'),
    energy: document.querySelector('.energyTrack i'),
    power: document.querySelector('.powerDeck'),
    value: document.getElementById('powerValue'),
    gauges: [...document.querySelectorAll('#battleHud .gauge')].map(el => ({
        fill: el.querySelector('i'), value: el.querySelector('strong')
    }))
};

function canActFromHud() {
    return game.isRunning && !game.prematchScan.active && !game.endSlowMo &&
        !game.waitingForTurn && !projectile && isLocalTurnOwner();
}

function selectAmmo(ultimate) {
    if (!canActFromHud()) return;
    const player = game.currentPlayer === 1 ? player1 : player2;
    if (ultimate) {
        if (!isUltimateReady(player)) return;
        player.ultimateQueued = !player.ultimateQueued;
    } else {
        player.secondaryQueued = !player.secondaryQueued;
        if (player.secondaryQueued) player.ultimateQueued = false;
    }
    updateBattleHud();
}

battleHud.sticky.onclick = () => selectAmmo(false);
battleHud.ultimate.onclick = () => selectAmmo(true);
battleHud.pass.onclick = () => {
    if (!online.active && canActFromHud() && !player1.charging) {
        switchTurn();
        updateBattleHud();
    }
};

function updateGauge(gauge, value, max, label) {
    const ratio = Math.max(0, Math.min(1, value / Math.max(1, max)));
    const percent = Math.ceil(ratio * 100);
    const text = label === 'HP' ? Math.ceil(value) + ' / ' + max : percent + '%';
    if (gauge.value.textContent === text) return;
    gauge.value.textContent = text;
    gauge.value.setAttribute('aria-label', label + ' ' + text);
    gauge.fill.style.width = ratio * 100 + '%';
}

function updateBattleHud() {
    const h = battleHud;
    const visible = game.isRunning || game.prematchScan.active;
    if (h.root.hidden !== !visible) h.root.hidden = !visible;
    if (!visible) return;
    const player = getHudFocusPlayer();
    const canAct = canActFromHud();
    const ready = isUltimateReady(player);
    const armed = ready && player.ultimateQueued;
    setHudText(h.name, getHudNameForPlayer(player));
    updateGauge(h.gauges[0], player.health, player.maxHealth, 'HP');
    updateGauge(h.gauges[1], player.fuel, player.maxFuel, 'Fuel');
    const power = player.charging ? Math.max(0, Math.min(100, player.power)) : 0;
    const level = power.toFixed(1) + '%';
    if (h.power.style.getPropertyValue('--level') !== level) {
        h.power.style.setProperty('--level', level);
        setHudText(h.value, Math.round(power) + '%');
    }
    h.power.classList.toggle('charging', player.charging);
    const progress = Math.floor(getEnergyRatio(player) * 100);
    const state = [canAct, online.active, player.charging, player.secondaryQueued, armed, progress].join(':');
    if (state === h.lastState) return;
    h.lastState = state;
    h.pass.hidden = online.active;
    h.pass.disabled = !canAct || player.charging;
    h.sticky.disabled = !canAct;
    h.ultimate.disabled = !canAct || !ready;
    h.sticky.setAttribute('aria-pressed', String(Boolean(player.secondaryQueued && !armed)));
    h.ultimate.setAttribute('aria-pressed', String(Boolean(armed)));
    h.ultimate.classList.toggle('charged', ready);
    h.energy.style.width = progress + '%';
    h.ultimate.title = ready ? 'Ultimate ready (E)' : 'Energy ' + progress + '%';
}
