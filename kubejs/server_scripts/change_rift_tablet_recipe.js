// @ts-check

(() => {
    ServerEvents.recipes(event => {
        event.remove({ output: 'riftbound:rift_tablet' });

        // TODO: Insert actual recipe.
    });
})();
