// We use a custom status effect instead of reusing Ghost Form because Ghost Form gives complete
// invulnerability. This, instead, allows Maledictus to still hit them even if we're modifying
// his targeting to avoid "Cursed Form" players.

(() => {
    StartupEvents.registry('mob_effect', event => {
        event.create('lustratio:cursed_form')
            .color(0x39D2B2) // Same color used by Ghost Form
            .category('harmful')
            .modifyAttribute(
                'irons_spellbooks:mana_regen',
                'lustratio:cursed_form',
                -0.5,
                'add_multiplied_total'
            )
            .modifyAttribute(
                'irons_spellbooks:spell_power',
                'lustratio:cursed_form',
                0.5,
                'add_multiplied_total'
            )

        event.create('lustratio:broken_soul')
            .color(0x39D2B2)
            .category('harmful')
            .modifyAttribute(
                'irons_spellbooks:mana_regen',
                'lustratio:broken_soul',
                -0.25,
                'add_multiplied_total'
            );
    })
})();
