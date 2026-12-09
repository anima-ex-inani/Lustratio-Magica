import type { $CompoundTag } from "@package/net/minecraft/nbt";

import type { $Ignis_Entity } from "@package/com/github/L_Ender/cataclysm/entity/AnimationMonster/BossMonsters";
import type { $UUID, $UUID_ } from "@package/java/util";
import type { $ServerPlayer } from "@package/net/minecraft/server/level";

import { EntityScanner } from "@common/entity_scan_helper";

(() => {
    const $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag');
    const $EntityTickEvent$Post = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Post');
    const $UUID = Java.loadClass('java.util.UUID');
    const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');
    const $DamageTypes = Java.loadClass('net.minecraft.world.damagesource.DamageTypes');

    const IGNIS_DEFEATED_ONCE_DATA_NAME = 'lustratio:ignis_defeated_once';
    const IGNIS_MASTERY_TRACKER = 'lustratio:mastery/ignis';
    const MULTIPLAYER_SCALING_FACTOR = 'lustratio:multiplayer_scaling_factor';
    const MASTERY_ALERT_CHANNEL = 'lustratio:mastery_alerts';
    const MASTERY_DROP_TEAM_NAME = 'lustratio_mastery_drop';

    const NO_THIRD_PARTY_ADVANCEMENT_RESOURCE_NAME = $ResourceLocation.fromNamespaceAndPath('lustratio', 'mastery/ignis_no_third_party');
    const LOW_DAMAGE_TAKEN_ADVANCEMENT_RESOURCE_NAME = $ResourceLocation.fromNamespaceAndPath('lustratio', 'mastery/ignis_low_damage_taken');

    class IgnisMasteryTracker {
        private static VALID_MASTERY_KEY = 'valid_mastery';
        private static DAMAGE_DEALT_KEY = 'damage_dealt';
        private static ATTACKED_BY_THIRD_PARTY_KEY = 'attacked_by_third_party';
        private static THIRD_PARTY_DAMAGE_LENIENCY_TIMER_KEY = 'third_party_damage_leniency_timer';
        private static TARGET_FOR_LENIENCY_CHECK = 'target_for_leniency_check';
        private static LOW_DAMAGE_FAILURE_ALERTED = 'low_damage_failure_alerted';
        private static NO_THIRD_PARTY_FAILURE_ALERTED = 'no_third_party_failure_alerted';

        private internalTag: $CompoundTag;

        /** Whether this Ignis is a source of mastery advancements */
        get validMastery(): boolean {
            return this.internalTag.getBoolean(IgnisMasteryTracker.VALID_MASTERY_KEY);
        }
        set validMastery(value: boolean) {
            this.internalTag.putBoolean(IgnisMasteryTracker.VALID_MASTERY_KEY, value);
        }

        /** The amount of damage Ignis has dealt directly. */
        get damageDealt(): number {
            return this.internalTag.getFloat(IgnisMasteryTracker.DAMAGE_DEALT_KEY);
        }
        set damageDealt(value: number) {
            this.internalTag.putFloat(IgnisMasteryTracker.DAMAGE_DEALT_KEY, value);
        }

        /** Whether Ignis has been attacked by someone other than his target. */
        get attackedByThirdParty(): boolean {
            return this.internalTag.getBoolean(IgnisMasteryTracker.ATTACKED_BY_THIRD_PARTY_KEY);
        }
        set attackedByThirdParty(value: boolean) {
            this.internalTag.putBoolean(IgnisMasteryTracker.ATTACKED_BY_THIRD_PARTY_KEY, value);
        }

        /** If Ignis switches targets before this timer hits zero, attackedByThirdParty should turn false. */
        get thirdPartyDamageLeniencyTimer(): number {
            return this.internalTag.getInt(IgnisMasteryTracker.THIRD_PARTY_DAMAGE_LENIENCY_TIMER_KEY);
        }
        set thirdPartyDamageLeniencyTimer(value: number) {
            this.internalTag.putInt(IgnisMasteryTracker.THIRD_PARTY_DAMAGE_LENIENCY_TIMER_KEY, Math.max(0, value));
        }

        /** The target that Ignis had when he got attacked by a third-party. */
        get targetForLeniencyCheck(): $UUID {
            return this.internalTag.getUUID(IgnisMasteryTracker.TARGET_FOR_LENIENCY_CHECK);
        }
        set targetForLeniencyCheck(value: $UUID | $UUID_) {
            // @ts-expect-error ProbeJS does not mark $UUID as assignable to $UUID_
            this.internalTag.putUUID(IgnisMasteryTracker.TARGET_FOR_LENIENCY_CHECK, value);
        }

        /** Whether nearby players have already been alerted for failure the low damage mastery check. */
        get lowDamageFailureAlerted(): boolean {
            return this.internalTag.getBoolean(IgnisMasteryTracker.LOW_DAMAGE_FAILURE_ALERTED);
        }
        set lowDamageFailureAlerted(value: boolean) {
            this.internalTag.putBoolean(IgnisMasteryTracker.LOW_DAMAGE_FAILURE_ALERTED, value);
        }

        /** Whether nearby players have already been alerted for failing the no third party mastery check. */
        get noThirdPartyFailureAlerted(): boolean {
            return this.internalTag.getBoolean(IgnisMasteryTracker.NO_THIRD_PARTY_FAILURE_ALERTED);
        }
        set noThirdPartyFailureAlerted(value: boolean) {
            this.internalTag.putBoolean(IgnisMasteryTracker.NO_THIRD_PARTY_FAILURE_ALERTED, value);
        }

        getInternalTag(): $CompoundTag {
            return this.internalTag;
        }

        constructor(tag?: $CompoundTag) {
            if (!tag) {
                this.internalTag = new $CompoundTag();

                this.internalTag.putBoolean(IgnisMasteryTracker.VALID_MASTERY_KEY, false);
                this.internalTag.putFloat(IgnisMasteryTracker.DAMAGE_DEALT_KEY, 0);
                this.internalTag.putBoolean(IgnisMasteryTracker.ATTACKED_BY_THIRD_PARTY_KEY, false);
                this.internalTag.putInt(IgnisMasteryTracker.THIRD_PARTY_DAMAGE_LENIENCY_TIMER_KEY, 0);
                // @ts-expect-error ProbeJS does not mark $UUID as assignable to $UUID_
                this.internalTag.putUUID(IgnisMasteryTracker.TARGET_FOR_LENIENCY_CHECK, $UUID.randomUUID());
                this.internalTag.putBoolean(IgnisMasteryTracker.LOW_DAMAGE_FAILURE_ALERTED, false);
                this.internalTag.putBoolean(IgnisMasteryTracker.NO_THIRD_PARTY_FAILURE_ALERTED, false);
            }
            else {
                this.internalTag = tag;
            }
        }
    }

    EntityEvents.spawned('cataclysm:ignis', (event) => {
        const server = event.getServer();
        const serverPersistentData = server.getPersistentData();

        // Known valid downcast
        const ignis = event.getEntity() as unknown as $Ignis_Entity;
        const ignisPersistentData = ignis.getPersistentData();

        if (ignisPersistentData.contains(IGNIS_MASTERY_TRACKER)) {
            return;
        }

        const masteryTracker = new IgnisMasteryTracker();
        if (serverPersistentData.getBoolean(IGNIS_DEFEATED_ONCE_DATA_NAME)) {
            // Only perform mastery tracking after the first kill.
            // Killing Ignis for the first time gives everyone in the Nether additional Armor and
            // Protection Pierce. This makes the mastery advancements require the harder version of
            // the Ignis fight.
            masteryTracker.validMastery = true;
        }

        ignisPersistentData.put(IGNIS_MASTERY_TRACKER, masteryTracker.getInternalTag());
    });

    EntityEvents.afterHurt((event) => {
        const victim = event.getEntity();

        const attacker = event.getSource().getActual();
        if (!attacker || attacker.getType() != 'cataclysm:ignis') {
            return;
        }

        // Known valid downcast
        const ignis = attacker as unknown as $Ignis_Entity;

        const target = ignis.getTarget();
        // @ts-expect-error ProbeJS does not mark $UUID as extending $Object
        if (!target || !victim.getUuid().equals(target.getUuid())) {
            // Only count damage Ignis deals against his target. This does stop punishing players
            // for crowding in front of him, but this also prevents stray mobs from contributing
            // to the damage counter.
            return;
        }

        const persistentData = ignis.getPersistentData();
        if (!persistentData.contains(IGNIS_MASTERY_TRACKER)) {
            return;
        }

        const masteryTracker = new IgnisMasteryTracker(persistentData.getCompound(IGNIS_MASTERY_TRACKER));
        masteryTracker.damageDealt += event.getDamage();
    })

    EntityEvents.afterHurt('cataclysm:ignis', (event) => {
        const damageSource = event.getSource();
        // @ts-expect-error ProbeJS does not mark $ResourceKey<?> as assignable to $ResourceKey_<?>
        if (damageSource.is($DamageTypes.THORNS)) {
            // Give leniency against damage types that aren't entirely controlled by the player.
            return;
        }

        const attacker = damageSource.getActual();
        if (!attacker) {
            return;
        }

        // Known valid downcast
        const ignis = event.getEntity() as unknown as $Ignis_Entity;
        const currentTarget = ignis.getTarget();
        if (!currentTarget) {
            return;
        }

        const persistentData = ignis.getPersistentData();
        if (!persistentData.contains(IGNIS_MASTERY_TRACKER)) {
            return;
        }

        const masteryTracker = new IgnisMasteryTracker(persistentData.getCompound(IGNIS_MASTERY_TRACKER));
        const attackerUuid = attacker.getUuid();
        const targetUuid = currentTarget.getUuid();
        // @ts-expect-error ProbeJS does not mark $UUID as extending $Object
        if (!targetUuid.equals(attackerUuid) && !masteryTracker.attackedByThirdParty) {
            masteryTracker.attackedByThirdParty = true;
            masteryTracker.targetForLeniencyCheck = attackerUuid;
            masteryTracker.thirdPartyDamageLeniencyTimer = 61; // 60 ticks (3 seconds) + current tick
        }
    });

    NativeEvents.onEvent($EntityTickEvent$Post, (event) => {
        const entity = event.getEntity();
        if (entity.getType() != 'cataclysm:ignis') {
            return;
        }
        if (entity.getLevel().isClientSide()) {
            return;
        }

        // Known valid downcast
        const ignis = event.getEntity() as unknown as $Ignis_Entity;
        const persistentData = ignis.getPersistentData();

        if (!persistentData.contains(IGNIS_MASTERY_TRACKER)) {
            return;
        }

        const masteryTracker = new IgnisMasteryTracker(persistentData.getCompound(IGNIS_MASTERY_TRACKER));
        if (!masteryTracker.validMastery) {
            return;
        }

        if (masteryTracker.attackedByThirdParty && masteryTracker.thirdPartyDamageLeniencyTimer > 0) {
            const currentTarget = ignis.getTarget();
            // @ts-expect-error ProbeJS does not mark $UUID as extending $Object
            if (currentTarget && masteryTracker.targetForLeniencyCheck.equals(currentTarget.getUuid())) {
                masteryTracker.attackedByThirdParty = false;
                masteryTracker.thirdPartyDamageLeniencyTimer = 0;
            }
            else {
                masteryTracker.thirdPartyDamageLeniencyTimer -= 1;
            }
        }

        let shouldAlertLowDamageFailure = masteryTracker.damageDealt > 60 && !masteryTracker.lowDamageFailureAlerted;
        let shouldAlertNoThirdPartyFailure = masteryTracker.attackedByThirdParty && masteryTracker.thirdPartyDamageLeniencyTimer == 0 && !masteryTracker.noThirdPartyFailureAlerted;

        if (shouldAlertLowDamageFailure || shouldAlertNoThirdPartyFailure) {
            // @ts-expect-error ProbeJS does not mark $Ignis_Entity as extending $Entity
            const nearbyPlayers = EntityScanner.scanAroundEntityBoundingBox(ignis, 64).filterPlayers();
            const multiplayer = nearbyPlayers.size() > 1;
            
            nearbyPlayers.forEach((entity) => {
                // Known valid downcast
                const player = entity as unknown as $ServerPlayer;

                if (shouldAlertLowDamageFailure) {
                    player.sendData(MASTERY_ALERT_CHANNEL, { type: 'ignis_low_damage_failure', multiplayer: multiplayer });
                }
                if (shouldAlertNoThirdPartyFailure) {
                    player.sendData(MASTERY_ALERT_CHANNEL, { type: 'ignis_no_third_party_failure' });
                }
            });
        }

        if (shouldAlertLowDamageFailure) {
            masteryTracker.lowDamageFailureAlerted = true;
        }
        if (shouldAlertNoThirdPartyFailure) {
            masteryTracker.noThirdPartyFailureAlerted = true;
        }
    });

    EntityEvents.drops('cataclysm:ignis', (event) => {
        // Known valid downcast
        const ignis = event.getEntity() as unknown as $Ignis_Entity
        const persistentData = ignis.getPersistentData();

        const scoreboard = ignis.getServer().getScoreboard();
        let masteryDropTeam = scoreboard.getPlayerTeam(MASTERY_DROP_TEAM_NAME);
        if (!masteryDropTeam) {
            masteryDropTeam = scoreboard.addPlayerTeam(MASTERY_DROP_TEAM_NAME);
            masteryDropTeam.setColor('gold');
        }

        if (!persistentData.contains(IGNIS_MASTERY_TRACKER)) {
            return;
        }

        const masteryTracker = new IgnisMasteryTracker(persistentData.getCompound(IGNIS_MASTERY_TRACKER));
        if (!masteryTracker.validMastery) {
            return;
        }

        // @ts-expect-error ProbeJS does not mark $Ignis_Entity as extending $Entity
        const nearbyPlayers = EntityScanner.scanAroundEntityBoundingBox(ignis, 64).filterPlayers();
        const nearbyPlayerCount = nearbyPlayers.size();
        const scalingFactor = persistentData.getInt(MULTIPLAYER_SCALING_FACTOR);

        let giveNoThirdPartyAdvancement = false;
        let giveLowDamageTakenAdvancement = false;

        if (!masteryTracker.attackedByThirdParty || masteryTracker.thirdPartyDamageLeniencyTimer > 0) {
            giveNoThirdPartyAdvancement = true;
            const drop = event.addDrop('cataclysm:bulwark_of_the_flame');
            drop.setGlowing(true);
            scoreboard.addPlayerToTeam(drop.scoreboardName, masteryDropTeam);
        }

        if (masteryTracker.damageDealt <= 60.0) {
            giveLowDamageTakenAdvancement = true;
            const dropCount = Math.min(nearbyPlayerCount - 1, scalingFactor);
            for (let i = 0; i <= dropCount; i += 1) {
                // Scaled to player count since Ignis gains extra Protection and Protection Pierce
                // for every extra player, making this advancement harder with larger groups.
                const drop = event.addDrop('cataclysm:the_incinerator');
                drop.setGlowing(true);
                scoreboard.addPlayerToTeam(drop.scoreboardName, masteryDropTeam);
            }
        }

        for (let i = 0; i < nearbyPlayerCount; i++) {
            // Known valid downcast
            const player = nearbyPlayers.get(i) as unknown as $ServerPlayer

            if (giveNoThirdPartyAdvancement) {
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                player.unlockAdvancement(NO_THIRD_PARTY_ADVANCEMENT_RESOURCE_NAME);
            }
            if (giveLowDamageTakenAdvancement) {
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                player.unlockAdvancement(LOW_DAMAGE_TAKEN_ADVANCEMENT_RESOURCE_NAME);
            }
        }
    });
})();
