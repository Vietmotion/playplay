const WEAPON_MODES = Object.freeze({
    PRIMARY: 'primary',
    SECONDARY: 'secondary',
    ULTIMATE: 'ultimate'
});

const VEHICLE_PROFILES = {
    catrket: {
        // Local aim arc for CatRket (slightly below horizon to below vertical).
        localAngleMin: -8,
        localAngleMax: 82
    },
    default: {
        localAngleMin: 10,
        localAngleMax: 170
    }
};

// Solo hit radii are independent of sprite size and terrain destruction.
const CATRKET_WEAPONS = {
    [WEAPON_MODES.PRIMARY]: {
        mode: WEAPON_MODES.PRIMARY,
        solo: { direct:30, hitRadius:30, splash:12, range:60 },
        spriteKey: 'projectile1',
        spriteDirection: -1,
        radiusMultiplier: 1,
        blastPowerMultiplier: 1,
        damageMultiplier: 1,
        groundBreakMultiplier: 1,
        platformBreakMultiplier: 1,
        behavior: 'direct'
    },
    [WEAPON_MODES.SECONDARY]: {
        mode: WEAPON_MODES.SECONDARY,
        solo: { direct:23, hitRadius:30, splash:18, range:82 },
        spriteKey: 'projectile2',
        spriteDirection: -1,
        spriteFlipY: false,
        radiusMultiplier: 1,
        blastPowerMultiplier: 1.2,
        damageMultiplier: 1.25,
        groundBreakMultiplier: 0.4,
        platformBreakMultiplier: 0.48,
        behavior: 'sticky',
        stickyDelayMs: 1000,
        stickyFlashHz: 11
    },
    [WEAPON_MODES.ULTIMATE]: {
        mode: WEAPON_MODES.ULTIMATE,
        solo: { direct:48, hitRadius:40, splash:26, range:100 },
        spriteKey: 'projectile3',
        spriteDirection: -1,
        spriteFlipY: false,
        radiusMultiplier: 2,
        blastPowerMultiplier: 1.9,
        damageMultiplier: 2,
        groundBreakMultiplier: 2,
        platformBreakMultiplier: 2,
        behavior: 'direct',
        requiresEnergy: true
    }
};

const DEFAULT_WEAPONS = {
    [WEAPON_MODES.PRIMARY]: {
        mode: WEAPON_MODES.PRIMARY,
        spriteKey: 'projectile1',
        radiusMultiplier: 1,
        blastPowerMultiplier: 1,
        damageMultiplier: 1,
        groundBreakMultiplier: 1,
        platformBreakMultiplier: 1,
        behavior: 'direct'
    },
    [WEAPON_MODES.SECONDARY]: {
        mode: WEAPON_MODES.SECONDARY,
        spriteKey: 'projectile2',
        radiusMultiplier: 1,
        blastPowerMultiplier: 1.1,
        damageMultiplier: 1.1,
        groundBreakMultiplier: 0.9,
        platformBreakMultiplier: 0.9,
        behavior: 'direct'
    },
    [WEAPON_MODES.ULTIMATE]: {
        mode: WEAPON_MODES.ULTIMATE,
        spriteKey: 'projectile3',
        radiusMultiplier: 1.5,
        blastPowerMultiplier: 1.5,
        damageMultiplier: 1.5,
        groundBreakMultiplier: 1.5,
        platformBreakMultiplier: 1.5,
        behavior: 'direct',
        requiresEnergy: true
    }
};

function getWeaponLoadoutForPlayer(player) {
    return player?.vehicleType?.trim().toLowerCase() === 'catrket' ? CATRKET_WEAPONS : DEFAULT_WEAPONS;
}

// Measured from the original composite. Offsets are shared by rendering and collision.
const MAP_BANHKEO = {
    layers: {
        bg: 'map/map1-banhkeo/BG-banhkeo.png',
        cloud: 'map/map1-banhkeo/cloud.png',
        main: 'map/map1-banhkeo/island-main.png',
        fly1: 'map/map1-banhkeo/island-fly-1.png',
        fly2: 'map/map1-banhkeo/island-fly-2.png'
    },
    defaults: {
        main: { x: 105, y: 338 },
        fly1: { x: 389, y: 199 },
        fly2: { x: 1409, y: 97 },
        cloud: { x: 0, y: 520 }
    }
};
