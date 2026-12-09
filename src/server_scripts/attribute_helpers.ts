import type { $Component_ } from "@package/net/minecraft/network/chat";
import type { $LivingEntity } from "@package/net/minecraft/world/entity";
import type { $ItemStack_ } from "@package/net/minecraft/world/item";

export const AttributeHelpers = (() => {
    return {
        /** 
         * Obtain the attribute value needed to reach the specified damage reduction for Iron's Spells'
         * spell resistances.
         * 
         * @param targetReduction The intended damage reduction; positive values are Spell Resistance up
         * to 100% (exclusively) while negative values are Spell Vulnerability
         */
        damageReductionToSpellResistanceAttribute: function (targetReduction: number) {
            if (targetReduction >= 1.0) {
                throw new Error("Target actual Spell Resistance cannot be 100% or greater")
            }

            if (targetReduction <= 0.5) {
                return 1 + targetReduction;
            }

            // Iron's Spells' resistance attribute softcap formula is 2 - (0.25 / (attribute - 1))
            return 1 + (0.25 / (1 - targetReduction))
        },

        /**
         * Set the Protection level of the provided entity
         * 
         * @param entity The entity to set their Protection level to
         * @param value The protection level to set
         */
        setProtection: function(entity: $LivingEntity, value: number) {
            let sealOfProtection = Item.of(`minecraft:paper`)
                .enchant('minecraft:protection', value)
                .enchant('minecraft:vanishing_curse', 1);
            sealOfProtection.setItemName(Component.ofString("You're not meant to have this.") as unknown as $Component_)
            entity.setFeetArmorItem(sealOfProtection as unknown as $ItemStack_);
        }
    }
})();
