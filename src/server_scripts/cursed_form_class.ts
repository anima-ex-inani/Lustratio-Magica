const $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag');

export class CursedFormData {
    static DATA_NAME = 'lustratio:cursed_form_data';
    private static INCAP_ON_EXIT_DATA_NAME = 'incap_on_exit';
    private static INCAP_TIME_OVERRIDE_DATA_NAME = 'incap_time_override';
    private static MANA_DEBT_DATA_NAME = 'mana_debt';
    private static SAVED_HUNGER = 'saved_hunger';
    private static SAVED_SATURATION = 'saved_saturation';
    private static SAVED_EXHAUSTION = 'saved_exhaustion';
    private static MANA_STEAL_MULTIPLIER_DATA_NAME = 'mana_steal_multiplier';

    private internalTag: InstanceType<typeof $CompoundTag>;

    get incapOnExit(): boolean {
        return this.internalTag.getBoolean(CursedFormData.INCAP_ON_EXIT_DATA_NAME);
    }
    set incapOnExit(value: boolean) {
        this.internalTag.putBoolean(CursedFormData.INCAP_ON_EXIT_DATA_NAME, value);
    }

    get incapTimeOverride(): number | null {
        if (!this.internalTag.contains(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME)) {
            return null;
        }

        return this.internalTag.getInt(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME);
    }
    set incapTimeOverride(value: number | null) {
        if (value !== null) {
            this.internalTag.putInt(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME, value);
        }
        else {
            this.internalTag.remove(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME);
        }
    }

    get manaDebt(): number {
        return this.internalTag.getFloat(CursedFormData.MANA_DEBT_DATA_NAME);
    }
    set manaDebt(value: number) {
        this.internalTag.putFloat(CursedFormData.MANA_DEBT_DATA_NAME, value);
    }

    get savedHunger(): number {
        return this.internalTag.getInt(CursedFormData.SAVED_HUNGER);
    }
    set savedHunger(value: number) {
        this.internalTag.putInt(CursedFormData.SAVED_HUNGER, value);
    }

    get savedSaturation(): number {
        return this.internalTag.getFloat(CursedFormData.SAVED_SATURATION);
    }
    set savedSaturation(value: number) {
        this.internalTag.putFloat(CursedFormData.SAVED_SATURATION, value);
    }

    get savedExhaustion(): number {
        return this.internalTag.getFloat(CursedFormData.SAVED_EXHAUSTION);
    }
    set savedExhaustion(value: number) {
        this.internalTag.putFloat(CursedFormData.SAVED_EXHAUSTION, value);
    }

    get manaStealMultiplier(): number {
        return this.internalTag.getFloat(CursedFormData.MANA_STEAL_MULTIPLIER_DATA_NAME);
    }
    set manaStealMultiplier(value: number) {
        this.internalTag.putFloat(CursedFormData.MANA_STEAL_MULTIPLIER_DATA_NAME, value);
    }

    reset() {
        this.incapOnExit = true;
        this.incapTimeOverride = null;
        this.manaDebt = 0;
        this.manaStealMultiplier = 1.5;
    }

    getInternalTag(): InstanceType<typeof $CompoundTag> {
        return this.internalTag;
    }

    constructor();

    constructor(tagToWrap: InstanceType<typeof $CompoundTag>);

    constructor(tagToWrap?: InstanceType<typeof $CompoundTag>) {
        if (tagToWrap) {
            this.internalTag = tagToWrap;
        }
        else {
            this.internalTag = new $CompoundTag();
            this.reset();
        }
    }
}