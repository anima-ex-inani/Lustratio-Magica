// @ts-check

(() => {
    NetworkEvents.dataReceived('lustratio:heal_flash', (event) => {
        event.getPlayer().invulnerableTime = 6;
    })
})();