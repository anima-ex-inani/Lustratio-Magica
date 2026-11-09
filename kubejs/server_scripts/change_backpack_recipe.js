// Type definitions for autocomplete. Comment out before release.
// const { $BundleItem } = require("@package/net/minecraft/world/item");
// const { $BundleContents } = require("@package/net/minecraft/world/item/component");
// const { $CraftingInput } = require("@package/net/minecraft/world/item/crafting");

const ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack');
const DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents');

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
    ).modifyResult((untypedGrid, untypedResult) => {
        /** @type $CraftingInput */
        const grid = untypedGrid;
        /** @type ItemStack */
        const result = untypedResult;

        /** @type $BundleItem */
        let bundle = null;
        for (let item of grid.findAll()) {
            if (item.hasTag('minecraft:bundles')) {
                bundle = item;
                break;
            }
        }

        if (!bundle) {
            return result;
        }

        /** @type $BundleContents */
        let contents = bundle.get(DataComponents.BUNDLE_CONTENTS)

        if (contents && !contents.isEmpty()) {
            return ItemStack.EMPTY;
        }

        return result;
    });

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
            L: ['#c:leathers', 'minecraft:rabbit_hide']
        }
    );
});
