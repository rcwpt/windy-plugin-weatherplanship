import Plugin from './plugin.svelte';

// Initialize standalone WeatherPlanShip app
document.addEventListener('DOMContentLoaded', () => {
    const appContainer = document.getElementById('weatherplanship-app');
    if (appContainer) {
        new Plugin({
            target: appContainer,
            props: {}
        });
    }
});
