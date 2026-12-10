const $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag');

export class CursedFormData {
    static DATA_NAME = 'lustratio:cursed_form_data';
    private static INCAP_ON_EXIT_DATA_NAME = 'incap_on_exit';
    private static INCAP_TIME_OVERRIDE_DATA_NAME = 'incap_time_override';
    private static MANA_DEBT_DATA_NAME = 'mana_debt';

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

    reset() {
        this.incapOnExit = true;
        this.incapTimeOverride = null;
        this.manaDebt = 0;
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