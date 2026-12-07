import { EntityScanner } from '@common/entity_scan_helper';

// Entity scan results are more than likely invalid after the tick they are made. To guarantee that
// we don't reuse cached results across ticks, we manually clear the cache at the start of every
// tick. 
(() => {
    const $ServerTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.event.tick.ServerTickEvent$Pre');

    NativeEvents.onEvent($ServerTickEvent$Pre, (event) => {
        EntityScanner.resetCache();
    })
})();