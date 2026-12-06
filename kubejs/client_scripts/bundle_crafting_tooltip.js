// @ts-check

(() => {
    ItemEvents.modifyTooltips(event => {
        // @ts-expect-error ProbeJS does not recognize $MutableComponent as assignable to a $Component_
        event.add('#minecraft:bundles', [Text.gray("Must be completely empty to craft into a backpack.").italic()]);
    });
})();
