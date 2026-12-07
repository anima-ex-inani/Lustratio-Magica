import { EntityScanner } from '@common/entity_scan_helper';

// Entity scan results are more than likely invalid after the tick they are made. To guarantee that
// we don't reuse cached results across ticks, we manually clear the cache at the start of every
// tick. 
(() => {
    const $ClientTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.client.event.ClientTickEvent$Pre');

    NativeEvents.onEvent($ClientTickEvent$Pre, (event) => {
        EntityScanner.resetCache();
    })
})();