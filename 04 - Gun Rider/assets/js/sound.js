function createAudioElement(name, loop = false, volume = 1) {
    const audio = new Audio();
    audio.loop = loop;
    audio.volume = volume;
    audio.preload = 'auto';
    if (name === 'bgm' || name === 'killingTimeBgm') return audio;
    const source = window.gunRiderAudioSources?.[name];
    if (source) {
        audio.addEventListener('error', () => {
            console.warn(`Gun Rider could not load bundled sound "${name}":`, audio.error);
        });
        audio.src = source;
    } else {
        console.warn(`Gun Rider is missing bundled sound "${name}".`);
    }
    return audio;
}

const engineSound = createAudioElement('engine', true, 0.35);
const chargingSound = createAudioElement('charging', true, 0.14);
const shotSound = createAudioElement('shot', false, 0.55);
const impactVehicleSound = createAudioElement('impactVehicle', false, 0.72);
const impactGroundSound = createAudioElement('impactGround', false, 0.5);
const windShiftSound = createAudioElement('windShift', false, 0.55);
const switchTurnSound = createAudioElement('switchTurn', false, 0.52);
const matchEndSound = createAudioElement('matchEnd', false, 0.62);
const bgmSound = createAudioElement('bgm', true, 0.25);
const killingTimeBgmSound = createAudioElement('killingTimeBgm', true, 0.27);
const mapScanBgmSound = createAudioElement('mapScanBgm', true, 0.38);
let gameplayBgmMode = 'off';

let chargingSoundActive = false;

const sfxCue = {
    shot: 0,
    impactVehicle: 0,
    impactGround: 0,
    switchTurn: 0,
    matchEnd: 0
};

let soundUnlocked = false;
let mapScanBgmRetryAt = 0;
const previousVehicleX = {
    p1: 0,
    p2: 0
};

function fadeAudioVolume(sound, targetVolume, durationMs = 700, stopAtZero = false) {
    if (sound.__fadeRaf) {
        cancelAnimationFrame(sound.__fadeRaf);
        sound.__fadeRaf = null;
    }

    const startVolume = sound.volume;
    const startTime = performance.now();

    if (targetVolume > 0 && sound.paused) {
        sound.play().catch(() => {});
    }

    const tick = (now) => {
        const t = Math.min(1, (now - startTime) / Math.max(1, durationMs));
        sound.volume = startVolume + (targetVolume - startVolume) * t;

        if (t < 1) {
            sound.__fadeRaf = requestAnimationFrame(tick);
            return;
        }

        sound.__fadeRaf = null;
        sound.volume = targetVolume;

        if (stopAtZero && targetVolume <= 0.001) {
            sound.pause();
            sound.currentTime = 0;
        }
    };

    sound.__fadeRaf = requestAnimationFrame(tick);
}

function tryPlayMapScanBgm(force = false) {
    if (!soundUnlocked || !game.prematchScan.active) {
        return;
    }
    if (!mapScanBgmSound.paused) {
        return;
    }
    const now = performance.now();
    if (!force && now < mapScanBgmRetryAt) {
        return;
    }
    mapScanBgmRetryAt = now + 500;
    mapScanBgmSound.play().catch(() => {});
}

function unlockSounds() {
    soundUnlocked = true;
}

function playOneShot(sound, cueStart = 0) {
    if (!soundUnlocked || !game.isRunning || game.endSlowMo) {
        return;
    }

    try {
        sound.pause();
        sound.currentTime = Math.max(0, cueStart);
        sound.play().catch(() => {});
    } catch (error) {
        // Ignore transient playback errors.
    }
}

function setEngineSoundMoving(isMoving) {
    if (!soundUnlocked || !game.isRunning || game.endSlowMo) {
        if (!engineSound.paused) {
            engineSound.pause();
        }
        return;
    }

    if (isMoving) {
        if (engineSound.paused) {
            engineSound.play().catch(() => {});
        }
    } else if (!engineSound.paused) {
        engineSound.pause();
    }
}

function updateEngineSound() {
    const p1Moved = Math.abs(player1.x - previousVehicleX.p1) > 0.08;
    const p2Moved = Math.abs(player2.x - previousVehicleX.p2) > 0.08;
    setEngineSoundMoving(p1Moved || p2Moved);
    previousVehicleX.p1 = player1.x;
    previousVehicleX.p2 = player2.x;
}

function setChargingSoundActive(active) {
    if (!soundUnlocked || !game.isRunning || game.endSlowMo) {
        if (!chargingSound.paused) {
            chargingSound.pause();
            chargingSound.currentTime = 0;
        }
        chargingSound.playbackRate = 1;
        chargingSoundActive = false;
        return;
    }

    if (active && !chargingSoundActive) {
        chargingSoundActive = true;
        chargingSound.playbackRate = 0.72;
        chargingSound.currentTime = 0;
        chargingSound.play().catch(() => {});
    } else if (!active && chargingSoundActive) {
        chargingSoundActive = false;
        chargingSound.pause();
        chargingSound.currentTime = 0;
        chargingSound.playbackRate = 1;
    }
}

function updateChargingSound() {
    const isAnyPlayerCharging = (player1.charging || player2.charging) && !projectile;
    if (isAnyPlayerCharging !== chargingSoundActive) {
        setChargingSoundActive(isAnyPlayerCharging);
    }
}

function setGameplayBgmMode(mode) {
    if (!soundUnlocked || !bgmSound.src || gameplayBgmMode === mode) {
        return;
    }

    gameplayBgmMode = mode;

    if (mode === 'normal') {
        if (bgmSound.paused) {
            bgmSound.currentTime = 0;
            bgmSound.volume = 0;
            bgmSound.play().catch(() => {});
        }
        fadeAudioVolume(bgmSound, 0.25, 700, false);
        fadeAudioVolume(killingTimeBgmSound, 0, 500, true);
        return;
    }

    if (mode === 'killing-time') {
        if (killingTimeBgmSound.paused) {
            killingTimeBgmSound.currentTime = 0;
            killingTimeBgmSound.volume = 0;
            killingTimeBgmSound.play().catch(() => {});
        }
        fadeAudioVolume(killingTimeBgmSound, 0.27, 700, false);
        fadeAudioVolume(bgmSound, 0, 500, true);
        return;
    }

    fadeAudioVolume(bgmSound, 0, 280, true);
    fadeAudioVolume(killingTimeBgmSound, 0, 280, true);
}

function updateBGM() {
    if (!soundUnlocked) return;

    if (!game.isRunning || game.endSlowMo) {
        setGameplayBgmMode('off');
        return;
    }

    setGameplayBgmMode(killingTime.active ? 'killing-time' : 'normal');
}

let musicRequest = null;

// Keep the scan cue available immediately. Longer tracks load on entering setup.
function loadMusic() {
    if (musicRequest) return musicRequest;
    musicRequest = new Promise(resolve => {
        const script = document.createElement('script');
        script.src = 'assets/js/gunrider-music.js?v=solo-1';
        script.onload = () => {
            bgmSound.src = window.gunRiderMusic.bgm;
            killingTimeBgmSound.src = window.gunRiderMusic.killingTimeBgm;
            if (game.isRunning && !game.endSlowMo) {
                gameplayBgmMode = 'off';
                updateBGM();
            }
            resolve(true);
        };
        script.onerror = () => {
            musicRequest = null;
            script.remove();
            console.warn('Music unavailable. Continuing without background music.');
            resolve(false);
        };
        document.head.append(script);
    });
    return musicRequest;
}
