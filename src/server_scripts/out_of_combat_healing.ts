import type { $DamageType } from '@package/net/minecraft/world/damagesource';
import type { $Entity, $EntityType } from '@package/net/minecraft/world/entity';
import type { $ResourceKey_ } from '@package/net/minecraft/resources';
import type { $TagKey_ } from '@package/net/minecraft/tags';
import { EntityScanner } from '@common/entity_scan_helper';

(() => {
    const $Services = Java.loadClass('com.cartoonishvillain.incapacitated.platform.Services');

    const LAST_COMBAT_TICK_DATA_NAME = 'lustratio:last_damage_taken';
    const LAST_COMBAT_TICK_HEALING_THRESHOLD = 300;
    const OUT_OF_COMBAT_HEALING_DATA_NAME = 'lustratio:out_of_combat_healing';
    const OUT_OF_COMBAT_HEALING_START_DATA_NAME = 'lustratio:out_of_combat_healing_start';
    const OUT_OF_COMBAT_HEALING_CHANNEL = 'lustratio:out_of_combat_healing';

    const COMBAT_PROXIMITY_MAP: Partial<Record<$ResourceKey_<$EntityType<$Entity>>, number>> = {
        'cataclysm:the_harbinger': 64,
        'cataclysm:ignis': 64,
        'cataclysm:maledictus': 48,
        'cataclysm:netherite_monstrosity': 64,
        'minecraft:wither': 128,
        'minecraft:ender_dragon': 128
    }
    const MAX_PROXIMITY_DISTANCE = (() => {
        let proximityDistance = 0;
        for (let distance of Object.values(COMBAT_PROXIMITY_MAP)) {
            proximityDistance = Math.max(proximityDistance, distance)
        }

        return proximityDistance;
    })();

    PlayerEvents.tick(event => {
        const server = event.getServer();
        const currentTime = server.getOverworld().getTime();
        const player = event.getPlayer();

        if (player.isCreative() || player.isSpectator()) {
            // Don't heal players in Creative or Spectator mode.
            return;
        }

        if (player.isDeadOrDying()) {
            // Don't try to heal dead or dying players
            return;
        }

        const persistentData = player.getPersistentData();

        if ($Services.PLATFORM.getPlayerData(player).isIncapacitated()) {
            persistentData.putBoolean(OUT_OF_COMBAT_HEALING_DATA_NAME, false);
            persistentData.putLong(LAST_COMBAT_TICK_DATA_NAME, currentTime)
            return;
        }

        if (!player.isHurt()) {
            // NeoForge's LivingHealEvent still fires even when the player is at full health.
            // To avoid bugs with this, don't heal players at full health.
            return;
        }

        const playerPosition = player.position();
        // @ts-expect-error ProbeJS does not mark $Player as extending $Entity
        const nearbyEntities = EntityScanner.scanAroundEntityPosition(player, MAX_PROXIMITY_DISTANCE);

        for (let i = 0; i < nearbyEntities.size(); i++) {
            const entity = nearbyEntities.get(i);
            let entityType = entity.getType() as $ResourceKey_<$EntityType<$Entity>>;
            let proximityDistance = COMBAT_PROXIMITY_MAP[entityType];
            if (!proximityDistance) {
                continue;
            }

            let entityPosition = entity.position();
            let chessboardDistance = Math.max(
                Math.abs(playerPosition.x() - entityPosition.x()),
                Math.abs(playerPosition.y() - entityPosition.y()),
                Math.abs(playerPosition.z() - entityPosition.z())
            );

            if (chessboardDistance <= proximityDistance) {
                persistentData.putBoolean(OUT_OF_COMBAT_HEALING_DATA_NAME, false);
                persistentData.putLong(LAST_COMBAT_TICK_DATA_NAME, currentTime)
                return;
            }
        }

        if (persistentData.contains(LAST_COMBAT_TICK_DATA_NAME)) {
            let lastCurrentDamage = persistentData.getLong(LAST_COMBAT_TICK_DATA_NAME);
            if (currentTime - lastCurrentDamage < LAST_COMBAT_TICK_HEALING_THRESHOLD) {
                // Player took damage recently. Due to how powerful this healing is, this
                // should not be given to in-combat players.
                return;
            }
        }

        if (persistentData.getBoolean(OUT_OF_COMBAT_HEALING_DATA_NAME)) {
            return;
        }

        persistentData.putBoolean(OUT_OF_COMBAT_HEALING_DATA_NAME, true);
        persistentData.putLong(OUT_OF_COMBAT_HEALING_START_DATA_NAME, currentTime);
        // player.sendData(OUT_OF_COMBAT_HEALING_CHANNEL, { active: true });
    });

    PlayerEvents.tick((event) => {
        const player = event.getPlayer();
        const persistentData = player.getPersistentData();
        const currentTime = event.getServer().getOverworld().getTime();

        if (!persistentData.getBoolean(OUT_OF_COMBAT_HEALING_DATA_NAME)) {
            return;
        }

        const healStartTime = persistentData.getLong(OUT_OF_COMBAT_HEALING_START_DATA_NAME);
        const currentHealTime = currentTime - healStartTime;

        if (currentHealTime % 4 !== 0) {
            return;
        }

        player.heal(1);
        player.sendData('lustratio:heal_flash');

        if (!player.isHurt()) {
            persistentData.putBoolean(OUT_OF_COMBAT_HEALING_DATA_NAME, false);
            // player.sendData(OUT_OF_COMBAT_HEALING_CHANNEL, { active: false });
        }
    })

    const IGNORED_DAMAGE_TYPES: $ResourceKey_<$DamageType>[] = [
    ];

    const IGNORED_DAMAGE_TYPE_TAGS: $TagKey_<$DamageType>[] = [
    ];

    EntityEvents.afterHurt((event) => {
        const source = event.getSource();

        for (const damageType of IGNORED_DAMAGE_TYPES) {
            if (source.is(damageType)) {
                return;
            }
        }

        for (const damageTypeTag of IGNORED_DAMAGE_TYPE_TAGS) {
            if (source.is(damageTypeTag)) {
                return;
            }
        }

        const currentTime = event.getServer().getOverworld().getTime();

        const hurtEntity = event.getEntity();
        if (hurtEntity.isPlayer()) {
            hurtEntity.getPersistentData().putLong(LAST_COMBAT_TICK_DATA_NAME, currentTime);
            hurtEntity.getPersistentData().putBoolean(OUT_OF_COMBAT_HEALING_DATA_NAME, false);
            // hurtEntity.sendData(OUT_OF_COMBAT_HEALING_CHANNEL, { active: false });
        }

        const attacker = source.getActual();
        if (attacker && attacker.isPlayer()) {
            attacker.getPersistentData().putLong(LAST_COMBAT_TICK_DATA_NAME, currentTime);
            attacker.getPersistentData().putBoolean(OUT_OF_COMBAT_HEALING_DATA_NAME, false);
            // attacker.sendData(OUT_OF_COMBAT_HEALING_CHANNEL, { active: false });
        }
    });
})();
