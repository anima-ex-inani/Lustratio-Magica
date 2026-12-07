import type { $ItemStack } from '@package/net/minecraft/world/item';
import type { $BundleContents } from '@package/net/minecraft/world/item/component';

(() => {
    const BundleContents = Java.loadClass('net.minecraft.world.item.component.BundleContents');
    const ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack');
    const DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents');

    const MODIFY_RECIPE_ENSURE_BUNDLE_EMPTY = 'lustratio:ensure_bundle_empty';

    ServerEvents.recipes(event => {
        // Since the modpack rebalances backpacks to reduce their capacities, using a chest for 9 slots
        // of storage does not make sense. Instead, with Back with the Bundle, it makes more sense to
        // use a Bundle as the base of the Leather Backpack.
        event.remove({ output: 'sophisticatedbackpacks:backpack' });
        event.shaped(
            'sophisticatedbackpacks:backpack',
            [
                ' S ',
                'SBS',
                'LLL'
            ],
            {
                S: '#c:strings',
                B: '#minecraft:bundles',
                L: '#c:leathers'
            }
        ).modifyResult(MODIFY_RECIPE_ENSURE_BUNDLE_EMPTY);

        // To make Bundles slightly easier to craft, we can allow using Rabbit Hide to craft them. It
        // doesn't remove Leather from the recipe for Leather Backpacks, but it does reduce the amount
        // of Leather players need to find if they happen to get Rabbit Hide first.
        event.remove({ output: 'minecraft:bundle' });
        event.shaped(
            'minecraft:bundle',
            [
                'S',
                'L'
            ],
            {
                S: '#c:strings',
                L: [Ingredient.of('#c:leathers'), Ingredient.of('minecraft:rabbit_hide')]
            }
        );
    });

    ServerEvents.modifyRecipeResult(MODIFY_RECIPE_ENSURE_BUNDLE_EMPTY, (event) => {
        const grid = event.grid;
        
        let bundleStack: $ItemStack | null = null;
        const gridItems = grid.findAll();
        for (let i = 0; i < gridItems.size(); i++) {
            const item = gridItems.get(i);
            if (item.hasTag('minecraft:bundles')) {
                bundleStack = item;
                break;
            }
        }

        if (bundleStack === null) {
            return;
        }

        // @ts-expect-error ProbeJS marks the parameter type of $ItemStack.has as $DataComponentType<never>
        if (!bundleStack.has(DataComponents.BUNDLE_CONTENTS)) {
            // Should never happen, but just in case.
            return;
        }

        // @ts-expect-error Known valid return type
        const bundleContents: $BundleContents = bundleStack.getOrDefault(
            // @ts-expect-error ProbeJS uses an output map to map data component names to their expected output.
            //                  It fails to handle passing actual data component types, even if it works closer to Java.
            DataComponents.BUNDLE_CONTENTS,
            BundleContents.EMPTY
        );

        if (!bundleContents.isEmpty()) {
            // @ts-expect-error ProbeJS does not expose $ItemStack as extending $Object
            return event.success(ItemStack.EMPTY);
        }

        // @ts-expect-error ProbeJS does not expose $ItemStack as extending $Object
        return event.success(event.item);
    })
})();