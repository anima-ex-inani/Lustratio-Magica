(() => {
    const $AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier');
    const $AttributeModifier$Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation');
    const $EquipmentSlotGroup = Java.loadClass('net.minecraft.world.entity.EquipmentSlotGroup');
    const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');

    const TOOL_BASE_ATTRIBUTE_MODIFIER_NAME = $ResourceLocation.fromNamespaceAndPath('lustratio', 'tool_base_attribute');

    ItemEvents.modification((event) => {
        event.modify('cataclysm:the_incinerator', (item) => {
            // 18 damage (1 + 17)
            item.setBaseAttackDamage(17);
            // 1.0 attacks per second (4.0 - 3.0)
            item.setBaseAttackSpeed(-3.0);
            item.addAttributeModifier(
                'apothic_attributes:prot_shred',
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                new $AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    TOOL_BASE_ATTRIBUTE_MODIFIER_NAME,
                    0.15,
                    $AttributeModifier$Operation.ADD_VALUE
                ),
                $EquipmentSlotGroup.MAINHAND
            )
        })
    });
})();
